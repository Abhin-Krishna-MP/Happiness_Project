import "server-only";
import { fromPaise, toPaise } from "@/lib/money";
import { db, nullOrMissing, transaction } from "./db";
import { OpsError } from "./bookings";
import { nextReference } from "./references";

const active = nullOrMissing("voidedAt");

function positive(n: number, what: string) {
  if (!Number.isFinite(n) || n < 0.005 || n > 1e8) throw new OpsError(`${what} must be a positive amount.`);
  return toPaise(n);
}

export async function setQuote(bookingId: string, quoted: number, advance: number | null, note: string | undefined, actorId: string) {
  if (!Number.isFinite(quoted) || quoted < 0 || quoted > 1e8) throw new OpsError("Quoted amount must be zero or more.");
  if (advance != null && (!Number.isFinite(advance) || advance < 0 || advance > quoted)) throw new OpsError("Advance can't be more than the quoted amount.");
  await transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!b) throw new OpsError("Booking not found", "not_found");
    if (b.status === "CANCELLED") throw new OpsError("This booking is cancelled.");
    await tx.booking.update({ where: { id: bookingId }, data: { quotedPaise: toPaise(quoted), advancePaise: advance == null ? null : toPaise(advance), quoteNote: note?.trim() || null } });
    await tx.auditLog.create({ data: { actorId, action: "booking.quote", entityType: "Booking", entityId: bookingId, meta: { quoted, advance } } });
  });
}

export async function recordPayment(i: { bookingId: string; amount: number; method: "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE" | "OTHER"; reference?: string; receivedOn: string; note?: string }, actorId: string) {
  const amountPaise = positive(i.amount, "Payment");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.receivedOn) || Number.isNaN(Date.parse(i.receivedOn))) throw new OpsError("Enter a valid date.");
  if (new Date(i.receivedOn) > new Date(Date.now() + 86_400_000)) throw new OpsError("Payment date can't be in the future.");
  return transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: i.bookingId } });
    if (!b) throw new OpsError("Booking not found", "not_found");
    if (b.status === "CANCELLED") throw new OpsError("This booking is cancelled.");
    if (b.quotedPaise == null) throw new OpsError("Set the quoted amount first, so the balance is meaningful.");
    // All payments for a booking write the same document, so concurrent snapshots cannot both commit.
    await tx.booking.update({ where: { id: b.id }, data: { writeVersion: { increment: 1 } } });
    const paid = (await tx.payment.aggregate({ where: { bookingId: b.id, ...active }, _sum: { amountPaise: true } }))._sum.amountPaise ?? 0n;
    const balance = b.quotedPaise - paid;
    if (amountPaise > balance) throw new OpsError(`This would exceed the quoted amount (balance is ₹${fromPaise(balance).toFixed(2)}).`);
    const receiptNo = await nextReference(tx, "receipt");
    const p = await tx.payment.create({ data: { bookingId: b.id, receiptNo, amountPaise, method: i.method, reference: i.reference?.trim() || null, receivedOn: new Date(`${i.receivedOn}T00:00:00Z`), note: i.note?.trim() || null, recordedBy: actorId } });
    await tx.auditLog.create({ data: { actorId, action: "payment.record", entityType: "Payment", entityId: p.id, meta: { bookingId: b.id, amount: fromPaise(amountPaise), method: i.method, receiptNo } } });
    return p;
  }, true);
}

export async function voidPayment(paymentId: string, reason: string, actorId: string) {
  if (reason.trim().length < 3) throw new OpsError("Please give a reason for voiding.");
  await transaction(async (tx) => {
    const res = await tx.payment.updateMany({ where: { id: paymentId, ...active }, data: { voidedAt: new Date(), voidReason: reason.trim() } });
    if (res.count === 0) throw new OpsError("Payment not found or already voided.", "not_found");
    await tx.auditLog.create({ data: { actorId, action: "payment.void", entityType: "Payment", entityId: paymentId, meta: { reason } } });
  });
}

