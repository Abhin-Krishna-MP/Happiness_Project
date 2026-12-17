import type { MetadataRoute } from "next";
import { content } from "@/lib/content";
import { siteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pk, vh, dests] = await Promise.all([
    content.listPackages(),
    content.listVehicles(),
    content.listDestinations(),
  ]);
  const base = siteUrl();
  const fixed = ["", "/packages", "/fleet", "/events", "/destinations", "/plan", "/about", "/journal", "/wishlist", "/contact"].map((p) => ({
    url: base + p,
  }));
  return [
    ...fixed,
    ...dests.map((d) => ({ url: `${base}/destinations/${d.slug}` })),
    ...pk.map((p) => ({ url: `${base}/packages/${p.slug}` })),
    ...vh.map((v) => ({ url: `${base}/fleet/${v.slug}` })),
  ];
}
