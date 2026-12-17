import { content } from "@/lib/content";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { AssistantWidget } from "@/components/layout/assistant-widget";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import { siteUrl } from "@/lib/utils";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await content.getSettings();
  const wa = whatsappLink(s.whatsappE164, waMessages.general());
  const jsonLd = {
    "@context": "https://schema.org", "@type": ["TravelAgency", "LocalBusiness"],
    name: s.name, slogan: s.tagline, telephone: s.phoneE164, email: s.email, url: siteUrl(), logo: `${siteUrl()}/brand/logo-full-800.png`,
    address: { "@type": "PostalAddress", addressLocality: s.city, addressRegion: s.region, addressCountry: "IN", ...(s.streetAddress ? { streetAddress: s.streetAddress } : {}) },
    geo: { "@type": "GeoCoordinates", latitude: s.geo.lat, longitude: s.geo.lng }, areaServed: ["Kerala", "India"],
  };
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-navy focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <SiteHeader phoneE164={s.phoneE164} whatsappHref={wa} />
      <main id="main">{children}</main>
      <SiteFooter s={s} />
      <WhatsAppFab href={wa} />
      <AssistantWidget />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
