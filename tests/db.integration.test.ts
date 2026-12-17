import { afterAll, beforeEach, describe, expect, it } from "vitest";

const URL_ = process.env.DATABASE_URL_TEST;
process.env.DATABASE_URL = URL_ ?? "";
const d = URL_ ? describe : describe.skip;

d("database (integration)", () => {
  let db: typeof import("../src/server/db").db;
  let createEnquiry: typeof import("../src/server/enquiries").createEnquiry;
  let assignVehicle: typeof import("../src/server/bookings").assignVehicle;
  let processOutbox: typeof import("../src/server/outbox").processOutbox;
  const base = { name: "Test User", phone: "+918921363027", message: "hi" } as const;
  let n = 0;
  const key = () => `idem-${Date.now()}-${n++}-xxxxxxxx`;
  const vehicleInput = (over = {}) => ({ kind: "VEHICLE" as const, ...base, pickup: "Thrissur", destination: "Munnar", startDate: "2027-01-10", passengers: 12, transportAddOns: undefined, idempotencyKey: key(), ...over });

  beforeEach(async () => {
    ({ db } = await import("../src/server/db"));
    ({ createEnquiry } = await import("../src/server/enquiries"));
    ({ processOutbox } = await import("../src/server/outbox"));
    ({ assignVehicle } = await import("../src/server/bookings"));
    const prisma = db();
    await prisma.followUpTask.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.expense.deleteMany();
    await prisma.vehicleAssignment.deleteMany();
    await prisma.bookingStatusHistory.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.itineraryStop.deleteMany();
    await prisma.customItinerary.deleteMany();
    await prisma.enquiryNote.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.enquiry.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.outboxEvent.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.counter.deleteMany();
    await prisma.vehicle.deleteMany({ where: { slug: { in: ["t12", "t17"] } } });
  });
  afterAll(async () => { if (URL_) await db().$disconnect(); });

  describe("enquiries", () => {
    it("saves enquiry + customer + notification + outbox atomically with a reference", async () => {
      const r = await createEnquiry(vehicleInput({ email: "a@b.co" }) as never);
      expect(r.ref).toMatch(/^HP-\d{4}-000001$/);
      expect(await db().enquiry.count()).toBe(1);
      expect(await db().notification.count()).toBe(1);
      expect(await db().outboxEvent.count()).toBe(2); // admin + customer ack
    });
    it("reuses the customer for the same phone", async () => {
      await createEnquiry(vehicleInput() as never); await createEnquiry(vehicleInput() as never);
      expect(await db().customer.count()).toBe(1); expect(await db().enquiry.count()).toBe(2);
    });
    it("stores one enquiry when the same submission is sent 10 times at once", async () => {
      const input = vehicleInput();
      const res = await Promise.all(Array.from({ length: 10 }, () => createEnquiry(input as never)));
      expect(new Set(res.map((x) => x.ref)).size).toBe(1);
      expect(await db().enquiry.count()).toBe(1);
      expect(await db().outboxEvent.count()).toBe(1);
    });
    it("stores a custom itinerary with ordered stops", async () => {
      await createEnquiry({ kind: "ITINERARY", ...base, idempotencyKey: key(), stops: [{ place: "Munnar", nights: 1 }, { place: "Thekkady", nights: 1 }, { place: "Alleppey", nights: 2 }] } as never);
      const stops = await db().itineraryStop.findMany({ orderBy: { position: "asc" } });
      expect(stops.map((s) => s.place)).toEqual(["Munnar", "Thekkady", "Alleppey"]);
    });
    it("rolls back the customer and every other write when the enquiry insert fails", async () => {
      // The MongoDB collection validator rejects the enquiry after the customer upsert.
      await expect(createEnquiry(vehicleInput({ passengers: 999 }) as never)).rejects.toThrow();
      expect(await db().customer.count()).toBe(0);
      expect(await db().enquiry.count()).toBe(0);
      expect(await db().notification.count()).toBe(0);
      expect(await db().outboxEvent.count()).toBe(0);
    });
  });

  describe("fleet double-booking protection", () => {
    async function setup() {
      const v = await db().vehicle.create({ data: { slug: "t12", name: "12-Seater", seats: 12 } });
      const v2 = await db().vehicle.create({ data: { slug: "t17", name: "17-Seater", seats: 17 } });
      const mk = async () => {
        const e = await createEnquiry(vehicleInput() as never);
        const enq = await db().enquiry.findUniqueOrThrow({ where: { ref: e.ref } });
        return db().booking.create({ data: { ref: `B-${Math.random().toString(36).slice(2, 8)}`, enquiryId: enq.id } });
      };
      return { v, v2, mk };
    }
    const range = (a: string, b: string) => [new Date(a), new Date(b)] as const;

    it("allows unregistered vehicles and enforces unique non-null registrations", async () => {
      const { v, v2 } = await setup();
      await db().vehicle.update({ where: { id: v.id }, data: { registration: "TEST-REG-1" } });
      await expect(db().vehicle.update({ where: { id: v2.id }, data: { registration: "TEST-REG-1" } })).rejects.toMatchObject({ code: "P2002" });
      await db().vehicle.update({ where: { id: v.id }, data: { registration: null } });
      await db().vehicle.update({ where: { id: v2.id }, data: { registration: null } });
    });

    it("rejects an overlapping assignment for the same vehicle", async () => {
      const { v, mk } = await setup(); const [b1, b2] = [await mk(), await mk()];
      await assignVehicle(b1.id, v.id, ...range("2027-01-10T00:00:00Z", "2027-01-13T00:00:00Z"), "actor");
      await expect(assignVehicle(b2.id, v.id, ...range("2027-01-12T00:00:00Z", "2027-01-14T00:00:00Z"), "actor")).rejects.toMatchObject({ code: "conflict" });
    });
    it("allows back-to-back, other-vehicle and released assignments", async () => {
      const { v, v2, mk } = await setup(); const [b1, b2, b3, b4] = [await mk(), await mk(), await mk(), await mk()];
      const a = await assignVehicle(b1.id, v.id, ...range("2027-01-10T00:00:00Z", "2027-01-13T00:00:00Z"), "actor");
      await assignVehicle(b2.id, v.id, ...range("2027-01-13T00:00:00Z", "2027-01-15T00:00:00Z"), "actor"); // starts exactly when first ends
      await assignVehicle(b3.id, v2.id, ...range("2027-01-10T00:00:00Z", "2027-01-13T00:00:00Z"), "actor");
      await db().vehicleAssignment.update({ where: { id: a.id }, data: { releasedAt: new Date() } });
      await assignVehicle(b4.id, v.id, ...range("2027-01-11T00:00:00Z", "2027-01-12T00:00:00Z"), "actor");
    });
    it("lets exactly one of 10 simultaneous conflicting assignments succeed", async () => {
      const { v, mk } = await setup(); const bookings = await Promise.all(Array.from({ length: 10 }, mk));
      const results = await Promise.allSettled(bookings.map((b) => assignVehicle(b.id, v.id, ...range("2027-02-01T00:00:00Z", "2027-02-03T00:00:00Z"), "actor")));
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect(await db().vehicleAssignment.count()).toBe(1);
    });
  });

  describe("outbox", () => {
    const okSender = (sent: string[]) => () => ({ async send(m: { to: string }) { sent.push(m.to); } });
    it("delivers and marks jobs DONE", async () => {
      await createEnquiry(vehicleInput({ email: "c@d.co" }) as never);
      const sent: string[] = [];
      const s = await processOutbox({ sender: okSender(sent), admin: "owner@x.co" });
      expect(s.done).toBe(2); expect(sent.sort()).toEqual(["c@d.co", "owner@x.co"]);
      expect(await db().outboxEvent.count({ where: { status: "DONE" } })).toBe(2);
    });
    it("retries with backoff, then fails permanently and alerts the admin", async () => {
      await createEnquiry(vehicleInput() as never);
      const bad = () => ({ async send() { throw new Error("smtp down"); } });
      for (let i = 0; i < 5; i++) {
        await processOutbox({ sender: bad, admin: "o@x.co" });
        await db().outboxEvent.updateMany({ where: { status: "PENDING" }, data: { nextAttemptAt: new Date(Date.now() - 1000) } }); // fast-forward time
      }
      const job = await db().outboxEvent.findFirstOrThrow();
      expect(job.status).toBe("FAILED"); expect(job.attempts).toBe(5); expect(job.lastError).toMatch(/smtp down/);
      expect(await db().notification.count({ where: { kind: "system.delivery_failed" } })).toBe(1);
    });
    it("does not consume attempts or fake delivery when email is not configured", async () => {
      await createEnquiry(vehicleInput() as never);
      const { NotConfiguredError } = await import("../src/server/mail");
      const s = await processOutbox({ sender: () => { throw new NotConfiguredError("Email"); }, admin: "o@x.co" });
      expect(s).toMatchObject({ skipped: 1, done: 0 });
      const job = await db().outboxEvent.findFirstOrThrow(); expect(job.status).toBe("PENDING"); expect(job.attempts).toBe(0);
    });
    it("never sends a job twice when two workers run concurrently", async () => {
      for (let i = 0; i < 6; i++) await createEnquiry(vehicleInput({ phone: `+9189213630${10 + i}` }) as never);
      const sent: string[] = [];
      await Promise.all([processOutbox({ sender: okSender(sent), admin: "o@x.co" }), processOutbox({ sender: okSender(sent), admin: "o@x.co" }), processOutbox({ sender: okSender(sent), admin: "o@x.co" })]);
      expect(sent).toHaveLength(6); expect(await db().outboxEvent.count({ where: { status: "DONE" } })).toBe(6);
    });
    it("reclaims a stalled job while leaving a current claim alone", async () => {
      await createEnquiry(vehicleInput({ email: "c@d.co" }) as never);
      await db().outboxEvent.updateMany({ where: { type: "email.admin_new_enquiry" }, data: { status: "PROCESSING", lockedAt: new Date(), claimToken: "current" } });
      await db().outboxEvent.updateMany({ where: { type: "email.customer_acknowledgement" }, data: { status: "PROCESSING", lockedAt: new Date(Date.now() - 11 * 60_000), claimToken: "expired" } });
      const sent: string[] = [];
      await processOutbox({ sender: okSender(sent), admin: "o@x.co" });
      expect(sent).toEqual(["c@d.co"]);
      expect(await db().outboxEvent.count({ where: { status: "PROCESSING", claimToken: "current" } })).toBe(1);
    });
  });
});
