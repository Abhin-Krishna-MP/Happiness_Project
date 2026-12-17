import { describe, it, expect, beforeAll, afterAll } from "vitest";

const url = process.env.DATABASE_URL_TEST;
describe.skipIf(!url)("finance & drivers (database)", () => {
  let ops: typeof import("@/server/bookings"); let fin: typeof import("@/server/finance"); let enq: typeof import("@/server/enquiries"); let dbm: typeof import("@/server/db");
  const tag = `fin${Date.now()}`; let n = 0; let vehicleId: string;
  const mk = async () => { n++; const r = await enq.createEnquiry({ kind: "VEHICLE", name: "Fin Test", phone: `+9198${String(Date.now()).slice(-6)}${n}`.slice(0, 13), idempotencyKey: `${tag}-${n}-xxxxxxxxxx`, vehicleSlug: "x", pickup: "A", destination: "B", startDate: "2027-09-01", endDate: "2027-09-02", passengers: 4, tripType: "round-trip", website: "" } as never);
    const e = await dbm.db().enquiry.findUniqueOrThrow({ where: { ref: r.ref } }); return ops.convertEnquiry(e.id, "actor"); };
  const PAST = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
  const day = (s: string) => new Date(`${s}T00:00:00Z`);
  beforeAll(async () => { process.env.DATABASE_URL = url; dbm = await import("@/server/db"); ops = await import("@/server/bookings"); fin = await import("@/server/finance"); enq = await import("@/server/enquiries");
    vehicleId = (await dbm.db().vehicle.create({ data: { slug: `${tag}-v`, name: "Fin Van", seats: 12 } })).id; });
  afterAll(async () => { await dbm.db().vehicleAssignment.deleteMany({ where: { vehicleId } }); await dbm.db().expense.deleteMany({ where: { note: tag } }); await dbm.db().vehicle.deleteMany({ where: { id: vehicleId } }); await dbm.db().$disconnect(); });

  it("requires a quote, then tracks balance; voiding restores it", async () => {
    const b = await mk();
    await expect(fin.recordPayment({ bookingId: b.id, amount: 100, method: "CASH", receivedOn: PAST }, "a")).rejects.toThrow(/quoted amount first/);
    await fin.setQuote(b.id, 10000, 3000, "demo", "a");
    const p1 = await fin.recordPayment({ bookingId: b.id, amount: 3000, method: "UPI", reference: "UTR1", receivedOn: PAST }, "a");
    expect(p1.receiptNo).toMatch(/^HP-R-\d{4}-\d{5}$/);
    expect((await fin.bookingFinance(b.id)).balance).toBe(7000);
    await fin.voidPayment(p1.id, "Entered twice", "a");
    expect((await fin.bookingFinance(b.id)).balance).toBe(10000);
    await expect(fin.voidPayment(p1.id, "again", "a")).rejects.toThrow(/already voided/);
    expect(await dbm.db().payment.count({ where: { bookingId: b.id } })).toBe(1); // voided, never deleted
  });
  it("rejects bad amounts, future dates and overpayment", async () => {
    const b = await mk(); await fin.setQuote(b.id, 5000, null, undefined, "a");
    for (const amount of [0, -5, NaN, 1e9]) await expect(fin.recordPayment({ bookingId: b.id, amount, method: "CASH", receivedOn: PAST }, "a")).rejects.toThrow(/positive/);
    await expect(fin.recordPayment({ bookingId: b.id, amount: 100, method: "CASH", receivedOn: "2999-01-01" }, "a")).rejects.toThrow(/future/);
    await expect(fin.recordPayment({ bookingId: b.id, amount: 5000.01, method: "CASH", receivedOn: PAST }, "a")).rejects.toThrow(/exceed/);
    await expect(fin.setQuote(b.id, 1000, 2000, undefined, "a")).rejects.toThrow(/Advance/);
  });
  it("simultaneous payments can never exceed the quote", async () => {
    const b = await mk(); await fin.setQuote(b.id, 1000, null, undefined, "a");
    const r = await Promise.allSettled(Array.from({ length: 6 }, () => fin.recordPayment({ bookingId: b.id, amount: 400, method: "CASH", receivedOn: PAST }, "a")));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(2);
    expect((await fin.bookingFinance(b.id)).received).toBe(800);
    const receipts = (await dbm.db().payment.findMany({ where: { bookingId: b.id } })).map((p) => p.receiptNo); expect(new Set(receipts).size).toBe(2);
  });
  it("keeps paise exact across payments and the outstanding report", async () => {
    const b = await mk();
    const from = day("2020-01-01"), to = day("2100-01-01");
    const before = await fin.summary(from, to);
    await fin.setQuote(b.id, 0.30, 0, undefined, "a");
    for (const amount of [0.10, 0.20]) {
      await fin.recordPayment({ bookingId: b.id, amount, method: "CASH", receivedOn: PAST }, "a");
    }
    expect(await fin.bookingFinance(b.id)).toMatchObject({ quoted: 0.30, advance: 0, received: 0.30, balance: 0 });
    expect((await fin.summary(from, to)).outstanding).toBe(before.outstanding);
    await fin.setQuote(b.id, 1.05, 0, undefined, "a");
    expect((await fin.summary(from, to)).outstanding).toBe(Number((before.outstanding + 0.75).toFixed(2)));
  });
  it("expenses and margin", async () => {
    const b = await mk(); await fin.setQuote(b.id, 8000, null, undefined, "a");
    const e = await fin.recordExpense({ bookingId: b.id, category: "Fuel", amount: 1500.5, spentOn: "2027-01-02", note: tag }, "a");
    await fin.recordExpense({ bookingId: b.id, category: "Toll", amount: 200, spentOn: "2027-01-02", note: tag }, "a");
    expect((await fin.bookingFinance(b.id))).toMatchObject({ costs: 1700.5, margin: 6299.5 });
    await fin.voidExpense(e.id, "a"); expect((await fin.bookingFinance(b.id)).costs).toBe(200);
    await expect(fin.recordExpense({ bookingId: b.id, category: "", amount: 5, spentOn: "2027-01-02" }, "a")).rejects.toThrow();
    const s = await fin.summary(day("2027-01-01"), day("2027-02-01")); expect(s.spent).toBeGreaterThanOrEqual(200); expect(s.byCategory.some((c) => c.category === "Toll")).toBe(true);
  });
  it("a driver can't be on two overlapping trips; licence and active checks", async () => {
    const d = await dbm.db().driver.create({ data: { name: "Test Driver", phone: "+919800000001", licenceExpiry: day("2030-01-01") } });
    const old = await dbm.db().driver.create({ data: { name: "Expired Licence", phone: "+919800000002", licenceExpiry: day("2027-10-01") } });
    const off = await dbm.db().driver.create({ data: { name: "Inactive", phone: "+919800000003", active: false } });
    const v2 = await dbm.db().vehicle.create({ data: { slug: `${tag}-v2`, name: "Fin Van 2", seats: 7 } });
    try {
      const a = await mk(); const b = await mk(); const c = await mk();
      await ops.assignVehicle(a.id, vehicleId, day("2027-10-10"), day("2027-10-12"), "x", d.id);
      await expect(ops.assignVehicle(b.id, v2.id, day("2027-10-11"), day("2027-10-13"), "x", d.id)).rejects.toMatchObject({ code: "conflict", message: expect.stringMatching(/driver/i) });
      await ops.assignVehicle(b.id, v2.id, day("2027-10-12"), day("2027-10-13"), "x", d.id); // back-to-back ok
      await expect(ops.assignVehicle(c.id, v2.id, day("2027-11-01"), day("2027-11-20"), "x", old.id)).rejects.toThrow(/licence expires/);
      await expect(ops.assignVehicle(c.id, v2.id, day("2027-11-01"), day("2027-11-02"), "x", off.id)).rejects.toThrow(/inactive/);
    } finally { await dbm.db().vehicleAssignment.deleteMany({ where: { vehicleId: { in: [vehicleId, v2.id] } } }); await dbm.db().vehicle.delete({ where: { id: v2.id } }); await dbm.db().driver.deleteMany({ where: { id: { in: [d.id, old.id, off.id] } } }); }
  });
});
