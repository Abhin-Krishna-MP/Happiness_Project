import { SiteChrome } from "@/components/layout/site-chrome";
import { content } from "@/lib/content";
import { I18nProvider } from "@/lib/i18n/context";
import { SiteStateProvider } from "@/components/providers/site-state";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SmartEnquiryDrawer } from "@/components/interactive/smart-enquiry-drawer";
import { WhatsappPreviewModal } from "@/components/interactive/whatsapp-preview-modal";
import { GlobalSearchModal } from "@/components/interactive/global-search-modal";
import { WishlistDrawer } from "@/components/interactive/wishlist-drawer";
import { ComparePackagesOverlay } from "@/components/interactive/compare-packages";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { siteUrl } from "@/lib/utils";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, destinations, packages, vehicles, eventCategories] = await Promise.all([
    content.getSettings(),
    content.listDestinations(),
    content.listPackages(),
    content.listVehicles(),
    content.listEventCategories(),
  ]);

  const wa = whatsappLink(s.whatsappE164, waMessages.general());
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["TravelAgency", "LocalBusiness"],
    name: s.name,
    slogan: s.tagline,
    telephone: s.phoneE164,
    email: s.email,
    url: siteUrl(),
    logo: `${siteUrl()}/brand/logo-full-800.png`,
    address: {
      "@type": "PostalAddress",
      addressLocality: s.city,
      addressRegion: s.region,
      addressCountry: "IN",
      ...(s.streetAddress ? { streetAddress: s.streetAddress } : {}),
    },
    geo: { "@type": "GeoCoordinates", latitude: s.geo.lat, longitude: s.geo.lng },
    areaServed: ["Kerala", "India"],
  };

  return (
    <I18nProvider>
      <SiteStateProvider catalog={{ settings: s, destinations, packages, vehicles, eventCategories }}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[95] focus:rounded-full focus:bg-emerald focus:px-4 focus:py-2 focus:text-ivory"
        >
          Skip to content
        </a>
        <SiteChrome><SiteHeader phoneE164={s.phoneE164} whatsappHref={wa} /></SiteChrome>
        <main id="main" className="pb-[58px] lg:pb-0">
          {children}
        </main>
        <SiteChrome><SiteFooter s={s} /></SiteChrome>

        {/* Global Interactive Concierge Drawers & Overlays */}
        <SmartEnquiryDrawer />
        <WhatsappPreviewModal />
        <GlobalSearchModal />
        <WishlistDrawer />
        <ComparePackagesOverlay />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </SiteStateProvider>
    </I18nProvider>
  );
}
