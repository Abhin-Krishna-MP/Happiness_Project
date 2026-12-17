import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SmartImage } from "./smart-image";
import type { MediaAsset } from "@/lib/content/types";
import { siteUrl } from "@/lib/utils";

export function PageHero({ eyebrow, title, intro, image, crumbs }: { eyebrow: string; title: React.ReactNode; intro?: string; image?: MediaAsset; crumbs: { label: string; href: string }[] }) {
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ label: "Home", href: "/" }, ...crumbs].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: siteUrl() + c.href })) };
  return (
    <section className="relative isolate overflow-hidden bg-navy pb-16 pt-36 text-white sm:pb-20 sm:pt-44">
      {image && <SmartImage image={image} priority className="absolute inset-0 -z-10" sizes="100vw" />}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/60 to-navy/30" />
      <div className="container">
        <nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-1 text-xs text-white/70">
          <li><Link href="/" className="hover:text-white">Home</Link></li>
          {crumbs.map((c) => <li key={c.href} className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /><Link href={c.href} className="hover:text-white">{c.label}</Link></li>)}
        </ol></nav>
        <p className="eyebrow mt-8 flex items-center gap-3 text-gold-300"><span className="hairline" />{eyebrow}</p>
        <h1 className="mt-5 max-w-4xl font-display text-display-lg font-medium text-shadow-soft">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-lg text-white/85">{intro}</p>}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </section>
  );
}
