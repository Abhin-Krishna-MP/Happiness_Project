import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { checkTransition, TRANSITIONS, BOOKING_STATUSES } from "@/lib/booking-machine";

describe("booking state machine (pure)", () => {
  it("rejects skipping steps and leaving terminal states", () => {
    expect(checkTransition("NEW_ENQUIRY", "CONFIRMED", { hasActiveAssignment: false })).toMatch(/can't go/);
    for (const to of BOOKING_STATUSES) { expect(checkTransition("COMPLETED", to, { hasActiveAssignment: true })).not.toBeNull(); expect(checkTransition("CANCELLED", to, { hasActiveAssignment: true })).not.toBeNull(); }
  });
  it("needs a vehicle for ASSIGNED and a reason for CANCELLED", () => {
    expect(checkTransition("CONFIRMED", "ASSIGNED", { hasActiveAssignment: false })).toMatch(/vehicle/i);
    expect(checkTransition("CONFIRMED", "ASSIGNED", { hasActiveAssignment: true })).toBeNull();
    expect(checkTransition("CONFIRMED", "CANCELLED", { hasActiveAssignment: false })).toMatch(/reason/i);
    expect(checkTransition("CONFIRMED", "CANCELLED", { hasActiveAssignment: false, reason: "Customer withdrew" })).toBeNull();
  });
  it("every status can reach CANCELLED or is terminal/last step", () => {
    for (const s of BOOKING_STATUSES) if (s !== "COMPLETED" && s !== "CANCELLED") expect(TRANSITIONS[s]).toContain("CANCELLED");
  });
});

const url = process.env.DATABASE_URL_TEST;
describe.skipIf(!url)("booking operations (database)", () => {
  let ops: typeof import("@/server/bookings"); let enq: typeof import("@/server/enquiries"); let dbm: typeof import("@/server/db");
  const tag = `ops${Date.now()}`;
  const mkEnquiry = async (n: number) => (await enq.createEnquiry({ kind: "VEHICLE", name: "Ops Test", phone: `+9199000${String(n).padStart(5, "0")}`, idempotencyKey: `${tag}-${n}-${"x".repeat(12)}`, vehicleSlug: "x", pickup: "A", destination: "B", startDate: "2027-03-01", endDate: "2027-03-02", passengers: 4, tripType: "round-trip", website: "" } as never)).ref;
  let vehicleId: string;
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    dbm = await import("@/server/db"); ops = await import("@/server/bookings"); enq = await import("@/server/enquiries");
    vehicleId = (await dbm.db().vehicle.create({ data: { slug: `${tag}-v`, name: "Ops Van", seats: 12 } })).id;
  });
  afterAll(async () => {
    const ids = (await dbm.db().vehicle.findMany({ where: { slug: { startsWith: tag } }, select: { id: true } })).map((v) => v.id);
    await dbm.db().vehicleAssignment.deleteMany({ where: { vehicleId: { in: ids } } });
    await dbm.db().vehicle.deleteMany({ where: { id: { in: ids } } });
    await dbm.db().$disconnect();
  });

  const bookingFor = async (n: number) => { const ref = await mkEnquiry(n); const e = await dbm.db().enquiry.findUniqueOrThrow({ where: { ref } }); return { e, b: await ops.convertEnquiry(e.id, "actor") }; };
  const R = (a: string, b: string) => [new Date(a), new Date(b)] as const;

  it("converts an enquiry once, idempotently, with history", async () => {
    const { e, b } = await bookingFor(1);
    const again = await ops.convertEnquiry(e.id, "actor");
    expect(again.id).toBe(b.id); expect(b.ref).toMatch(/^HP-B-\d{4}-\d{5}$/);
    expect((await dbm.db().enquiry.findUniqueOrThrow({ where: { id: e.id } })).status).toBe("CONVERTED");
    expect(await dbm.db().bookingStatusHistory.count({ where: { bookingId: b.id } })).toBe(1);
  });
  it("walks the happy path and records every step", async () => {
    const { b } = await bookingFor(2);
    for (const to of ["UNDER_REVIEW", "QUOTATION_SENT", "AWAITING_ADVANCE", "CONFIRMED"] as const) await ops.transitionBooking(b.id, to, "actor");
    await expect(ops.transitionBooking(b.id, "ASSIGNED", "actor")).rejects.toThrow(/vehicle/i);
    await ops.assignVehicle(b.id, vehicleId, ...R("2027-04-01T00:00:00Z", "2027-04-03T00:00:00Z"), "actor");
    await ops.transitionBooking(b.id, "ASSIGNED", "actor");
    expect(await dbm.db().bookingStatusHistory.count({ where: { bookingId: b.id } })).toBe(6);
    expect(await dbm.db().auditLog.count({ where: { entityId: b.id, action: "booking.status" } })).toBe(5);
  });
  it("rejects an invalid jump and leaves status untouched", async () => {
    const { b } = await bookingFor(3);
    await expect(ops.transitionBooking(b.id, "COMPLETED", "actor")).rejects.toThrow(/can't go/);
    expect((await dbm.db().booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("NEW_ENQUIRY");
  });
  it("blocks a double booking with a friendly conflict, and cancelling frees the vehicle", async () => {
    const a = await bookingFor(4); const c = await bookingFor(5);
    await ops.assignVehicle(a.b.id, vehicleId, ...R("2027-05-10T00:00:00Z", "2027-05-12T00:00:00Z"), "actor");
    await expect(ops.assignVehicle(c.b.id, vehicleId, ...R("2027-05-11T00:00:00Z", "2027-05-13T00:00:00Z"), "actor")).rejects.toMatchObject({ code: "conflict" });
    // back-to-back is allowed ([) ranges)
    await ops.assignVehicle(c.b.id, vehicleId, ...R("2027-05-12T00:00:00Z", "2027-05-14T00:00:00Z"), "actor");
    await ops.transitionBooking(a.b.id, "UNDER_REVIEW", "actor");
    await ops.transitionBooking(a.b.id, "CANCELLED", "actor", "Customer withdrew");
    const d = await bookingFor(6);
    await ops.assignVehicle(d.b.id, vehicleId, ...R("2027-05-10T00:00:00Z", "2027-05-12T00:00:00Z"), "actor"); // freed
  });
  it("refuses unavailable vehicles, bad ranges, and a stale concurrent transition", async () => {
    const { b } = await bookingFor(7);
    const v2 = await dbm.db().vehicle.create({ data: { slug: `${tag}-m`, name: "In workshop", seats: 7, status: "MAINTENANCE" } });
    await expect(ops.assignVehicle(b.id, v2.id, ...R("2027-06-01T00:00:00Z", "2027-06-02T00:00:00Z"), "actor")).rejects.toThrow(/not available/);
    await expect(ops.assignVehicle(b.id, vehicleId, ...R("2027-06-02T00:00:00Z", "2027-06-01T00:00:00Z"), "actor")).rejects.toThrow(/after start/);
    const results = await Promise.allSettled([ops.transitionBooking(b.id, "UNDER_REVIEW", "a"), ops.transitionBooking(b.id, "UNDER_REVIEW", "b")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await dbm.db().bookingStatusHistory.count({ where: { bookingId: b.id, toStatus: "UNDER_REVIEW" } })).toBe(1);
  });
  it("enquiry notes and status", async () => {
    const ref = await mkEnquiry(8); const e = await dbm.db().enquiry.findUniqueOrThrow({ where: { ref } });
    await ops.updateEnquiryStatus(e.id, "CONTACTED", "actor"); await ops.addEnquiryNote(e.id, " Called, wants Innova ", "actor");
    expect((await dbm.db().enquiryNote.findFirstOrThrow({ where: { enquiryId: e.id } })).body).toBe("Called, wants Innova");
    await expect(ops.addEnquiryNote(e.id, "   ", "actor")).rejects.toThrow();
  });
});
