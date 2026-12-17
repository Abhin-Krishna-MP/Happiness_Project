import type { MetadataRoute } from "next";
import { content } from "@/lib/content";
import { siteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pk, vh] = await Promise.all([content.listPackages(), content.listVehicles()]);
  const base = siteUrl();
  const fixed = ["", "/packages", "/fleet", "/events", "/destinations", "/plan", "/contact"].map((p) => ({ url: base + p }));
  return [...fixed, ...pk.map((p) => ({ url: `${base}/packages/${p.slug}` })), ...vh.map((v) => ({ url: `${base}/fleet/${v.slug}` }))];
}
