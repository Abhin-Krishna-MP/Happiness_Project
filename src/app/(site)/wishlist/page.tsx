import type { Metadata } from "next";
import { WishlistPageClient } from "@/components/interactive/wishlist-page-client";
import { PageHero } from "@/components/ui/page-hero";
import { media } from "@/lib/content/media";

export const metadata: Metadata = {
  title: "My Wishlist & Recently Viewed",
  description: "View your saved Kerala tour packages, destinations, fleet vehicles, and event concepts.",
  alternates: { canonical: "/wishlist" },
};

export default function WishlistPage() {
  return (
    <>
      <PageHero
        eyebrow="Saved Collection"
        title={
          <>
            Your Wishlist &amp; <em>Recently Viewed</em>
          </>
        }
        intro="Saved on this device — review your favourite journeys, vehicles, and event ideas whenever you are ready to enquire."
        image={media.alleppey}
        crumbs={[{ label: "Wishlist", href: "/wishlist" }]}
      />
      <WishlistPageClient />
    </>
  );
}
