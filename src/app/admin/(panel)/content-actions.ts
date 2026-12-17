"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { CONTENT_TAG } from "@/lib/content";
import type { OpState } from "./ops-actions";

const publish = () => {
  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
};
const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 60);
const num = (v: unknown) => (v === "" || v == null ? null : Number(v));
const fail = (e: unknown): OpState => {
  if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
  if (e instanceof z.ZodError)
    return {
      error: e.issues[0]?.message
        ? `Check the form: ${e.issues[0].path.join(".")} — ${e.issues[0].message}`
        : "Please check the form.",
    };
  if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message };
  if ((e as { code?: string })?.code === "P2002") return { error: "That slug or key is already used by another item." };
  console.error("content action failed", e);
  return { error: "Something went wrong. Nothing was changed." };
};
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, numbers and hyphens")
  .max(80);
const audit = (actorId: string, action: string, entityType: string, entityId: string, meta?: object) =>
  db().auditLog.create({ data: { actorId, action, entityType, entityId, meta: meta as never } });

export async function customerAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("customers.write");
    const p = z
      .object({ id: z.string().min(1), name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(160).or(z.literal("")) })
      .parse(Object.fromEntries(fd));
    await db().customer.update({ where: { id: p.id }, data: { name: p.name, email: p.email || null } });
    await audit(u.id, "customer.update", "Customer", p.id);
    revalidatePath("/admin", "layout");
    return { ok: "Customer saved." };
  } catch (e) {
    return fail(e);
  }
}

const pkgSchema = z.object({
  id: z.string().min(1),
  slug,
  title: z.string().trim().min(3).max(140),
  locationLabel: z.string().trim().min(2).max(120),
  days: z.coerce.number().int().min(1).max(60),
  nights: z.coerce.number().int().min(0).max(60),
  overview: z.string().trim().min(10).max(3000),
  highlights: z.string().max(3000),
  inclusions: z.string().max(3000),
  exclusions: z.string().max(3000),
  categories: z.string().max(300),
  startingPrice: z.string().max(12),
  seoTitle: z.string().max(70),
  seoDescription: z.string().max(170),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});

export async function packageAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("packages.write");
    const p = pkgSchema.parse(Object.fromEntries(fd));
    const price = num(p.startingPrice);
    if (price != null && (!Number.isFinite(price) || price < 0)) return { error: "Starting price must be a positive number or empty." };
    const data = {
      slug: p.slug,
      title: p.title,
      locationLabel: p.locationLabel,
      days: p.days,
      nights: p.nights,
      overview: p.overview,
      highlights: lines(p.highlights),
      inclusions: lines(p.inclusions),
      exclusions: lines(p.exclusions),
      categories: p.categories
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      startingPrice: price,
      priceIsIllustrative: fd.get("illustrative") === "on",
      featured: fd.get("featured") === "on",
      seoTitle: p.seoTitle || null,
      seoDescription: p.seoDescription || null,
      status: p.status,
    };
    const rec =
      p.id === "new"
        ? await db().tourPackage.create({ data: { ...data, imageAlt: p.title } })
        : await db().tourPackage.update({ where: { id: p.id }, data });
    await audit(u.id, p.id === "new" ? "package.create" : "package.update", "TourPackage", rec.id, { status: p.status });
    publish();
    if (p.id === "new") redirect(`/admin/packages/${rec.id}`);
    return { ok: p.status === "PUBLISHED" ? "Saved and live on the website." : "Saved (not visible on the website)." };
  } catch (e) {
    return fail(e);
  }
}

export async function packageDaysAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("packages.write");
    const packageId = z.string().min(1).parse(fd.get("packageId"));
    const raw = z.string().max(15000).parse(fd.get("daysText"));
    const parsedDays = raw
      .split(/\r?\n/)
      .map((row) => row.trim())
      .filter(Boolean)
      .map((row, idx) => {
        const [titlePart, ...descParts] = row.split("|");
        return {
          day: idx + 1,
          title: (titlePart ?? `Day ${idx + 1}`).trim().slice(0, 140),
          description: descParts.join("|").trim().slice(0, 1500),
        };
      });
    await db().packageDay.deleteMany({ where: { packageId } });
    if (parsedDays.length > 0) {
      await db().packageDay.createMany({ data: parsedDays.map((d) => ({ packageId, ...d })) });
    }
    await audit(u.id, "package.itinerary.update", "TourPackage", packageId, { days: parsedDays.length });
    publish();
    return { ok: `Saved ${parsedDays.length} itinerary day${parsedDays.length === 1 ? "" : "s"}.` };
  } catch (e) {
    return fail(e);
  }
}