export async function recordExpense(i: { bookingId?: string; vehicleId?: string; category: string; amount: number; spentOn: string; note?: string }, actorId: string) {
  const amountPaise = positive(i.amount, "Expense");
  const category = i.category.trim().slice(0, 40);
  if (!category) throw new OpsError("Choose a category.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.spentOn) || Number.isNaN(Date.parse(i.spentOn))) throw new OpsError("Enter a valid date.");
  return transaction(async (tx) => {
    const e = await tx.expense.create({ data: {
      booking: i.bookingId ? { connect: { id: i.bookingId } } : undefined,
      vehicle: i.vehicleId ? { connect: { id: i.vehicleId } } : undefined,
      category, amountPaise, spentOn: new Date(`${i.spentOn}T00:00:00Z`), note: i.note?.trim() || null, recordedBy: actorId,
    } });
    await tx.auditLog.create({ data: { actorId, action: "expense.record", entityType: "Expense", entityId: e.id, meta: { amount: fromPaise(amountPaise), category } } });
    return e;
  });
}

export async function voidExpense(id: string, actorId: string) {
  await transaction(async (tx) => {
    const res = await tx.expense.updateMany({ where: { id, ...active }, data: { voidedAt: new Date() } });
    if (res.count === 0) throw new OpsError("Expense not found or already voided.", "not_found");
    await tx.auditLog.create({ data: { actorId, action: "expense.void", entityType: "Expense", entityId: id } });
  });
}

export async function bookingFinance(bookingId: string) {
  const [b, paid, spent] = await Promise.all([
    db().booking.findUnique({ where: { id: bookingId }, select: { quotedPaise: true, advancePaise: true } }),
    db().payment.aggregate({ where: { bookingId, ...active }, _sum: { amountPaise: true } }),
    db().expense.aggregate({ where: { bookingId, ...active }, _sum: { amountPaise: true } }),
  ]);
  const quote = b?.quotedPaise;
  const received = paid._sum.amountPaise ?? 0n;
  const costs = spent._sum.amountPaise ?? 0n;
  return {
    quoted: quote == null ? null : fromPaise(quote),
    advance: b?.advancePaise == null ? null : fromPaise(b.advancePaise),
    received: fromPaise(received),
    balance: quote == null ? null : fromPaise(quote - received),
    costs: fromPaise(costs),
    margin: quote == null ? null : fromPaise(quote - costs),
  };
}

export async function summary(from: Date, to: Date) {
  const payments = { ...active, receivedOn: { gte: from, lt: to } };
  const expenses = { ...active, spentOn: { gte: from, lt: to } };
  const [pay, exp, byMethod, byCat, balances] = await Promise.all([
    db().payment.aggregate({ where: payments, _sum: { amountPaise: true }, _count: true }),
    db().expense.aggregate({ where: expenses, _sum: { amountPaise: true }, _count: true }),
    db().payment.groupBy({ by: ["method"], where: payments, _sum: { amountPaise: true } }),
    db().expense.groupBy({ by: ["category"], where: expenses, _sum: { amountPaise: true } }),
    db().booking.aggregateRaw({ pipeline: [
      { $match: { status: { $ne: "CANCELLED" }, quoted_paise: { $ne: null } } },
      { $lookup: {
        from: "payments", localField: "_id", foreignField: "booking_id", as: "paid",
        pipeline: [{ $match: { voided_at: null } }, { $group: { _id: null, total: { $sum: "$amount_paise" } } }],
      } },
      { $group: { _id: null, outstanding: { $sum: {
        $subtract: ["$quoted_paise", { $ifNull: [{ $first: "$paid.total" }, 0] }],
      } } } },
      { $project: { _id: 0, outstanding: { $toString: "$outstanding" } } },
    ] }),
  ]);
  const received = pay._sum.amountPaise ?? 0n;
  const spent = exp._sum.amountPaise ?? 0n;
  const [total] = balances as unknown as { outstanding: string }[];
  return {
    received: fromPaise(received), spent: fromPaise(spent), net: fromPaise(received - spent),
    payments: pay._count, expenses: exp._count, outstanding: fromPaise(BigInt(total?.outstanding ?? "0")),
    byMethod: byMethod.map((m) => ({ method: m.method, amount: fromPaise(m._sum.amountPaise ?? 0n) })),
    byCategory: byCat.map((c) => ({ category: c.category, amount: fromPaise(c._sum.amountPaise ?? 0n) })),
  };
}
