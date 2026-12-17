"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { OpsError, transitionBooking } from "@/server/bookings";
import { recordExpense, recordPayment, setQuote, voidExpense, voidPayment } from "@/server/finance";
import { createAdminUser, passwordProblem } from "@/server/auth/core";
import { db, nullOrMissing } from "@/server/db";
import { normalisePhone } from "@/server/validation";
import type { OpState } from "./ops-actions";

const id = z.string().min(1).max(40);
const money = z.string().trim().regex(/^\d{1,9}(\.\d{1,2})?$/, "enter a number like 2500 or 2500.50");
const wrap = async (fn: () => Promise<OpState>): Promise<OpState> => {
  try { return await fn(); } catch (e) {
    if (e instanceof OpsError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: `Please check: ${e.issues[0]?.path.join(".")} — ${e.issues[0]?.message}` };
    if (e instanceof Error && /permission|signed in|Password/i.test(e.message)) return { error: e.message };
    if ((e as { code?: string })?.code === "P2002") return { error: "That email or phone is already in use." };
    console.error("finance/driver action failed", e); return { error: "Something went wrong. Nothing was changed." };
  }
};
const done = (ok: string): OpState => { revalidatePath("/admin", "layout"); revalidatePath("/driver"); return { ok }; };

export const quoteAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("quotations.write");
  const p = z.object({ id, quoted: money, advance: z.string().trim().max(12), note: z.string().max(300) }).parse(Object.fromEntries(fd));
  if (p.advance && !money.safeParse(p.advance).success) return { error: "Advance must be a number." };
  await setQuote(p.id, Number(p.quoted), p.advance ? Number(p.advance) : null, p.note, u.id); return done("Quote saved."); });

export const paymentAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("finance.write");
  const p = z.object({ id, amount: money, method: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"]), reference: z.string().max(80), receivedOn: z.string(), note: z.string().max(300) }).parse(Object.fromEntries(fd));
  const r = await recordPayment({ bookingId: p.id, amount: Number(p.amount), method: p.method, reference: p.reference, receivedOn: p.receivedOn, note: p.note }, u.id); return done(`Recorded as ${r.receiptNo}.`); });

export const voidPaymentAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("finance.write");
  const p = z.object({ id, reason: z.string().min(3).max(200) }).parse(Object.fromEntries(fd)); await voidPayment(p.id, p.reason, u.id); return done("Payment voided."); });

export const expenseAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("finance.write");
  const p = z.object({ bookingId: z.string().max(40), vehicleId: z.string().max(40), category: z.string().min(2).max(40), amount: money, spentOn: z.string(), note: z.string().max(300) }).parse(Object.fromEntries(fd));
  await recordExpense({ bookingId: p.bookingId || undefined, vehicleId: p.vehicleId || undefined, category: p.category, amount: Number(p.amount), spentOn: p.spentOn, note: p.note }, u.id); return done("Expense recorded."); });

export const voidExpenseAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("finance.write");
  await voidExpense(z.object({ id }).parse(Object.fromEntries(fd)).id, u.id); return done("Expense voided."); });

export const driverAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("drivers.write");
  const p = z.object({ id: z.string().max(40), name: z.string().trim().min(2).max(100), phone: z.string().trim().min(8).max(20), licenceNo: z.string().max(30), licenceExpiry: z.string().max(10) }).parse(Object.fromEntries(fd));
  const phone = normalisePhone(p.phone); if (!phone) return { error: "Enter a valid phone number." };
  if (p.licenceExpiry && Number.isNaN(Date.parse(p.licenceExpiry))) return { error: "Enter a valid licence expiry date." };
  const data = { name: p.name, phone, licenceNo: p.licenceNo || null, licenceExpiry: p.licenceExpiry ? new Date(`${p.licenceExpiry}T00:00:00Z`) : null };
  const driver = p.id ? await db().driver.update({ where: { id: p.id }, data: { ...data, active: fd.get("active") === "on" } }) : await db().driver.create({ data });
  await db().auditLog.create({ data: { actorId: u.id, action: p.id ? "driver.update" : "driver.create", entityType: "Driver", entityId: driver.id } });
  return done(p.id ? "Driver saved." : "Driver added."); });

/** Owner-only: creates a DRIVER sign-in and links it to an existing driver profile. Touches nothing else. */
export const driverLoginAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("users.manage");
  const p = z.object({ id, email: z.string().trim().email().max(160), password: z.string().max(200) }).parse(Object.fromEntries(fd));
  const d = await db().driver.findFirst({ where: { id: p.id, ...nullOrMissing("deletedAt") } }); if (!d) return { error: "Driver not found." };
  if (d.adminUserId) return { error: "This driver already has a login." };
  const weak = passwordProblem(p.password); if (weak) return { error: weak };
  const user = await createAdminUser({ email: p.email, name: d.name, password: p.password, role: "DRIVER" });
  await db().driver.update({ where: { id: d.id }, data: { adminUserId: user.id } });
  await db().auditLog.create({ data: { actorId: u.id, action: "user.create", entityType: "AdminUser", entityId: user.id, meta: { role: "DRIVER", driverId: d.id } } });
  return done("Login created."); });

/** Drivers move only their OWN trips, and only along ASSIGNED → IN_PROGRESS → COMPLETED. */
export const tripAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("driver.trips");
  const p = z.object({ id, to: z.enum(["IN_PROGRESS", "COMPLETED"]) }).parse(Object.fromEntries(fd));
  const driver = await db().driver.findFirst({ where: { adminUserId: u.id, active: true, ...nullOrMissing("deletedAt") } });
  if (!driver) throw new OpsError("Your account isn't linked to a driver profile. Ask the office.");
  const mine = await db().vehicleAssignment.findFirst({ where: { bookingId: p.id, driverId: driver.id, ...nullOrMissing("releasedAt") } });
  if (!mine) throw new OpsError("That trip isn't assigned to you.");
  await transitionBooking(p.id, p.to, u.id, p.to === "COMPLETED" ? "Completed by driver" : "Started by driver"); return done(p.to === "COMPLETED" ? "Trip completed." : "Trip started."); });