export async function packageDeleteAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("packages.write");
    const id = z.string().min(1).parse(fd.get("id"));
    await db().tourPackage.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
    await audit(u.id, "package.delete", "TourPackage", id);
    publish();
    redirect("/admin/packages");
  } catch (e) {
    return fail(e);
  }
}

export async function tierAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("events.write");
    const p = z
      .object({ id: z.string().min(1), summary: z.string().trim().min(5).max(400), inclusions: z.string().max(3000), startingPrice: z.string().max(12) })
      .parse(Object.fromEntries(fd));
    const price = num(p.startingPrice);
    if (price != null && (!Number.isFinite(price) || price < 0)) return { error: "Price must be a positive number or empty." };
    await db().eventTier.update({ where: { id: p.id }, data: { summary: p.summary, inclusions: lines(p.inclusions), startingPrice: price } });
    await audit(u.id, "event.tier.update", "EventTier", p.id);
    publish();
    return { ok: "Saved and live on the website." };
  } catch (e) {
    return fail(e);
  }
}

export async function categoryAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("events.write");
    const p = z
      .object({ id: z.string().min(1), summary: z.string().trim().min(5).max(500), services: z.string().max(3000) })
      .parse(Object.fromEntries(fd));
    await db().eventCategory.update({ where: { id: p.id }, data: { summary: p.summary, services: lines(p.services) } });
    await audit(u.id, "event.category.update", "EventCategory", p.id);
    publish();
    return { ok: "Saved and live on the website." };
  } catch (e) {
    return fail(e);
  }
}

