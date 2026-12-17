"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { CONTENT_TAG } from "@/lib/content";
import type { OpState } from "./ops-actions";

const publish = () => { revalidateTag(CONTENT_TAG); revalidatePath("/", "layout"); };
const lines = (s: string) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 60);
const num = (v: unknown) => (v === "" || v == null ? null : Number(v));
const fail = (e: unknown): OpState => {
  if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
  if (e instanceof z.ZodError) return { error: e.issues[0]?.message ? `Check the form: ${e.issues[0].path.join(".")} — ${e.issues[0].message}` : "Please check the form." };
  if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message };
  if ((e as { code?: string })?.code === "P2002") return { error: "That slug is already used by another item." };
  console.error("content action failed", e); return { error: "Something went wrong. Nothing was changed." };
};
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, numbers and hyphens").max(80);
const audit = (actorId: string, action: string, entityType: string, entityId: string, meta?: object) => db().auditLog.create({ data: { actorId, action, entityType, entityId, meta: meta as never } });

export async function customerAction(_: OpState, fd: FormData): Promise<OpState> {
  try { const u = await authorize("customers.write");
    const p = z.object({ id: z.string().min(1), name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(160).or(z.literal("")) }).parse(Object.fromEntries(fd));
    await db().customer.update({ where: { id: p.id }, data: { name: p.name, email: p.email || null } });
    await audit(u.id, "customer.update", "Customer", p.id); revalidatePath("/admin", "layout"); return { ok: "Customer saved." };
  } catch (e) { return fail(e); }
}

const pkgSchema = z.object({
  id: z.string().min(1), slug, title: z.string().trim().min(3).max(140), locationLabel: z.string().trim().min(2).max(120),
  days: z.coerce.number().int().min(1).max(60), nights: z.coerce.number().int().min(0).max(60),
  overview: z.string().trim().min(10).max(3000), highlights: z.string().max(3000), inclusions: z.string().max(3000), exclusions: z.string().max(3000),
  categories: z.string().max(300), startingPrice: z.string().max(12), seoTitle: z.string().max(70), seoDescription: z.string().max(170),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});
export async function packageAction(_: OpState, fd: FormData): Promise<OpState> {
  try { const u = await authorize("packages.write");
    const p = pkgSchema.parse(Object.fromEntries(fd));
    const price = num(p.startingPrice); if (price != null && (!Number.isFinite(price) || price < 0)) return { error: "Starting price must be a positive number or empty." };
    const data = { slug: p.slug, title: p.title, locationLabel: p.locationLabel, days: p.days, nights: p.nights, overview: p.overview, highlights: lines(p.highlights), inclusions: lines(p.inclusions), exclusions: lines(p.exclusions),
      categories: p.categories.split(",").map((x) => x.trim()).filter(Boolean), startingPrice: price, priceIsIllustrative: fd.get("illustrative") === "on", featured: fd.get("featured") === "on",
      seoTitle: p.seoTitle || null, seoDescription: p.seoDescription || null, status: p.status };
    const rec = p.id === "new" ? await db().tourPackage.create({ data: { ...data, imageAlt: p.title } }) : await db().tourPackage.update({ where: { id: p.id }, data });
    await audit(u.id, p.id === "new" ? "package.create" : "package.update", "TourPackage", rec.id, { status: p.status });
    publish(); if (p.id === "new") redirect(`/admin/packages/${rec.id}`);
    return { ok: p.status === "PUBLISHED" ? "Saved and live on the website." : "Saved (not visible on the website)." };
  } catch (e) { return fail(e); }
}
export async function packageDeleteAction(_: OpState, fd: FormData): Promise<OpState> {
  try { const u = await authorize("packages.write"); const id = z.string().min(1).parse(fd.get("id"));
    await db().tourPackage.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
    await audit(u.id, "package.delete", "TourPackage", id); publish(); redirect("/admin/packages");
  } catch (e) { return fail(e); }
}

export async function tierAction(_: OpState, fd: FormData): Promise<OpState> {
  try { const u = await authorize("events.write");
    const p = z.object({ id: z.string().min(1), summary: z.string().trim().min(5).max(400), inclusions: z.string().max(3000), startingPrice: z.string().max(12) }).parse(Object.fromEntries(fd));
    const price = num(p.startingPrice); if (price != null && (!Number.isFinite(price) || price < 0)) return { error: "Price must be a positive number or empty." };
    await db().eventTier.update({ where: { id: p.id }, data: { summary: p.summary, inclusions: lines(p.inclusions), startingPrice: price } });
    await audit(u.id, "event.tier.update", "EventTier", p.id); publish(); return { ok: "Saved and live on the website." };
  } catch (e) { return fail(e); }
}
export async function categoryAction(_: OpState, fd: FormData): Promise<OpState> {
  try { const u = await authorize("events.write");
    const p = z.object({ id: z.string().min(1), summary: z.string().trim().min(5).max(500), services: z.string().max(3000) }).parse(Object.fromEntries(fd));
    await db().eventCategory.update({ where: { id: p.id }, data: { summary: p.summary, services: lines(p.services) } });
    await audit(u.id, "event.category.update", "EventCategory", p.id); publish(); return { ok: "Saved and live on the website." };
  } catch (e) { return fail(e); }
}

export async function vehicleAction(_: OpState, fd: FormData): Promise<OpState> {
  try { const u = await authorize("fleet.write");
    const p = z.object({ id: z.string().min(1), status: z.enum(["ACTIVE", "MAINTENANCE", "ARCHIVED"]), registration: z.string().trim().toUpperCase().max(20), startingPrice: z.string().max(12) }).parse(Object.fromEntries(fd));
    const price = num(p.startingPrice); if (price != null && (!Number.isFinite(price) || price < 0)) return { error: "Price must be a positive number or empty." };
    if (p.status !== "ACTIVE") { const live = await db().vehicleAssignment.count({ where: { vehicleId: p.id, ...nullOrMissing("releasedAt"), endAt: { gt: new Date() } } });
      if (live > 0) return { error: `This vehicle has ${live} upcoming assignment${live > 1 ? "s" : ""}. Reassign or release them before taking it out of service.` }; }
    await db().vehicle.update({ where: { id: p.id }, data: { status: p.status, registration: p.registration || null, startingPrice: price } });
    await audit(u.id, "vehicle.update", "Vehicle", p.id, { status: p.status }); publish(); revalidatePath("/admin", "layout"); return { ok: "Vehicle saved." };
  } catch (e) { return fail(e); }
}
