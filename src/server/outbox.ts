import "server-only";
import { randomUUID } from "node:crypto";
import { db, transaction } from "./db";
import { defaultSender, NotConfiguredError, type EmailSender } from "./mail";

export const MAX_ATTEMPTS = 5;
/** Exponential backoff: 1m, 2m, 4m, 8m … capped at 1h. */
export const backoffMs = (attempt: number) => Math.min(60 * 60_000, 60_000 * 2 ** Math.max(0, attempt - 1));

/** Claims due jobs in one transaction. Expired claims are eligible for another worker. */
export async function processOutbox(opts: { limit?: number; sender?: () => EmailSender; admin?: string } = {}) {
  const prisma = db();
  const sender = opts.sender ?? defaultSender;
  const adminEmail = opts.admin ?? process.env.ADMIN_NOTIFY_EMAIL;
  const stats = { done: 0, retried: 0, failed: 0, skipped: 0 };
  const claimToken = randomUUID();
  const rows = await transaction(async (tx) => {
    const now = new Date();
    const due = { OR: [
      { status: "PENDING" as const, nextAttemptAt: { lte: now } },
      { status: "PROCESSING" as const, lockedAt: { lt: new Date(now.getTime() - 10 * 60_000) } },
    ] };
    const jobs = await tx.outboxEvent.findMany({ where: due, orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: opts.limit ?? 20 });
    if (jobs.length) {
      await tx.outboxEvent.updateMany({
        where: { id: { in: jobs.map((job) => job.id) } },
        data: { status: "PROCESSING", lockedAt: now, claimToken },
      });
    }
    return jobs;
  });

  for (const r of rows) {
    const claim = { id: r.id, status: "PROCESSING" as const, claimToken };
    const attempts = r.attempts + 1;
    let error: unknown;
    let sent = false;
    try {
      const payload = r.payload as { enquiryId: string };
      const enquiry = await prisma.enquiry.findUnique({ where: { id: payload.enquiryId }, include: { customer: true } });
      if (!enquiry) throw new Error("enquiry missing");
      const s = sender();
      if (r.type === "email.admin_new_enquiry") {
        if (!adminEmail) throw new NotConfiguredError("ADMIN_NOTIFY_EMAIL");
        await s.send({ to: adminEmail, subject: `New ${enquiry.kind.toLowerCase()} enquiry ${enquiry.ref}`, text: `${enquiry.customer.name} (${enquiry.customer.phone})\n${enquiry.message ?? ""}\n\nReview it in the admin dashboard.` });
      } else if (r.type === "email.customer_acknowledgement" && enquiry.customer.email) {
        await s.send({ to: enquiry.customer.email, subject: `We received your enquiry ${enquiry.ref}`, text: `Hello ${enquiry.customer.name},\n\nThank you for contacting Happiness Projects. Your enquiry reference is ${enquiry.ref}.\nThis is not a confirmed booking — our team will call you to confirm details and share a quotation.\n\nHappiness Projects, Thrissur` });
      } else throw new Error(`unknown job type ${r.type}`);
      sent = true;
    } catch (e) {
      error = e;
    }
    await transaction(async (tx) => {
      const unlocked = { claimToken: null, lockedAt: null };
      if (sent) {
        const result = await tx.outboxEvent.updateMany({ where: claim, data: { ...unlocked, status: "DONE", processedAt: new Date(), attempts, lastError: null } });
        return result.count ? "done" : null;
      }
      if (error instanceof NotConfiguredError) {
        const result = await tx.outboxEvent.updateMany({ where: claim, data: { ...unlocked, status: "PENDING", lastError: error.message, nextAttemptAt: new Date(Date.now() + 5 * 60_000) } });
        return result.count ? "skipped" : null;
      }
      const msg = error instanceof Error ? error.message.slice(0, 500) : "error";
      if (attempts >= MAX_ATTEMPTS) {
        const result = await tx.outboxEvent.updateMany({ where: claim, data: { ...unlocked, status: "FAILED", attempts, lastError: msg } });
        if (!result.count) return null;
        await tx.notification.create({ data: { kind: "system.delivery_failed", title: `Notification failed after ${attempts} attempts`, body: `${r.type}: ${msg}` } });
        return "failed";
      }
      const result = await tx.outboxEvent.updateMany({ where: claim, data: { ...unlocked, status: "PENDING", attempts, lastError: msg, nextAttemptAt: new Date(Date.now() + backoffMs(attempts)) } });
      return result.count ? "retried" : null;
    }).then((outcome) => { if (outcome) stats[outcome]++; });
  }
  return stats;
}
