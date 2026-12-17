import { describe, expect, it, vi } from "vitest";
vi.mock("next/cache", () => ({ unstable_cache: <T extends (...a: never[]) => unknown>(fn: T) => fn }));

const URL_ = process.env.DATABASE_URL_TEST;
process.env.DATABASE_URL = URL_ ?? "";
const d = URL_ ? describe : describe.skip;
/** `representative: false` and absent mean the same thing; undefined props are dropped by JSON. */
const norm = (x: unknown) => JSON.parse(JSON.stringify(x, (k, v) => (k === "representative" && !v ? undefined : v)));

d("DB content matches the demo seed (mapping is lossless)", () => {
  it("returns identical content for every public content type", async () => {
    const { dbSource } = await import("../src/lib/content/db-source");
    const seed = await import("../src/lib/content/seed");
    expect(norm(await dbSource.getSettings())).toEqual(norm({ ...seed.settings, social: {} }));
    expect(norm(await dbSource.listDestinations())).toEqual(norm(seed.destinations));
    expect(norm(await dbSource.listPackages())).toEqual(norm(seed.packages));
    expect(norm(await dbSource.listVehicles())).toEqual(norm([...seed.vehicles].sort((a, b) => a.seats - b.seats)));
    expect(norm(await dbSource.listEventCategories())).toEqual(norm(seed.eventCategories));
    expect(norm(await dbSource.listEventTiers())).toEqual(norm(seed.eventTiers));
    expect(norm(await dbSource.listCateringMenus())).toEqual(norm(seed.cateringMenus));
    expect(norm(await dbSource.listTestimonials())).toEqual(norm(seed.testimonials));
    expect(norm(await dbSource.listFaqs())).toEqual(norm(seed.faqs));
    expect(norm((await dbSource.listDecorations()).map(({ id: _id, ...r }) => r))).toEqual(norm(seed.decorations.map(({ id: _id, ...r }) => r)));
    const rules = await dbSource.listPricingRules();
    expect(norm([...rules].sort((a, b) => a.vehicleSlug.localeCompare(b.vehicleSlug)))).toEqual(norm([...seed.pricingRules].sort((a, b) => a.vehicleSlug.localeCompare(b.vehicleSlug))));
  });
});
