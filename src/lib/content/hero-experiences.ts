import "server-only";
import { unstable_cache } from "next/cache";
import { CONTENT_TAG } from "./index";
import { HERO_EXPERIENCES, type HeroExperienceConfig } from "./editorial";
import { db } from "@/server/db";

const loadHeroDb = unstable_cache(
  async () => db().heroExperience.findMany({ where: { active: true }, orderBy: { sort: "asc" } }),
  ["content", "hero-experiences"],
  { tags: [CONTENT_TAG], revalidate: 3600 },
);

export async function getHeroExperiences(): Promise<HeroExperienceConfig[]> {
  if (!process.env.DATABASE_URL) return HERO_EXPERIENCES;
  try {
    const rows = await loadHeroDb();
    if (!rows.length) return HERO_EXPERIENCES;
    return rows.map((r) => {
      const base = HERO_EXPERIENCES.find((x) => x.id === r.slug);
      return {
        id: r.slug,
        slug: r.destinationSlug,
        title: r.title,
        eyebrow: r.eyebrow,
        headlineStart: r.headlineStart,
        headlineItalic: r.headlineItalic,
        description: r.description,
        primaryCta: { label: r.primaryLabel, href: r.primaryHref },
        secondaryCta: {
          label: r.secondaryLabel,
          href: r.secondaryHref,
          action: base?.secondaryCta.action,
        },
        destinationSlug: (r.destinationSlug as HeroExperienceConfig["destinationSlug"]) || "alleppey",
        accentColor: r.accentColor,
        glowTint: r.glowTint,
        image: r.imageSrc
          ? { src: r.imageSrc, alt: r.imageAlt || r.title, tone: "emerald" as const }
          : base?.image ?? HERO_EXPERIENCES[0].image,
        thumbnail: base?.thumbnail ?? HERO_EXPERIENCES[0].thumbnail,
      };
    });
  } catch {
    return HERO_EXPERIENCES;
  }
}
