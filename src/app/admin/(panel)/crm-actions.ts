"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { CONTENT_TAG } from "@/lib/content";
import type { OpState } from "./ops-actions";

const id = z.string().min(1).max(40);
const wrap = async (fn: () => Promise<OpState>): Promise<OpState> => { try { return await fn(); } catch (e) {
  if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
  if (e instanceof z.ZodError) return { error: `Please check: ${e.issues[0]?.path.join(".")} — ${e.issues[0]?.message}` };
  if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message };
  console.error("crm action failed", e); return { error: "Something went wrong. Nothing was changed." }; } };
const done = (ok: string): OpState => { revalidatePath("/admin", "layout"); return { ok }; };

export const taskAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("tasks.write");
  const p = z.object({ title: z.string().trim().min(2).max(200), dueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), ref: z.string().trim().max(30) }).parse(Object.fromEntries(fd));
  let enquiryId: string | undefined, bookingId: string | undefined;
  if (p.ref) { // optional link by human reference
    const e = await db().enquiry.findUnique({ where: { ref: p.ref.toUpperCase() }, select: { id: true } }); const b = e ? null : await db().booking.findUnique({ where: { ref: p.ref.toUpperCase() }, select: { id: true } });
    if (!e && !b) return { error: `No enquiry or booking found with reference ${p.ref}.` }; enquiryId = e?.id; bookingId = b?.id; }
  const t = await db().followUpTask.create({ data: { title: p.title, dueOn: new Date(`${p.dueOn}T00:00:00Z`), enquiryId, bookingId, createdBy: u.id } });
  await db().auditLog.create({ data: { actorId: u.id, action: "task.create", entityType: "FollowUpTask", entityId: t.id } }); return done("Task added."); });

export const taskDoneAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("tasks.write");
  const p = z.object({ id, undo: z.string().optional() }).parse(Object.fromEntries(fd));
  await db().followUpTask.update({ where: { id: p.id }, data: { doneAt: p.undo ? null : new Date() } });
  await db().auditLog.create({ data: { actorId: u.id, action: p.undo ? "task.reopen" : "task.done", entityType: "FollowUpTask", entityId: p.id } }); return done(p.undo ? "Task reopened." : "Task done."); });

/** Spam / duplicate enquiries go to the recycle bin (soft delete). An enquiry that became a booking can't be removed. */
export const enquiryTrashAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("enquiries.write");
  const p = z.object({ id }).parse(Object.fromEntries(fd));
  const e = await db().enquiry.findFirst({ where: { id: p.id, ...nullOrMissing("deletedAt") }, include: { booking: true } }); if (!e) return { error: "Enquiry not found." };
  if (e.booking) return { error: "This enquiry has a booking and can't be removed." };
  await db().enquiry.update({ where: { id: p.id }, data: { deletedAt: new Date() } });
  await db().auditLog.create({ data: { actorId: u.id, action: "enquiry.trash", entityType: "Enquiry", entityId: p.id } }); revalidatePath("/admin", "layout"); redirect("/admin/enquiries"); });

export const restoreAction = async (_: OpState, fd: FormData) => wrap(async () => { const u = await authorize("recycle.manage");
  const p = z.object({ kind: z.enum(["package", "enquiry", "customer"]), id }).parse(Object.fromEntries(fd));
  if (p.kind === "package") { await db().tourPackage.update({ where: { id: p.id }, data: { deletedAt: null, status: "DRAFT" } }); revalidateTag(CONTENT_TAG); }
  else if (p.kind === "enquiry") await db().enquiry.update({ where: { id: p.id }, data: { deletedAt: null } });
  else await db().customer.update({ where: { id: p.id }, data: { deletedAt: null } });
  await db().auditLog.create({ data: { actorId: u.id, action: `${p.kind}.restore`, entityType: p.kind, entityId: p.id } }); return done("Restored."); });
