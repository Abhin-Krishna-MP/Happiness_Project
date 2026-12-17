"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calculator, Loader2, MessageCircle, Phone, Send } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { inr } from "@/lib/utils";

type Opt = { slug: string; name: string };
type VehicleOpt = Opt & { seats: number };
type Result =
  | { ok: true; distanceKm: number; chargeableKm: number; total: number; demoRates: boolean; disclaimer: string; lines: { label: string; amount: number; note?: string }[] }
  | { ok: false; error: string };

/** Instant trip cost estimator. All maths runs on the server (/api/estimate). */
export function Estimator({
  destinations,
  vehicles,
  whatsappE164: _whatsappE164,
  phoneE164,
}: {
  destinations: Opt[];
  vehicles: VehicleOpt[];
  whatsappE164: string;
  phoneE164: string;
}) {
  const { openEnquiry, openWhatsappPreview } = useSiteState();
  const [form, setForm] = useState({ destination: "munnar", vehicle: "traveller-12-seater", days: 3, passengers: 12, roundTrip: true, date: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setResult(null);
  };

  const fits = vehicles.filter((v) => v.seats >= form.passengers);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { date: _date, ...body } = form;
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setResult((await res.json()) as Result);
    } catch {
      setResult({ ok: false, error: "We couldn't calculate right now. Please try again or message us." });
    } finally {
      setLoading(false);
    }
  }

  const dest = destinations.find((d) => d.slug === form.destination)?.name ?? form.destination;
  const veh = vehicles.find((v) => v.slug === form.vehicle)?.name ?? form.vehicle;
  const quoteMsg = result?.ok
    ? `Hello Happiness Projects, I'd like an official quotation.\nRoute: Thrissur → ${dest} (${form.roundTrip ? "round trip" : "one way"})\nDays: ${form.days}\nPassengers: ${form.passengers}\nVehicle: ${veh}${form.date ? `\nTravel date: ${form.date}` : ""}\nWebsite estimate: ${inr(result.total)} (indicative)`
    : "";

  const field = "mt-1.5 h-12 w-full rounded-xl border border-navy/15 bg-white px-3.5 text-navy outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20";
  const label = "text-xs font-semibold uppercase tracking-wider text-navy/70";

  return (
    <section id="estimator" className="scroll-mt-24 bg-cream/65 py-20 text-navy sm:py-28">
      <span id="plan" className="sr-only" />
      <div className="container grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="hairline" />
            <p className="eyebrow text-teal">Instant trip estimator</p>
          </div>
          <h2 className="mt-5 font-display text-display-md font-medium">
            What might your transport <em className="text-teal">cost?</em>
          </h2>
          <p className="mt-5 text-lg text-navy-500">
            Choose a destination, group size, and vehicle for an instant, indicative transport estimate. Our team then confirms availability and sends an official quotation.
          </p>
          <ul className="mt-8 space-y-2 text-sm text-navy-500">
            <li>• Starting point: Thrissur (other pickup points arranged on request)</li>
            <li>• Tolls, parking, state permits, and stays are charged at actuals</li>
            <li>• An estimate never reserves a vehicle</li>
          </ul>
        </div>

        <div className="rounded-xl2 bg-white p-5 text-navy shadow-lift ring-1 ring-navy/5 sm:p-8">
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={label}>From</span>
              <input value="Thrissur" readOnly className={`${field} bg-ivory`} aria-readonly />
            </label>
            <label className="block">
              <span className={label}>Destination</span>
              <select value={form.destination} onChange={(e) => set("destination", e.target.value)} className={field}>
                {destinations.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={label}>Passengers</span>
              <input
                type="number"
                min={1}
                max={60}
                inputMode="numeric"
                value={form.passengers}
                onChange={(e) => {
                  const p = Math.max(1, Math.min(60, Number(e.target.value) || 1));
                  set("passengers", p);
                  const cur = vehicles.find((v) => v.slug === form.vehicle);
                  if (cur && cur.seats < p) {
                    const nv = vehicles.find((v) => v.seats >= p);
                    if (nv) setForm((f) => ({ ...f, passengers: p, vehicle: nv.slug }));
                  }
                }}
                className={field}
              />
            </label>
            <label className="block">
              <span className={label}>Days</span>
              <input
                type="number"
                min={1}
                max={30}
                inputMode="numeric"
                value={form.days}
                onChange={(e) => set("days", Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                className={field}
              />
            </label>
            <label className="block">
              <span className={label}>Vehicle</span>
              <select value={form.vehicle} onChange={(e) => set("vehicle", e.target.value)} className={field}>
                {vehicles.map((v) => (
                  <option key={v.slug} value={v.slug} disabled={v.seats < form.passengers}>
                    {v.name} · {v.seats} seats
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={label}>
                Travel date <span className="normal-case tracking-normal text-navy/50">(optional)</span>
              </span>
              <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className={field} />
            </label>
            <fieldset className="sm:col-span-2">
              <legend className={label}>Trip type</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {[true, false].map((rt) => (
                  <button
                    key={String(rt)}
                    type="button"
                    onClick={() => set("roundTrip", rt)}
                    aria-pressed={form.roundTrip === rt}
                    className={`h-12 rounded-xl border text-sm font-semibold transition ${
                      form.roundTrip === rt ? "border-emerald bg-emerald text-ivory" : "border-navy/15 bg-ivory-50 text-navy"
                    }`}
                  >
                    {rt ? "Round trip" : "One way"}
                  </button>
                ))}
              </div>
            </fieldset>
            {fits.length === 0 && (
              <p className="text-sm font-semibold text-coral-600 sm:col-span-2">
                For groups this large we combine vehicles. Please message us.
              </p>
            )}
            <button type="submit" disabled={loading || fits.length === 0} className="btn-coral sm:col-span-2 disabled:opacity-60">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
              {loading ? "Calculating…" : "Estimate my trip"}
            </button>
          </form>

          <AnimatePresence mode="wait">
            {result && (
              <motion.div
                key={result.ok ? "ok" : "err"}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-6 border-t border-navy/10 pt-6"
                aria-live="polite"
              >
                {result.ok ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-display text-2xl">Your estimated trip cost is ready.</p>
                      {result.demoRates && (
                        <span className="rounded-full bg-coral-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-coral-600">
                          Demo rates
                        </span>
                      )}
                    </div>
                    <dl className="mt-4 space-y-2 text-sm">
                      {result.lines.map((l) => (
                        <div key={l.label} className="flex justify-between gap-4">
                          <dt className="text-navy-500">
                            {l.label}
                            {l.note && <span className="block text-xs text-navy/50">{l.note}</span>}
                          </dt>
                          <dd className="font-semibold tabular-nums">{inr(l.amount)}</dd>
                        </div>
                      ))}
                      <div className="flex justify-between gap-4 border-t border-dashed border-navy/15 pt-3 text-base">
                        <dt className="font-bold">Estimated total</dt>
                        <dd className="font-display text-3xl font-semibold tabular-nums text-emerald">{inr(result.total)}</dd>
                      </div>
                    </dl>
                    <p className="mt-3 text-xs leading-relaxed text-navy/60">
                      Approx. {result.distanceKm.toLocaleString("en-IN")} km of driving. {result.disclaimer}
                    </p>
                    <div className="mt-5 grid gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() =>
                          openEnquiry({
                            kind: "VEHICLE",
                            vehicleSlug: form.vehicle,
                            pickup: "Thrissur",
                            destination: dest,
                            startDate: form.date || undefined,
                            passengers: form.passengers,
                            tripType: form.roundTrip ? "Round trip" : "One way",
                            prefillMessage: `Estimated indicative total: ${inr(result.total)} for ${form.days} day(s).`,
                          })
                        }
                        className="btn-coral min-h-[44px] px-4 text-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Send Enquiry
                      </button>
                      <button
                        type="button"
                        onClick={() => openWhatsappPreview(quoteMsg, `${veh} to ${dest}`)}
                        className="btn-primary min-h-[44px] px-4 text-xs"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp Quote
                      </button>
                      <a href={`tel:${phoneE164}`} className="btn-ghost min-h-[44px] px-4 text-xs">
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    </div>
                  </>
                ) : (
                  <p role="alert" className="text-sm font-semibold text-coral-600">
                    {result.error}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
