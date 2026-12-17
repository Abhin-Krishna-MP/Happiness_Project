import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { content } from "@/lib/content";
import { PageHero } from "@/components/ui/page-hero";
import { Location } from "@/components/home/sections";
import { whatsappLink, waMessages } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Contact — Thrissur, Kerala", description: "Call, WhatsApp or email Happiness Projects in Thrissur for tours, vehicle rentals and event planning.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const s = await content.getSettings();
  const items = [
    { i: Phone, t: "Call", v: s.phoneDisplay, h: `tel:${s.phoneE164}` },
    { i: MessageCircle, t: "WhatsApp", v: "Message us", h: whatsappLink(s.whatsappE164, waMessages.general()) },
    { i: Mail, t: "Email", v: s.email, h: `mailto:${s.email}` },
    { i: MapPin, t: "Based in", v: `${s.city}, ${s.region}`, h: "" },
  ];
  return (
    <>
      <PageHero eyebrow="Contact" title={<>Let&rsquo;s plan <em>something good.</em></>} intro="Tell us your dates and ideas. A member of our team will reply." crumbs={[{ label: "Contact", href: "/contact" }]} />
      <div className="container grid gap-5 py-16 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((x) => {
          const inner = <><x.i className="h-6 w-6 text-gold-700" /><p className="mt-4 text-xs font-semibold uppercase tracking-wider text-navy/60">{x.t}</p><p className="mt-1 break-words font-semibold text-navy">{x.v}</p></>;
          return x.h ? <a key={x.t} href={x.h} className="rounded-xl2 bg-white p-6 shadow-soft transition-shadow hover:shadow-lift" {...(x.h.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{inner}</a> : <div key={x.t} className="rounded-xl2 bg-white p-6 shadow-soft">{inner}</div>;
        })}
      </div>
      <Location s={s} />
    </>
  );
}
