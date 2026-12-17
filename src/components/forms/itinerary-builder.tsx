"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Loader2, MessageCircle, Plus, Trash2 } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import { useEnquiry } from "./use-enquiry";

interface Stop { id: number; place: string; nights: number }
const input = "h-12 w-full rounded-xl border border-navy/15 bg-white px-3.5 text-navy outline-none transition focus:border-emerald focus:ring-2 focus:ring-emerald/20";
const lab = "text-xs font-semibold uppercase tracking-wider text-navy/70";

export function ItineraryBuilder({ places, vehicles, whatsappE164 }: { places: string[]; vehicles: { slug: string; name: string }[]; whatsappE164: string }) {
  const { state, submit } = useEnquiry();
  const [stops, setStops] = useState<Stop[]>([{ id: 1, place: "Munnar", nights: 1 }, { id: 2, place: "Thekkady", nights: 1 }]);
  const [next, setNext] = useState(3);
  const err = state.status === "error" ? state.fields : {};

  const move = (i: number, d: number) => setStops((s) => { const j = i + d; if (j < 0 || j >= s.length) return s; const c = [...s]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const upd = (id: number, patch: Partial<Stop>) => setStops((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const totalNights = stops.reduce((a, s) => a + s.nights, 0);

  if (state.status === "done") return (
    <div role="status" className="rounded-xl2 bg-white p-8 text-center shadow-lift">
      <CheckCircle2 className="mx-auto h-10 w-10 text-forest" />
      <p className="mt-3 font-display text-4xl text-navy">Your itinerary is with our team</p>
      <p className="mt-2 font-mono text-xl font-bold tracking-wider text-emerald">{state.ref}</p>
      <p className="mt-3 text-sm text-navy-500">Not a confirmed booking. We&rsquo;ll call you to refine the plan and share an official quotation.</p>
      <a href={whatsappLink(whatsappE164, `Hello Happiness Projects, my custom itinerary reference is ${state.ref}.`)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5"><MessageCircle className="h-4 w-4" />Message us on WhatsApp</a>
    </div>
  );

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    submit({ kind: "ITINERARY", name: f.name, phone: f.phone, email: f.email, message: f.message, website: f.website, startDate: f.startDate, passengers: f.passengers || undefined, vehicleSlug: f.vehicleSlug || undefined,
      stops: stops.filter((s) => s.place.trim().length > 1).map((s) => ({ place: s.place.trim(), nights: s.nights })) });
  }
  const sending = state.status === "sending";

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <section aria-label="Route" className="rounded-xl2 bg-white p-5 shadow-soft sm:p-7">
        <div className="flex items-baseline justify-between"><h2 className="font-display text-3xl text-navy">Your route</h2><p className="text-sm text-navy-500">Starts &amp; ends in Thrissur · {totalNights} night{totalNights === 1 ? "" : "s"}</p></div>
        <datalist id="places">{places.map((p) => <option key={p} value={p} />)}</datalist>
        <ol className="mt-6 space-y-3">
          <li className="flex items-center gap-3 text-sm font-semibold text-navy/70"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-bold text-navy">S</span>Thrissur (start)</li>
          {stops.map((s, i) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-navy/10 p-3 sm:flex-nowrap">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald text-xs font-bold text-ivory">{i + 1}</span>
              <input aria-label={`Stop ${i + 1} place`} list="places" value={s.place} onChange={(e) => upd(s.id, { place: e.target.value })} placeholder="Add a place" maxLength={80} className={`${input} min-w-0 flex-1`} />
              <label className="flex items-center gap-1.5 text-xs font-semibold text-navy/70">Nights
                <input aria-label={`Stop ${i + 1} nights`} type="number" min={0} max={30} value={s.nights} onChange={(e) => upd(s.id, { nights: Math.max(0, Math.min(30, Number(e.target.value) || 0)) })} className={`${input} w-16 px-2 text-center`} /></label>
              <div className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move stop ${i + 1} up`} className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-navy/10 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === stops.length - 1} aria-label={`Move stop ${i + 1} down`} className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-navy/10 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" onClick={() => setStops((x) => x.filter((y) => y.id !== s.id))} disabled={stops.length === 1} aria-label={`Remove stop ${i + 1}`} className="flex h-10 w-10 items-center justify-center rounded-full text-coral-600 ring-1 ring-navy/10 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
          <li className="flex items-center gap-3 text-sm font-semibold text-navy/70"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-bold text-navy">E</span>Thrissur (return)</li>
        </ol>
        {err.stops && <p className="mt-3 text-sm font-semibold text-coral-600">{err.stops}</p>}
        <button type="button" disabled={stops.length >= 20} onClick={() => { setStops((s) => [...s, { id: next, place: "", nights: 1 }]); setNext((n) => n + 1); }} className="btn-ghost mt-5"><Plus className="h-4 w-4" />Add a stop</button>
      </section>

      <section aria-label="Your details" className="rounded-xl2 bg-white p-5 shadow-lift sm:p-7">
        <h2 className="font-display text-3xl text-navy">Your details</h2>
        <div className="mt-5 grid gap-4">
          <label className="block"><span className={lab}>Name *</span><input name="name" required autoComplete="name" className={`${input} mt-1.5`} />{err.name && <span className="text-xs font-semibold text-coral-600">{err.name}</span>}</label>
          <label className="block"><span className={lab}>Mobile number *</span><input name="phone" type="tel" required autoComplete="tel" className={`${input} mt-1.5`} />{err.phone && <span className="text-xs font-semibold text-coral-600">{err.phone}</span>}</label>
          <label className="block"><span className={lab}>Email (optional)</span><input name="email" type="email" className={`${input} mt-1.5`} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className={lab}>Start date</span><input name="startDate" type="date" className={`${input} mt-1.5`} /></label>
            <label className="block"><span className={lab}>Travellers</span><input name="passengers" type="number" min={1} max={200} className={`${input} mt-1.5`} /></label>
          </div>
          <label className="block"><span className={lab}>Vehicle</span><select name="vehicleSlug" className={`${input} mt-1.5`}><option value="">Suggest one for me</option>{vehicles.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}</select></label>
          <label className="block"><span className={lab}>Sightseeing, stay &amp; special requests</span><textarea name="message" rows={3} maxLength={1500} className={`${input} mt-1.5 h-auto py-3`} /></label>
          <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        </div>
        {state.status === "error" && <p role="alert" className="mt-4 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-600">{state.message}</p>}
        <button type="submit" disabled={sending} className="btn-coral mt-5 w-full disabled:opacity-60">{sending && <Loader2 className="h-4 w-4 animate-spin" />}{sending ? "Sending…" : "Send my itinerary"}</button>
        <p className="mt-3 text-center text-xs text-navy/60">An itinerary is a request, not a booking. No payment is taken online.</p>
      </section>
    </form>
  );
}
