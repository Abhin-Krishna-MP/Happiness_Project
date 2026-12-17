import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bus, Compass, HeartHandshake, MapPinned, MessageCircle, PartyPopper, Phone, ShieldCheck, Sparkles, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { PackageCard } from "@/components/cards/package-card";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { SmartImage } from "@/components/ui/smart-image";
import type { BusinessSettings, CateringMenu, Destination, EventCategory, Faq, MediaAsset, Testimonial, TourPackage } from "@/lib/content/types";
import { media } from "@/lib/content/media";
import { whatsappLink, waMessages } from "@/lib/whatsapp";

/* Brand introduction */
export function Intro() {
  return (
    <section id="intro" className="container scroll-mt-24 py-20 sm:py-28">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <SectionHeading eyebrow="Happiness Projects" title={<>Journeys and celebrations, <em className="text-teal">planned with care.</em></>} />
        <Reveal delay={0.1} className="space-y-6 text-lg leading-relaxed text-navy-500">
          <p>From our home in Thrissur, we plan Kerala journeys, arrange reliable transport for groups of every size and bring family celebrations to life — weddings, baptisms, birthdays and more.</p>
          <p>One team handles the details, from the route and the vehicle to the stage, the flowers and the sadya, so you can simply be present for the moments that matter.</p>
          <div className="flex flex-wrap gap-x-8 gap-y-3 pt-2 text-sm font-semibold text-navy">
            <span className="flex items-center gap-2"><Compass className="h-4 w-4 text-gold-700" />Kerala &amp; all-India tours</span>
            <span className="flex items-center gap-2"><Bus className="h-4 w-4 text-gold-700" />Travellers, buses &amp; cars</span>
            <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-gold-700" />Complete event management</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* Services */
const services: { title: string; text: string; href: string; cta: string; image: MediaAsset; icon: LucideIcon }[] = [
  { title: "Tours & Travel", text: "Curated Kerala itineraries and journeys across India — honeymoons, family holidays and group tours.", href: "/packages", cta: "Explore journeys", image: media.munnar, icon: Compass },
  { title: "Fleet & Transport", text: "12, 17 and 26-seater Travellers, a 49-seater bus, Urbania, Innova and cars — with experienced drivers.", href: "/fleet", cta: "View the fleet", image: media.heroTransfers, icon: Bus },
  { title: "Event Management", text: "Weddings, engagements, baptisms and birthdays — stage, décor, catering and guest transport, all in one plan.", href: "/events", cta: "Plan a celebration", image: media.eventBackwater, icon: PartyPopper },
];

export function Services() {
  return (
    <section className="bg-cream/65 py-20 sm:py-28">
      <div className="container">
        <SectionHeading eyebrow="What we do" title="Three services. One trusted team." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {services.map((s, n) => (
            <Reveal key={s.title} delay={n * 0.1}>
              <Link href={s.href} className="group relative block aspect-[3/4] overflow-hidden rounded-xl2 text-white md:aspect-[4/5.2]">
                <SmartImage image={s.image} sizes="(min-width:768px) 33vw, 100vw" className="absolute inset-0" imgClassName="group-hover:scale-[1.06]" />
                <span className="absolute inset-0 bg-gradient-to-t from-evergreen/90 via-evergreen/30 to-transparent transition-opacity duration-500 group-hover:from-emerald/95" />
                <span className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                  <s.icon className="h-6 w-6 text-gold-300" />
                  <span className="mt-4 block font-display text-4xl font-medium">{s.title}</span>
                  <span className="mt-3 block text-sm leading-relaxed text-white/80">{s.text}</span>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">{s.cta}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Featured packages */
export function FeaturedPackages({ packages }: { packages: TourPackage[] }) {
  return (
    <section className="container py-20 sm:py-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading eyebrow="Featured journeys" title={<>Ready-made escapes, <em className="text-teal">shaped around you.</em></>} intro="Every package can be adjusted — dates, stops, pace and vehicle. Save favourites or compare up to three side by side." />
        <Link href="/packages" className="btn-ghost shrink-0">All packages <ArrowRight className="h-4 w-4" /></Link>
      </div>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {packages.slice(0, 6).map((p, n) => (
          <Reveal key={p.slug} delay={(n % 3) * 0.08}><PackageCard p={p} className="h-full" /></Reveal>
        ))}
      </div>
      <p className="mt-6 text-xs text-navy-500">Sample prices are illustrative for presentation and are not quotations. Final pricing is confirmed by our team.</p>
    </section>
  );
}

/* Kerala destinations (editorial grid) */
export function KeralaDestinations({ items }: { items: Destination[] }) {
  const layout = ["md:col-span-7 md:row-span-2", "md:col-span-5", "md:col-span-5", "md:col-span-4", "md:col-span-4", "md:col-span-4"];
  return (
    <section className="bg-ivory-50 py-20 sm:py-28">
      <div className="container">
        <SectionHeading eyebrow="Kerala, our home" title={<>From misty hills to <em className="text-teal">still backwaters.</em></>} intro="We know these roads well — the best hours for a viewpoint, the quieter stretch of the canal, the right stop for lunch." />
        <div className="mt-12 grid auto-rows-[260px] gap-4 md:grid-cols-12 md:auto-rows-[240px]">
          {items.slice(0, 6).map((d, n) => (
            <Reveal key={d.slug} delay={(n % 3) * 0.08} className={layout[n]}>
              <Link href={`/destinations/${d.slug}`} className="group relative block h-full overflow-hidden rounded-xl2 text-white">
                <SmartImage image={d.image} sizes={n === 0 ? "(min-width:768px) 58vw, 100vw" : "(min-width:768px) 40vw, 100vw"} className="absolute inset-0" imgClassName="group-hover:scale-[1.06]" />
                <span className="absolute inset-0 bg-gradient-to-t from-evergreen/85 via-transparent to-transparent" />
                <span className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-5 sm:p-6">
                  <span>
                    <span className={n === 0 ? "block font-display text-5xl" : "block font-display text-3xl"}>{d.name}</span>
                    <span className="mt-1 block max-w-xs text-sm text-white/85">{d.summary}</span>
                  </span>
                  <ArrowUpRight className="h-6 w-6 shrink-0 opacity-0 transition-all duration-500 group-hover:opacity-100" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Across India */
export function AcrossIndia({ items }: { items: Destination[] }) {
  return (
    <section className="relative overflow-hidden bg-emerald py-20 text-ivory sm:py-28 grain">
      <div className="container relative grid gap-14 lg:grid-cols-[1fr_1.6fr] lg:items-center">
        <div>
          <SectionHeading tone="light" eyebrow="Beyond Kerala" title={<>Kerala is home. <em className="text-gold-300">India is the map.</em></>} intro="Goa's beaches, Rajasthan's palaces, Hampi's stone temples and more — arranged with the same care, from planning to the drive home." />
          <Reveal delay={0.2}>
            <Link href="/packages?category=india" className="btn mt-8 bg-ivory text-emerald hover:bg-white">
              Explore India tours <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {items.slice(0, 3).map((d, n) => (
            <Reveal key={d.slug} delay={n * 0.1} className={n === 1 ? "translate-y-6" : ""}>
              <Link href={`/destinations/${d.slug}`} className="group relative block aspect-[3/4.4] overflow-hidden rounded-xl2">
                <SmartImage image={d.image} sizes="(min-width:1024px) 20vw, 33vw" className="absolute inset-0" imgClassName="group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-evergreen/85 to-transparent" />
                <span className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5">
                  <span className="block font-display text-xl sm:text-3xl">{d.name}</span>
                  <span className="hidden text-xs text-white/75 sm:block">{d.state}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Custom trip planner */
export function CustomPlanner({ s }: { s: BusinessSettings }) {
  const days = [
    { d: "Day 1", r: "Thrissur → Munnar", n: "Tea hills & waterfalls" },
    { d: "Day 2", r: "Munnar → Thekkady", n: "Spice country" },
    { d: "Day 3", r: "Thekkady → Alleppey", n: "Houseboat evening" },
    { d: "Day 4", r: "Alleppey → Thrissur", n: "Home by evening" },
  ];
  const msg = `Hello Happiness Projects, I'd like a custom trip.\nStarting from:\nDay 1:\nDay 2:\nDay 3:\nTravellers:\nDates:\nVehicle preference:`;
  return (
    <section className="container py-20 sm:py-28">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow="Custom trip planner" title={<>Draw your own route. <em className="text-teal">We&rsquo;ll make it work.</em></>} intro="Tell us where you'd like to go, day by day. We'll suggest the right vehicle, sensible drive times and stays — then send an official quotation." />
          <Reveal delay={0.15} className="mt-8 flex flex-wrap gap-3">
            <Link href="/plan" className="btn-primary">Build my itinerary <ArrowRight className="h-4 w-4" /></Link>
            <a href={whatsappLink(s.whatsappE164, msg)} target="_blank" rel="noopener noreferrer" className="btn-ghost"><MessageCircle className="h-4 w-4" />Or share on WhatsApp</a>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <ol className="relative rounded-xl2 bg-white p-6 shadow-soft sm:p-8">
            <span className="absolute -top-3 right-6 rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy">Example route</span>
            {days.map((x, n) => (
              <li key={x.d} className="relative flex gap-5 pb-7 last:pb-0">
                {n < days.length - 1 && <span className="absolute left-[15px] top-9 h-[calc(100%-2.25rem)] w-px border-l border-dashed border-gold" />}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald text-xs font-bold text-ivory">{n + 1}</span>
                <div>
                  <p className="eyebrow text-gold-700">{x.d}</p>
                  <p className="mt-1 text-lg font-semibold text-navy">{x.r}</p>
                  <p className="text-sm text-navy-500">{x.n}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}

/* Event management showcase — warmer cream & champagne editorial section */
export function EventsShowcase({ categories }: { categories: EventCategory[] }) {
  const [lead, ...rest] = categories;
  return (
    <section className="relative overflow-hidden bg-cream py-20 text-navy sm:py-28">
      <div aria-hidden className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-gold/25 blur-3xl" />
      <div className="container relative">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Complete event management"
            title={<>Every celebration deserves to be <em className="text-teal">extraordinary.</em></>}
            intro="From backwater weddings and floral stages to traditional Kerala Sadya and coordinated guest transport — styled with warmth and precision."
          />
          <Link href="/events#configurator" className="btn-coral shrink-0">
            Design Your Celebration <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <Link href={`/events#${lead.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-xl3 text-white shadow-lift sm:aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[540px]">
              <SmartImage image={media.eventBackwater} sizes="(min-width:1024px) 50vw, 100vw" className="absolute inset-0" imgClassName="group-hover:scale-[1.04]" />
              <span className="absolute inset-0 bg-gradient-to-t from-evergreen/90 via-evergreen/20 to-transparent" />
              <span className="absolute bottom-0 p-6 sm:p-8">
                <span className="eyebrow text-gold-300">Signature Celebration</span>
                <span className="mt-3 block font-display text-5xl">{lead.name}</span>
                <span className="mt-3 block max-w-md text-ivory/85">{lead.summary}</span>
              </span>
            </Link>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {rest.slice(0, 4).map((c, n) => (
              <Reveal key={c.slug} delay={n * 0.08}>
                <Link href={`/events#${c.slug}`} className="group relative block aspect-[4/3.4] overflow-hidden rounded-xl2 text-white shadow-soft">
                  <SmartImage image={c.image} sizes="(min-width:1024px) 25vw, 50vw" className="absolute inset-0" imgClassName="group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-evergreen/90 via-evergreen/20 to-transparent" />
                  <span className="absolute bottom-4 left-4 right-4">
                    <span className="block font-display text-2xl">{c.name}</span>
                    <span className="mt-1 block text-xs text-ivory/80">{c.services.join(" · ")}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* Catering */
export function Catering({ menus }: { menus: CateringMenu[] }) {
  return (
    <section className="container py-20 sm:py-28">
      <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
        <Reveal className="relative">
          <SmartImage image={media.sadya} showLabel className="aspect-[5/4] rounded-xl3 shadow-lift" sizes="(min-width:1024px) 50vw, 100vw" />
          <div className="relative z-10 mx-4 -mt-8 rounded-xl2 bg-white p-5 shadow-lift sm:absolute sm:-bottom-6 sm:right-8 sm:mx-0 sm:mt-0 sm:w-[320px]">
            <UtensilsCrossed className="h-5 w-5 text-coral" />
            <p className="mt-2 font-display text-2xl text-navy">Sadya on a banana leaf</p>
            <p className="mt-1 text-sm text-navy-500">Traditional Kerala feasts and custom menus, vegetarian and non-vegetarian.</p>
          </div>
        </Reveal>
        <div>
          <SectionHeading eyebrow="Catering experiences" title={<>The table is where <em className="text-teal">memories are made.</em></>} />
          <div className="mt-8 space-y-4">
            {menus.map((m) => (
              <Reveal key={m.slug} className="rounded-xl2 border border-navy/10 bg-white p-5 shadow-soft">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-lg font-bold text-navy">{m.name}</p>
                  {m.sample && <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-navy/70">Sample menu</span>}
                </div>
                <p className="mt-1 text-sm text-navy-500">{m.description}</p>
                <p className="mt-3 text-sm font-medium text-navy">{m.sampleDishes.join(" · ")}</p>
              </Reveal>
            ))}
          </div>
          <Link href="/events#catering" className="btn-ghost mt-8">Explore catering <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}

/* Why choose us — Editorial Layout */
const pillars = [
  { icon: HeartHandshake, t: "One team, end to end", d: "Travel, transport and celebrations coordinated by the same people — fewer handoffs, fewer surprises." },
  { icon: ShieldCheck, t: "Honest, written quotations", d: "Estimates are clearly marked as estimates. Your final price is confirmed in a written quotation before you commit." },
  { icon: Bus, t: "A fleet for every group", d: "From a sedan for two to a 49-seater for the whole family — matched to your passengers and route." },
  { icon: MapPinned, t: "Rooted in Thrissur", d: "Local knowledge of Kerala's roads, venues and seasons, with reach across India." },
];
export function WhyUs() {
  return (
    <section className="bg-cream/65 py-20 sm:py-28">
      <div className="container grid gap-12 lg:grid-cols-[0.9fr_1.3fr] lg:items-start">
        <SectionHeading
          eyebrow="Our Promise"
          title={<>Calm, careful planning — <em className="text-teal">so you enjoy the moment.</em></>}
          intro="Built on honest hospitality, dependable drivers, and clear communication before you confirm."
        />
        <div className="divide-y divide-navy/10 border-y border-navy/10">
          {pillars.map((p, n) => (
            <Reveal key={p.t} delay={n * 0.06} className="flex gap-5 py-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald text-gold">
                <p.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-semibold text-navy">{p.t}</h3>
                <p className="mt-1 text-sm leading-relaxed text-navy-500">{p.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Testimonials (demo content clearly labelled) */
export function Testimonials({ items }: { items: Testimonial[] }) {
  return (
    <section className="container py-20 sm:py-28">
      <SectionHeading eyebrow="Guest notes" title="Stories from our travellers and hosts" />
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {items.map((t, n) => (
          <Reveal key={n} delay={n * 0.08} className="relative flex flex-col rounded-xl2 border border-navy/10 bg-white p-7 shadow-soft">
            {t.demo && <span className="absolute right-5 top-5 rounded-full bg-coral-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-coral-600">Demo content</span>}
            <span className="font-display text-6xl leading-none text-gold">&ldquo;</span>
            <p className="mt-2 flex-1 font-display text-xl italic leading-snug text-navy">{t.quote}</p>
            <p className="mt-6 text-sm font-bold text-navy">{t.name}</p>
            <p className="text-xs text-navy-500">{t.context}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* Gallery marquee */
export function GalleryStrip({ images }: { images: MediaAsset[] }) {
  const loop = [...images, ...images];
  return (
    <section id="gallery" aria-label="Gallery" className="scroll-mt-24 overflow-hidden pb-20 sm:pb-28">
      <div className="flex w-max gap-4 motion-safe:[animation:marquee_60s_linear_infinite] hover:[animation-play-state:paused]">
        {loop.map((img, n) => (
          <SmartImage key={n} image={img} sizes="320px" className={n % 2 ? "h-64 w-56 rounded-xl2 sm:h-80 sm:w-72" : "mt-10 h-56 w-72 rounded-xl2 sm:h-72 sm:w-96"} />
        ))}
      </div>
    </section>
  );
}

/* Location */
export function Location({ s }: { s: BusinessSettings }) {
  const q = encodeURIComponent(s.streetAddress ?? `${s.city}, ${s.region}, ${s.country}`);
  return (
    <section className="container pb-20 sm:pb-28">
      <div className="grid overflow-hidden rounded-xl2 bg-white shadow-soft lg:grid-cols-[1fr_1.5fr]">
        <div className="p-8 sm:p-12">
          <SectionHeading eyebrow="Visit or call" title={<>Based in <em className="text-teal">{s.city}</em>, serving all of India.</>} />
          <ul className="mt-8 space-y-4 text-navy">
            <li className="flex gap-3"><MapPinned className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />{s.streetAddress ?? `${s.city}, ${s.region}, ${s.country}`}</li>
            <li><a href={`tel:${s.phoneE164}`} className="flex gap-3 hover:text-teal"><Phone className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />{s.phoneDisplay}</a></li>
          </ul>
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer" className="btn-primary mt-8">Get directions <ArrowUpRight className="h-4 w-4" /></a>
        </div>
        <iframe
          title={`Map of ${s.city}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://www.google.com/maps?q=${q}&z=13&output=embed`}
          className="h-80 w-full border-0 grayscale-[20%] lg:h-full lg:min-h-[420px]"
        />
      </div>
    </section>
  );
}

/* FAQ */
export function FaqSection({ items }: { items: Faq[] }) {
  return (
    <section className="bg-ivory-50 py-20 sm:py-28">
      <div className="container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading eyebrow="Good to know" title="Frequently asked questions" />
        <div className="divide-y divide-navy/10 border-y border-navy/10">
          {items.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold text-navy">
                {f.q}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-navy/15 text-xl transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-navy-500">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* WhatsApp CTA */
export function WhatsAppCta({ s }: { s: BusinessSettings }) {
  return (
    <section className="container pb-20 pt-20 sm:pb-28">
      <Reveal className="relative overflow-hidden rounded-[2rem] bg-emerald px-6 py-16 text-center text-ivory sm:px-12 sm:py-20 grain">
        <div aria-hidden className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
        <p className="eyebrow text-gold-300">Let&rsquo;s talk</p>
        <h2 className="mx-auto mt-4 max-w-3xl font-display text-display-lg">Where shall we take you — <em>or what shall we celebrate?</em></h2>
        <p className="mx-auto mt-5 max-w-xl text-ivory/85">Message us with your dates and ideas. A real person from our team will reply.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a href={whatsappLink(s.whatsappE164, waMessages.general())} target="_blank" rel="noopener noreferrer" className="btn bg-ivory text-emerald hover:bg-white"><MessageCircle className="h-4 w-4" />Chat on WhatsApp</a>
          <a href={`tel:${s.phoneE164}`} className="btn-ghost-light"><Phone className="h-4 w-4" />Call {s.phoneDisplay}</a>
        </div>
      </Reveal>
    </section>
  );
}
