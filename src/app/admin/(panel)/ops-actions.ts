"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { OpsError, addEnquiryNote, assignVehicle, convertEnquiry, releaseAssignment, transitionBooking, updateEnquiryStatus } from "@/server/bookings";
import { BOOKING_STATUSES } from "@/lib/booking-machine";

export interface OpState { error?: string; ok?: string }
const id = z.string().min(1).max(40);
const wrap = async (fn: () => Promise<OpState | void>): Promise<OpState> => {
  try { return (await fn()) ?? { ok: "Saved." }; }
  catch (e) {
    if (e instanceof OpsError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: "Please check the form and try again." };
    if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
    if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message };
    console.error("admin action failed", e); return { error: "Something went wrong. Nothing was changed — please try again." };
  }
};
const IST = "+05:30";
const dayStart = (d: string) => new Date(`${z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(d)}T00:00:00${IST}`);

export async function enquiryStatusAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("enquiries.write");
    const p = z.object({ id, status: z.enum(["NEW", "CONTACTED", "INTERESTED", "LOST"]) }).parse(Object.fromEntries(fd));
    await updateEnquiryStatus(p.id, p.status, u.id); revalidatePath("/admin", "layout"); return { ok: "Status updated." }; });
}
export async function enquiryNoteAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("enquiries.write");
    const p = z.object({ id, body: z.string() }).parse(Object.fromEntries(fd));
    await addEnquiryNote(p.id, p.body, u.id); revalidatePath(`/admin/enquiries/${p.id}`); return { ok: "Note added." }; });
}
export async function convertAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("bookings.write");
    const p = z.object({ id }).parse(Object.fromEntries(fd));
    const b = await convertEnquiry(p.id, u.id); revalidatePath("/admin", "layout"); redirect(`/admin/bookings/${b.id}`); });
}
export async function transitionAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("bookings.write");
    const p = z.object({ id, to: z.enum(BOOKING_STATUSES), reason: z.string().max(500).optional() }).parse(Object.fromEntries(fd));
    await transitionBooking(p.id, p.to, u.id, p.reason); revalidatePath("/admin", "layout"); return { ok: "Status updated." }; });
}
export async function assignAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("fleet.assign");
    const p = z.object({ id, vehicleId: id, driverId: z.string().max(40).optional(), start: z.string(), end: z.string() }).parse(Object.fromEntries(fd));
    const startAt = dayStart(p.start); const endAt = new Date(dayStart(p.end).getTime() + 86_400_000); // end date is inclusive
    await assignVehicle(p.id, p.vehicleId, startAt, endAt, u.id, p.driverId || null); revalidatePath("/admin", "layout"); return { ok: "Vehicle assigned." }; });
}
export async function releaseAction(_: OpState, fd: FormData) {
  return wrap(async () => { const u = await authorize("fleet.assign");
    const p = z.object({ id }).parse(Object.fromEntries(fd)); await releaseAssignment(p.id, u.id); revalidatePath("/admin", "layout"); return { ok: "Vehicle released." }; });
}