export async function decorationAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("events.write");
    const p = z
      .object({ id: z.string().min(1), title: z.string().trim().min(2).max(140), category: z.string().trim().min(2).max(80) })
      .parse(Object.fromEntries(fd));
    const rec =
      p.id === "new"
        ? await db().decoration.create({ data: { title: p.title, category: p.category, imageAlt: p.title } })
        : await db().decoration.update({ where: { id: p.id }, data: { title: p.title, category: p.category } });
    await audit(u.id, p.id === "new" ? "decoration.create" : "decoration.update", "Decoration", rec.id);
    publish();
    return { ok: "Event theme / lookbook item saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function cateringAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("events.write");
    const p = z
      .object({
        id: z.string().min(1),
        description: z.string().trim().min(5).max(500),
        sampleDishes: z.string().max(2000),
        pricePerPerson: z.string().max(12),
      })
      .parse(Object.fromEntries(fd));
    const price = num(p.pricePerPerson);
    if (price != null && (!Number.isFinite(price) || price < 0)) return { error: "Price per person must be positive or empty." };
    await db().cateringMenu.update({
      where: { id: p.id },
      data: { description: p.description, sampleDishes: lines(p.sampleDishes), pricePerPerson: price, isSample: fd.get("isSample") === "on" },
    });
    await audit(u.id, "catering.update", "CateringMenu", p.id);
    publish();
    return { ok: "Catering menu saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function vehicleAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("fleet.write");
    const p = z
      .object({
        id: z.string().min(1),
        status: z.enum(["ACTIVE", "MAINTENANCE", "ARCHIVED"]),
        registration: z.string().trim().toUpperCase().max(20),
        startingPrice: z.string().max(12),
        luggage: z.string().trim().max(120).optional().default(""),
        airConditioned: z.enum(["unknown", "yes", "no"]).optional().default("unknown"),
        summary: z.string().trim().max(400).optional(),
        amenities: z.string().max(1500).optional(),
        suitableFor: z.string().max(1500).optional(),
      })
      .parse(Object.fromEntries(fd));
    const price = num(p.startingPrice);
    if (price != null && (!Number.isFinite(price) || price < 0)) return { error: "Price must be a positive number or empty." };
    if (p.status !== "ACTIVE") {
      const live = await db().vehicleAssignment.count({ where: { vehicleId: p.id, ...nullOrMissing("releasedAt"), endAt: { gt: new Date() } } });
      if (live > 0)
        return {
          error: `This vehicle has ${live} upcoming assignment${live > 1 ? "s" : ""}. Reassign or release them before taking it out of service.`,
        };
    }
    const acValue = p.airConditioned === "yes" ? true : p.airConditioned === "no" ? false : null;
    await db().vehicle.update({
      where: { id: p.id },
      data: {
        status: p.status,
        registration: p.registration || null,
        startingPrice: price,
        luggage: p.luggage || null,
        airConditioned: acValue,
        ...(p.summary !== undefined ? { summary: p.summary } : {}),
        ...(p.amenities !== undefined ? { amenities: lines(p.amenities) } : {}),
        ...(p.suitableFor !== undefined ? { suitableFor: lines(p.suitableFor) } : {}),
      },
    });
    await audit(u.id, "vehicle.update", "Vehicle", p.id, { status: p.status });
    publish();
    revalidatePath("/admin", "layout");
    return { ok: "Vehicle details saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function pricingRuleAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("fleet.write");
    const p = z
      .object({
        vehicleId: z.string().min(1),
        ratePerKm: z.coerce.number().positive().max(500),
        minKmPerDay: z.coerce.number().int().positive().max(1000),
        driverAllowancePerDay: z.coerce.number().min(0).max(10000),
        nightChargePerNight: z.coerce.number().min(0).max(10000),
      })
      .parse(Object.fromEntries(fd));
    await db().pricingRule.upsert({
      where: { vehicleId: p.vehicleId },
      create: { ...p, isDemo: fd.get("isDemo") === "on" },
      update: {
        ratePerKm: p.ratePerKm,
        minKmPerDay: p.minKmPerDay,
        driverAllowancePerDay: p.driverAllowancePerDay,
        nightChargePerNight: p.nightChargePerNight,
        isDemo: fd.get("isDemo") === "on",
      },
    });
    await audit(u.id, "pricing_rule.update", "Vehicle", p.vehicleId);
    publish();
    return { ok: "Pricing rule updated." };
  } catch (e) {
    return fail(e);
  }
}

export async function destinationAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("packages.write");
    const p = z
      .object({
        id: z.string().min(1),
        slug,
        name: z.string().trim().min(2).max(120),
        scope: z.enum(["kerala", "india"]),
        state: z.string().trim().min(2).max(80),
        summary: z.string().trim().min(10).max(500),
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
        approxKm: z.coerce.number().int().min(1).max(5000),
      })
      .parse(Object.fromEntries(fd));
    const rec =
      p.id === "new"
        ? await db().destination.create({ data: { slug: p.slug, name: p.name, scope: p.scope, state: p.state, summary: p.summary, lat: p.lat, lng: p.lng, approxKm: p.approxKm, imageAlt: p.name } })
        : await db().destination.update({ where: { id: p.id }, data: { slug: p.slug, name: p.name, scope: p.scope, state: p.state, summary: p.summary, lat: p.lat, lng: p.lng, approxKm: p.approxKm } });
    await audit(u.id, p.id === "new" ? "destination.create" : "destination.update", "Destination", rec.id);
    publish();
    return { ok: "Destination saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function settingsAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("settings.write");
    const p = z
      .object({
        name: z.string().trim().min(2).max(120),
        tagline: z.string().trim().min(2).max(120),
        phoneDisplay: z.string().trim().min(6).max(30),
        phoneE164: z.string().trim().min(6).max(20),
        whatsappE164: z.string().trim().min(6).max(20),
        email: z.string().trim().email().max(160),
        city: z.string().trim().min(2).max(80),
        region: z.string().trim().min(2).max(80),
        country: z.string().trim().min(2).max(80),
        streetAddress: z.string().trim().max(240),
        instagramUrl: z.string().trim().max(240),
        facebookUrl: z.string().trim().max(240),
        youtubeUrl: z.string().trim().max(240),
      })
      .parse(Object.fromEntries(fd));
    await db().businessSettings.update({
      where: { id: "main" },
      data: {
        name: p.name,
        tagline: p.tagline,
        phoneDisplay: p.phoneDisplay,
        phoneE164: p.phoneE164,
        whatsappE164: p.whatsappE164,
        email: p.email,
        city: p.city,
        region: p.region,
        country: p.country,
        streetAddress: p.streetAddress || null,
        instagramUrl: p.instagramUrl || null,
        facebookUrl: p.facebookUrl || null,
        youtubeUrl: p.youtubeUrl || null,
      },
    });
    await audit(u.id, "settings.update", "BusinessSettings", "main");
    publish();
    return { ok: "Business & contact settings saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function heroExperienceAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("settings.write");
    const p = z
      .object({
        id: z.string().min(1),
        title: z.string().trim().min(2).max(100),
        eyebrow: z.string().trim().min(2).max(140),
        headlineStart: z.string().trim().min(2).max(120),
        headlineItalic: z.string().trim().min(2).max(120),
        description: z.string().trim().min(10).max(500),
        primaryLabel: z.string().trim().min(2).max(60),
        primaryHref: z.string().trim().min(1).max(160),
        destinationSlug: z.string().trim().min(2).max(60),
      })
      .parse(Object.fromEntries(fd));
    await db().heroExperience.update({
      where: { id: p.id },
      data: {
        title: p.title,
        eyebrow: p.eyebrow,
        headlineStart: p.headlineStart,
        headlineItalic: p.headlineItalic,
        description: p.description,
        primaryLabel: p.primaryLabel,
        primaryHref: p.primaryHref,
        destinationSlug: p.destinationSlug,
        active: fd.get("active") === "on",
      },
    });
    await audit(u.id, "hero_experience.update", "HeroExperience", p.id);
    publish();
    return { ok: "Hero experience updated." };
  } catch (e) {
    return fail(e);
  }
}

export async function testimonialAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("settings.write");
    const p = z
      .object({
        id: z.string().min(1),
        name: z.string().trim().min(2).max(120),
        context: z.string().trim().min(2).max(120),
        quote: z.string().trim().min(10).max(1000),
      })
      .parse(Object.fromEntries(fd));
    const data = { name: p.name, context: p.context, quote: p.quote, isDemo: fd.get("isDemo") === "on", published: fd.get("published") === "on" };
    const rec =
      p.id === "new"
        ? await db().testimonial.create({ data })
        : await db().testimonial.update({ where: { id: p.id }, data });
    await audit(u.id, p.id === "new" ? "testimonial.create" : "testimonial.update", "Testimonial", rec.id);
    publish();
    return { ok: "Testimonial saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function faqAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("settings.write");
    const p = z
      .object({ id: z.string().min(1), question: z.string().trim().min(5).max(300), answer: z.string().trim().min(5).max(1500) })
      .parse(Object.fromEntries(fd));
    const rec =
      p.id === "new"
        ? await db().faq.create({ data: { question: p.question, answer: p.answer } })
        : await db().faq.update({ where: { id: p.id }, data: { question: p.question, answer: p.answer } });
    await audit(u.id, p.id === "new" ? "faq.create" : "faq.update", "Faq", rec.id);
    publish();
    return { ok: "FAQ saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function siteContentAction(_: OpState, fd: FormData): Promise<OpState> {
  try {
    const u = await authorize("settings.write");
    const p = z
      .object({
        key: z.string().trim().min(2).max(120),
        locale: z.enum(["en", "ml", "hi"]),
        section: z.string().trim().min(2).max(60).default("general"),
        value: z.string().trim().min(1).max(2000),
      })
      .parse(Object.fromEntries(fd));
    const rec = await db().siteContent.upsert({
      where: { key_locale: { key: p.key, locale: p.locale } },
      create: p,
      update: { value: p.value, section: p.section },
    });
    await audit(u.id, "site_content.upsert", "SiteContent", rec.id, { key: p.key, locale: p.locale });
    publish();
    return { ok: "Translation / website copy saved." };
  } catch (e) {
    return fail(e);
  }
}
