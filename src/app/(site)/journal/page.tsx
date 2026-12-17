import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { JOURNAL_ENTRIES } from "@/lib/content/editorial";
import { media } from "@/lib/content/media";
import { PageHero } from "@/components/ui/page-hero";
import { SmartImage } from "@/components/ui/smart-image";

export const metadata: Metadata = {
  title: "Travel & Celebration Journal",
  description:
    "Practical planning notes for Kerala circuits, monsoon waterfalls, selecting group vehicles, and coordinating wedding celebrations.",
  alternates: { canonical: "/journal" },
};

export default function JournalPage() {
  return (
    <>
      <PageHero
        eyebrow="Field Notes & Planning Guides"
        title={
          <>
            The Happiness <em>Journal</em>
          </>
        }
        intro="Thoughtful notes from our planners in Thrissur on pacing Kerala routes, choosing vehicles, and organizing celebrations calmly."
        image={media.heroCultural}
        crumbs={[{ label: "Journal", href: "/journal" }]}
      />

      <div className="container py-14 sm:py-20">
        <div className="grid gap-8 md:grid-cols-2">
          {JOURNAL_ENTRIES.map((entry) => (
            <article key={entry.slug} className="flex flex-col overflow-hidden rounded-xl2 bg-white shadow-soft transition hover:shadow-lift">
              <div className="relative aspect-[16/9]">
                <SmartImage image={entry.image} sizes="(min-width:768px) 50vw, 100vw" className="absolute inset-0" />
                <span className="absolute left-4 top-4 rounded-full bg-ivory/95 px-3 py-1 text-[11px] font-bold text-navy">
                  {entry.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="flex items-center gap-2 text-xs font-semibold text-teal">
                  <BookOpen className="h-3.5 w-3.5" /> {entry.readTime}
                </p>
                <h2 className="mt-2 font-display text-3xl font-medium text-navy">{entry.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-navy-500">{entry.excerpt}</p>
                <ul className="mt-4 space-y-1.5 border-t border-navy/5 pt-4 text-xs text-navy/80">
                  {entry.highlights.map((h) => (
                    <li key={h}>• {h}</li>
                  ))}
                </ul>
                <div className="mt-auto pt-5">
                  <Link
                    href={entry.destinationSlug ? `/destinations/${entry.destinationSlug}` : "/plan"}
                    className="inline-flex items-center gap-2 text-xs font-bold text-coral-600 hover:underline"
                  >
                    {entry.destinationSlug ? "Explore related destination" : "Start custom planning"} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
