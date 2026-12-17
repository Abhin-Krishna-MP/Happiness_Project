"use client";

import { useState } from "react";
import { Check, Heart, Info, MessageCircle, PartyPopper, Send, Sparkles } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import {
  EVENT_COLOR_PALETTES,
  EVENT_DECOR_THEMES,
  EVENT_LIGHTING_STYLES,
  EVENT_VENUE_STYLES,
} from "@/lib/content/editorial";
import type { EventCategory } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const TRANSPORT_OPTIONS = [
  { id: "bridal-car", label: "Bridal Car" },
  { id: "guest-shuttle", label: "Airport Shuttles" },
  { id: "traveller", label: "17-Seater Traveller" },
  { id: "urbania", label: "Force Urbania" },
  { id: "bus", label: "49-Seater Guest Bus" },
] as const;

export function EventConfigurator({ categories }: { categories: EventCategory[] }) {
  const { isWishlisted, toggleWishlist, openEnquiry, openWhatsappPreview } = useSiteState();

  const [eventType, setEventType] = useState(categories[0]?.name ?? "Weddings");
  const [venueId, setVenueId] = useState(EVENT_VENUE_STYLES[0].id);
  const [decorTheme, setDecorTheme] = useState<string>(EVENT_DECOR_THEMES[0]);
  const [paletteId, setPaletteId] = useState<string>(EVENT_COLOR_PALETTES[0].id);
  const [lighting, setLighting] = useState<string>(EVENT_LIGHTING_STYLES[0]);
  const [guests, setGuests] = useState("180");
  const [eventDate, setEventDate] = useState("");
  const [florals, setFlorals] = useState("Fresh Jasmine & Tropical Greens");
  const [catering, setCatering] = useState("Traditional Kerala Sadya");
  const [photography, setPhotography] = useState("Candid + Cinematic Video");
  const [transport, setTransport] = useState<string[]>(["bridal-car", "traveller"]);
  const [budget, setBudget] = useState("₹3–6 lakh");
  const [activeTab, setActiveTab] = useState<"venue" | "style" | "services">("venue");

  const venue = EVENT_VENUE_STYLES.find((v) => v.id === venueId) ?? EVENT_VENUE_STYLES[0];
  const palette = EVENT_COLOR_PALETTES.find((p) => p.id === paletteId) ?? EVENT_COLOR_PALETTES[0];
  const conceptSlug = `event-${eventType.toLowerCase().replace(/\s+/g, "-")}-${venue.id}`;
  const saved = isWishlisted("event", conceptSlug);

  const toggleTransport = (id: string) =>
    setTransport((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const summaryText = `Event Concept:\n• Occasion: ${eventType}\n• Venue style: ${venue.label}\n• Décor theme: ${decorTheme}\n• Colour palette: ${palette.name}\n• Lighting: ${lighting}\n• Florals: ${florals}\n• Catering: ${catering}\n• Photography: ${photography}\n• Guest count: ${guests || "TBD"}\n• Event date: ${eventDate || "Flexible"}\n• Approx. budget: ${budget}\n• Guest transport: ${transport.join(", ") || "None"}`;

  function handleSaveConcept() {
    toggleWishlist({
      kind: "event",
      slug: conceptSlug,
      title: `${eventType} · ${venue.label}`,
      subtitle: `${decorTheme} · ${palette.name} · ${guests} guests`,
      href: "/events#configurator",
      imageSrc: venue.image.src,
    });
  }

  function handleRequestQuote() {
    openEnquiry({
      kind: "EVENT",
      eventCategory: eventType,
      startDate: eventDate || undefined,
      guests: Number(guests) || undefined,
      budgetRange: budget,
      eventLocation: venue.label,
      prefillMessage: summaryText,
    });
  }

  return (
    <section
      id="configurator"
      className="scroll-mt-24 rounded-xl3 border border-gold/30 bg-gradient-to-br from-ivory-50 via-ivory to-cream p-5 text-navy shadow-lift sm:p-10"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-navy/10 pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="eyebrow flex items-center gap-2 text-gold-700">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Event Studio
          </p>
          <h2 className="mt-2 font-display text-display-md font-medium text-navy">
            Design Your Perfect <em className="text-teal">Celebration</em>
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-navy-500">
            Mix venue settings, décor themes, colour palettes, lighting, catering, and guest transport to build a clear celebration brief for our planners.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveConcept}
          className={cn(
            "btn min-h-[42px] shrink-0 border px-4 text-xs",
            saved ? "border-coral bg-coral-100 text-coral-600" : "border-navy/15 bg-white text-navy",
          )}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-coral")} />
          {saved ? "Concept Saved" : "Save Concept"}
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.08fr_1fr]">
        {/* Large Visual Conceptual Preview + Live Summary */}
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-xl3 border-4 shadow-lift transition-colors duration-500" style={{ borderColor: palette.swatches[1] }}>
            <SmartImage image={venue.image} sizes="(min-width:1024px) 52vw, 100vw" className="aspect-[16/10]" />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-30 mix-blend-soft-light transition-colors duration-500"
              style={{ background: `radial-gradient(circle at 75% 25%, ${palette.swatches[0]}, transparent 65%)` }}
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-evergreen/90 via-evergreen/15 to-transparent" />

            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-ivory/95 px-3 py-1 text-[11px] font-bold text-navy shadow-soft">
                {eventType}
              </span>
              <span className="rounded-full bg-evergreen/80 px-3 py-1 text-[11px] font-semibold text-gold-300 backdrop-blur">
                Conceptual Preview
              </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 text-white">
              <p className="font-display text-3xl font-medium sm:text-4xl">{venue.label}</p>
              <p className="mt-1 text-xs text-ivory/85">
                {decorTheme} · {lighting} · {palette.name}
              </p>
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-2xl border border-gold/40 bg-white/80 p-3.5 text-xs leading-relaxed text-navy-500">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
            <span>
              <strong>Conceptual preview notice:</strong> Visual previews illustrate venue mood and colour direction using curated photography. Exact floral layouts, stage architecture, lighting rigs, and menu details are tailored to your chosen venue and confirmed in your official proposal.
            </span>
          </p>

          {/* Live Requirements Brief */}
          <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5">
            <p className="eyebrow text-teal">Live Concept Summary</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-navy/55">Occasion</dt>
                <dd className="font-semibold text-navy">{eventType}</dd>
              </div>
              <div>
                <dt className="text-navy/55">Venue Style</dt>
                <dd className="font-semibold text-navy">{venue.label}</dd>
              </div>
              <div>
                <dt className="text-navy/55">Palette</dt>
                <dd className="font-semibold text-navy">{palette.name}</dd>
              </div>
              <div>
                <dt className="text-navy/55">Guests &amp; Date</dt>
                <dd className="font-semibold text-navy">
                  {guests || "Flexible"} guests · {eventDate || "Date TBD"}
                </dd>
              </div>
              <div>
                <dt className="text-navy/55">Catering</dt>
                <dd className="font-semibold text-navy">{catering}</dd>
              </div>
              <div>
                <dt className="text-navy/55">Budget Guide</dt>
                <dd className="font-semibold text-navy">{budget}</dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button type="button" onClick={handleRequestQuote} className="btn-coral min-h-[44px] flex-1 px-5 text-xs">
                <Send className="h-3.5 w-3.5" />
                Request Personalized Quotation
              </button>
              <button
                type="button"
                onClick={() =>
                  openWhatsappPreview(
                    `Hello Happiness Projects,\n\nI designed an event concept on your website:\n${summaryText}\n\nPlease share availability and a tailored quotation.`,
                    `${eventType} Concept`,
                  )
                }
                className="btn-primary min-h-[44px] px-4 text-xs"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp Concept
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-navy/5 sm:p-6">
          <div role="tablist" aria-label="Event customization steps" className="grid grid-cols-3 gap-1.5 rounded-2xl bg-ivory p-1.5">
            {(
              [
                { key: "venue", label: "1. Venue & Date" },
                { key: "style", label: "2. Theme & Light" },
                { key: "services", label: "3. Food & Fleet" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={activeTab === t.key}
                onClick={() => setActiveTab(t.key)}
                className={cn(
                  "min-h-[40px] rounded-xl px-2 text-xs font-bold transition",
                  activeTab === t.key ? "bg-emerald text-ivory shadow-soft" : "text-navy/70 hover:bg-white",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-5">
            {activeTab === "venue" && (
              <>
                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                  Event Type
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-sm text-navy outline-none focus:border-teal"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    <option value="Destination Weddings">Destination Weddings</option>
                  </select>
                </label>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-navy/70">Venue Setting</p>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {EVENT_VENUE_STYLES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVenueId(opt.id)}
                        className={cn(
                          "group overflow-hidden rounded-xl border text-left transition",
                          venueId === opt.id ? "border-coral bg-coral-100/50 ring-1 ring-coral" : "border-navy/10 bg-ivory-50 hover:border-teal/40",
                        )}
                      >
                        <SmartImage image={opt.image} sizes="180px" className="aspect-[16/9]" />
                        <div className="p-2.5">
                          <p className="text-xs font-bold text-navy">{opt.label}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Guest Count
                    <input
                      type="number"
                      min={10}
                      max={5000}
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-sm text-navy outline-none focus:border-teal"
                    />
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Preferred Date
                    <input
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-sm text-navy outline-none focus:border-teal"
                    />
                  </label>
                </div>
              </>
            )}

            {activeTab === "style" && (
              <>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-navy/70">Decoration Theme</p>
                  <div className="mt-2 grid gap-2">
                    {EVENT_DECOR_THEMES.map((theme) => (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => setDecorTheme(theme)}
                        className={cn(
                          "flex min-h-[42px] items-center justify-between rounded-xl border px-3.5 text-xs font-semibold transition",
                          decorTheme === theme ? "border-coral bg-coral-100/60 text-coral-600" : "border-navy/10 bg-ivory-50 text-navy",
                        )}
                      >
                        <span>{theme}</span>
                        {decorTheme === theme && <Check className="h-4 w-4" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-navy/70">Colour Palette</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {EVENT_COLOR_PALETTES.map((pal) => (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => setPaletteId(pal.id)}
                        className={cn(
                          "rounded-xl border p-2.5 text-left transition",
                          paletteId === pal.id ? "border-coral bg-coral-100/50" : "border-navy/10 bg-ivory-50",
                        )}
                      >
                        <div className="flex gap-1.5">
                          {pal.swatches.map((hex) => (
                            <span key={hex} className="h-4 w-4 rounded-full border border-navy/15" style={{ backgroundColor: hex }} />
                          ))}
                        </div>
                        <p className="mt-1.5 text-[11px] font-bold text-navy">{pal.name}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Lighting Style
                    <select
                      value={lighting}
                      onChange={(e) => setLighting(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
                    >
                      {EVENT_LIGHTING_STYLES.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Floral Arrangements
                    <select
                      value={florals}
                      onChange={(e) => setFlorals(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
                    >
                      <option>Fresh Jasmine &amp; Tropical Greens</option>
                      <option>Pastel Roses &amp; Hydrangeas</option>
                      <option>Marigold &amp; Heritage Lamps</option>
                      <option>Minimalist Foliage &amp; Linen</option>
                    </select>
                  </label>
                </div>
              </>
            )}

            {activeTab === "services" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Catering Preference
                    <select
                      value={catering}
                      onChange={(e) => setCatering(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
                    >
                      <option>Traditional Kerala Sadya</option>
                      <option>Mixed Wedding Feast</option>
                      <option>Live Counters &amp; Banquet</option>
                      <option>Venue Catering / Not Needed</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Photography Coverage
                    <select
                      value={photography}
                      onChange={(e) => setPhotography(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
                    >
                      <option>Candid + Cinematic Video</option>
                      <option>Traditional + Documentary</option>
                      <option>Stage &amp; Family Portraits</option>
                      <option>Arranged Separately</option>
                    </select>
                  </label>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-navy/70">
                    Coordinated Guest Transport
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {TRANSPORT_OPTIONS.map((opt) => {
                      const active = transport.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleTransport(opt.id)}
                          className={cn(
                            "min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition",
                            active ? "border-emerald bg-emerald text-ivory" : "border-navy/15 bg-ivory-50 text-navy",
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                  Approximate Budget Range
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-ivory-50 px-3 text-sm font-semibold text-navy outline-none focus:border-teal"
                  >
                    <option>Under ₹1 lakh</option>
                    <option>₹1–3 lakh</option>
                    <option>₹3–6 lakh</option>
                    <option>₹6 lakh+</option>
                    <option>Prefer to discuss</option>
                  </select>
                </label>
              </>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-navy/10 pt-4 text-xs">
            <span className="flex items-center gap-1.5 text-navy-500">
              <PartyPopper className="h-4 w-4 text-gold-700" />
              Tailored in Thrissur &amp; across Kerala
            </span>
            {activeTab !== "services" && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === "venue" ? "style" : "services")}
                className="font-bold text-coral-600 hover:underline"
              >
                Next step →
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
