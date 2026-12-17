"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Download, Heart, Loader2, MessageCircle, Plus, Trash2 } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { useEnquiry } from "./use-enquiry";

interface Stop {
  id: number;
  place: string;
  nights: number;
  notes?: string;
}

const input =
  "h-12 w-full rounded-xl border border-navy/15 bg-white px-3.5 text-navy outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20";
const lab = "text-xs font-semibold uppercase tracking-wider text-navy/70";

export function ItineraryBuilder({
  places,
  vehicles,
  whatsappE164,
  initialStops = [],
}: {
  places: string[];
  vehicles: { slug: string; name: string }[];
  whatsappE164: string;
  initialStops?: string[];
}) {
  const { state, submit } = useEnquiry();
  const { toggleWishlist, isWishlisted, openWhatsappPreview } = useSiteState();

  const [stops, setStops] = useState<Stop[]>(() =>
    initialStops.length > 0
      ? initialStops.map((place, idx) => ({ id: idx + 1, place, nights: 1 }))
      : [
          { id: 1, place: "Munnar", nights: 2 },
          { id: 2, place: "Alleppey", nights: 1 },
        ],
  );
  const [next, setNext] = useState(() => (initialStops.length > 0 ? initialStops.length + 1 : 3));
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (initialStops.length > 0) {
      setStops(initialStops.map((place, idx) => ({ id: idx + 1, place, nights: 1 })));
      setNext(initialStops.length + 1);
    }
  }, [initialStops]);

  const err = state.status === "error" ? state.fields : {};

  const move = (i: number, d: number) =>
    setStops((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const c = [...s];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const upd = (id: number, patch: Partial<Stop>) => setStops((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const totalNights = stops.reduce((a, s) => a + s.nights, 0);
  const validStops = stops.filter((s) => s.place.trim().length > 1);
  const planSlug = `custom-${validStops.map((s) => s.place.toLowerCase().replace(/\s+/g, "-")).join("-") || "kerala"}`;
  const saved = isWishlisted("itinerary", planSlug);

  async function downloadPdf() {
    if (validStops.length === 0) return;
    setDownloading(true);
    try {
      const res = await fetch("/api/itinerary-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Custom Route: ${validStops.map((s) => s.place).join(" → ")}`,
          subtitle: `Starting & returning to Thrissur · ${totalNights} Night${totalNights === 1 ? "" : "s"}`,
          days: validStops.map((s, idx) => ({
            day: idx + 1,
            title: `${s.place} (${s.nights} night${s.nights === 1 ? "" : "s"})`,
            description: s.notes || `Explore ${s.place} at your own pace with private chauffeur transport.`,
          })),
          inclusions: ["Private vehicle with experienced driver", "Flexible stop schedule"],
          exclusions: ["Stays & entry tickets confirmed per your quotation"],
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "happiness-custom-itinerary.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    } finally {
      setDownloading(false);
    }
  }

  if (state.status === "done")
    return (
      <div role="status" className="rounded-xl2 bg-white p-8 text-center shadow-lift">
        <CheckCircle2 className="mx-auto h-10 w-10 text-teal" />
        <p className="mt-3 font-display text-4xl text-navy">Your itinerary is with our team</p>
        <p className="mt-2 font-mono text-xl font-bold tracking-wider text-emerald">{state.ref}</p>
        <p className="mt-3 text-sm text-navy-500">
          Not a confirmed booking. We&rsquo;ll call you to refine the plan and share an official quotation.
        </p>
        <a
          href={whatsappLink(whatsappE164, `Hello Happiness Projects, my custom itinerary reference is ${state.ref}.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary mt-5"
        >
          <MessageCircle className="h-4 w-4" />
          Message us on WhatsApp
        </a>
      </div>
    );

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    submit({
      kind: "ITINERARY",
      name: f.name,
      phone: f.phone,
      email: f.email,
      message: f.message,
      website: f.website,
      startDate: f.startDate,
      passengers: f.passengers || undefined,
      vehicleSlug: f.vehicleSlug || undefined,
      stops: validStops.map((s) => ({ place: s.place.trim(), nights: s.nights, notes: s.notes?.trim() || undefined })),
    });
  }
  const sending = state.status === "sending";

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
      <section aria-label="Route" className="rounded-xl2 bg-white p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-3xl text-navy">Your visual route</h2>
          <p className="text-sm font-medium text-teal">
            Starts &amp; ends in Thrissur · {totalNights} night{totalNights === 1 ? "" : "s"}
          </p>
        </div>

        {/* Connected stops summary */}
        {validStops.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-ivory p-3 text-xs font-semibold text-navy">
            <span className="rounded-full bg-white px-2.5 py-1">Thrissur</span>
            {validStops.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5">
                <span className="text-gold-700">→</span>
                <span className="rounded-full bg-emerald px-2.5 py-1 text-ivory">
                  {s.place} ({s.nights}N)
                </span>
              </span>
            ))}
            <span className="text-gold-700">→</span>
            <span className="rounded-full bg-white px-2.5 py-1">Return</span>
          </div>
        )}

        <datalist id="places">
          {places.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>

        <ol className="mt-6 space-y-3">
          <li className="flex items-center gap-3 text-sm font-semibold text-navy/70">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-bold text-navy">S</span>
            Thrissur (start)
          </li>
          {stops.map((s, i) => (
            <li key={s.id} className="space-y-2 rounded-xl border border-navy/10 bg-ivory-50/50 p-3">
              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald text-xs font-bold text-ivory">
                  {i + 1}
                </span>
                <input
                  aria-label={`Stop ${i + 1} place`}
                  list="places"
                  value={s.place}
                  onChange={(e) => upd(s.id, { place: e.target.value })}
                  placeholder="Add a place (e.g. Munnar, Alleppey)"
                  maxLength={80}
                  className={`${input} min-w-0 flex-1`}
                />
                <label className="flex items-center gap-1.5 text-xs font-semibold text-navy/70">
                  Nights
                  <input
                    aria-label={`Stop ${i + 1} nights`}
                    type="number"
                    min={0}
                    max={30}
                    value={s.nights}
                    onChange={(e) => upd(s.id, { nights: Math.max(0, Math.min(30, Number(e.target.value) || 0)) })}
                    className={`${input} w-16 px-2 text-center`}
                  />
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label={`Move stop ${i + 1} up`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-navy/10 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === stops.length - 1}
                    aria-label={`Move stop ${i + 1} down`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-navy/10 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStops((x) => x.filter((y) => y.id !== s.id))}
                    disabled={stops.length === 1}
                    aria-label={`Remove stop ${i + 1}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-coral-600 ring-1 ring-navy/10 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <input
                aria-label={`Stop ${i + 1} notes`}
                value={s.notes ?? ""}
                onChange={(e) => upd(s.id, { notes: e.target.value })}
                placeholder="Optional activity or stay note (e.g. Houseboat, tea gardens)"
                maxLength={140}
                className="h-9 w-full rounded-lg border border-navy/10 bg-white px-3 text-xs text-navy outline-none focus:border-teal"
              />
            </li>
          ))}
          <li className="flex items-center gap-3 text-sm font-semibold text-navy/70">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-bold text-navy">E</span>
            Thrissur (return)
          </li>
        </ol>
        {err.stops && <p className="mt-3 text-sm font-semibold text-coral-600">{err.stops}</p>}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={stops.length >= 20}
            onClick={() => {
              setStops((s) => [...s, { id: next, place: "", nights: 1 }]);
              setNext((n) => n + 1);
            }}
            className="btn-ghost min-h-[42px] px-4 text-xs"
          >
            <Plus className="h-4 w-4" />
            Add a stop
          </button>
          <button
            type="button"
            onClick={() =>
              toggleWishlist({
                kind: "itinerary",
                slug: planSlug,
                title: `Custom Route (${validStops.map((s) => s.place).join(" · ")})`,
                subtitle: `${totalNights} nights`,
                href: `/plan?stops=${encodeURIComponent(validStops.map((s) => s.place).join(","))}`,
              })
            }
            className={cn(
              "btn min-h-[42px] border px-4 text-xs",
              saved ? "border-coral bg-coral-100 text-coral-600" : "border-navy/15 bg-white text-navy",
            )}
          >
            <Heart className={cn("h-3.5 w-3.5", saved && "fill-coral")} />
            {saved ? "Saved" : "Save Plan"}
          </button>
          <button
            type="button"
            onClick={downloadPdf}
            disabled={downloading || validStops.length === 0}
            className="btn-ghost min-h-[42px] px-4 text-xs disabled:opacity-50"
          >
            {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Download PDF
          </button>
          <button
            type="button"
            onClick={() =>
              openWhatsappPreview(
                `Hello Happiness Projects,\n\nI built a custom itinerary on your website (${totalNights} nights):\n${validStops.map((s, idx) => `${idx + 1}. ${s.place} (${s.nights}N)`).join("\n")}\n\nPlease suggest a vehicle and share a quotation.`,
                "Custom Route",
              )
            }
            className="btn-ghost min-h-[42px] px-4 text-xs"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#1f9d55]" />
            WhatsApp
          </button>
        </div>
      </section>

      <section aria-label="Your details" className="rounded-xl2 bg-white p-5 shadow-lift sm:p-7">
        <h2 className="font-display text-3xl text-navy">Your details</h2>
        <p className="mt-1 text-xs text-navy-500">Send this route to our planners for verified drive times, stay pairings, and an official quotation.</p>
        <div className="mt-5 grid gap-4">
          <label className="block">
            <span className={lab}>Name *</span>
            <input name="name" required autoComplete="name" className={`${input} mt-1.5`} />
            {err.name && <span className="text-xs font-semibold text-coral-600">{err.name}</span>}
          </label>
          <label className="block">
            <span className={lab}>Mobile number *</span>
            <input name="phone" type="tel" required autoComplete="tel" className={`${input} mt-1.5`} />
            {err.phone && <span className="text-xs font-semibold text-coral-600">{err.phone}</span>}
          </label>
          <label className="block">
            <span className={lab}>Email (optional)</span>
            <input name="email" type="email" className={`${input} mt-1.5`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={lab}>Start date</span>
              <input name="startDate" type="date" className={`${input} mt-1.5`} />
            </label>
            <label className="block">
              <span className={lab}>Travellers</span>
              <input name="passengers" type="number" min={1} max={200} className={`${input} mt-1.5`} />
            </label>
          </div>
          <label className="block">
            <span className={lab}>Vehicle</span>
            <select name="vehicleSlug" className={`${input} mt-1.5`}>
              <option value="">Suggest one for me</option>
              {vehicles.map((v) => (
                <option key={v.slug} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={lab}>Sightseeing, stay &amp; special requests</span>
            <textarea name="message" rows={3} maxLength={1500} className={`${input} mt-1.5 h-auto py-3`} />
          </label>
          <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
        </div>
        {state.status === "error" && (
          <p role="alert" className="mt-4 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-600">
            {state.message}
          </p>
        )}
        <button type="submit" disabled={sending} className="btn-coral mt-5 w-full disabled:opacity-60">
          {sending && <Loader2 className="h-4 w-4 animate-spin" />}
          {sending ? "Sending…" : "Send my itinerary"}
        </button>
        <p className="mt-3 text-center text-xs text-navy/60">
          An itinerary is a request, not a confirmed booking. No payment is taken online.
        </p>
      </section>
    </form>
  );
}
