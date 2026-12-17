"use client";
import { useState } from "react";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import { useEnquiry } from "./use-enquiry";

export type FormKind = "TOUR" | "VEHICLE" | "EVENT";
interface Props {
  kind: FormKind; title: string; whatsappE164: string;
  packageSlug?: string; vehicleSlug?: string; eventCategory?: string;
  eventCategories?: { slug: string; name: string }[];
  vehicleOptions?: { slug: string; name: string }[];
}

const input = "mt-1.5 h-12 w-full rounded-xl border border-navy/15 bg-white px-3.5 text-navy outline-none transition focus:border-emerald focus:ring-2 focus:ring-emerald/20 aria-[invalid=true]:border-coral";
const lab = "text-xs font-semibold uppercase tracking-wider text-navy/70";
const ADDONS = [["bridal-car", "Bridal car"], ["guest-shuttle", "Guest shuttle"], ["traveller", "Traveller"], ["urbania", "Urbania"], ["bus", "Bus"]] as const;


/** Defined at module level on purpose: a component declared inside the form would remount (and wipe) every input on each render. */
function Field({ name, label, type = "text", req = false, error, ...rest }: { name: string; label: string; type?: string; req?: boolean; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block"><span className={lab}>{label}{req && " *"}</span>
      <input name={name} type={type} required={req} aria-invalid={!!error} aria-describedby={error ? `${name}-e` : undefined} className={input} {...rest} />
      {error && <span id={`${name}-e`} className="mt-1 block text-xs font-semibold text-coral-600">{error}</span>}
    </label>
  );
}

export function EnquiryForm({ kind, title, whatsappE164, packageSlug, vehicleSlug, eventCategory, eventCategories = [], vehicleOptions = [] }: Props) {
  const { state, submit } = useEnquiry();
  const [addons, setAddons] = useState<string[]>([]);
  const err = state.status === "error" ? state.fields : {};

  if (state.status === "done") {
    return (
      <div role="status" className="rounded-xl2 bg-white p-6 text-center shadow-lift sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-forest" />
        <p className="mt-3 font-display text-3xl text-navy">Enquiry received</p>
        <p className="mt-1 text-sm text-navy-500">Your reference</p>
        <p className="font-mono text-xl font-bold tracking-wider text-emerald">{state.ref}</p>
        <p className="mt-4 text-sm text-navy-500">This is <strong>not a confirmed booking</strong>. Our team will call you to confirm availability and share a quotation.</p>
        <a href={whatsappLink(whatsappE164, `Hello Happiness Projects, my enquiry reference is ${state.ref}.`)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5"><MessageCircle className="h-4 w-4" />Message us on WhatsApp</a>
      </div>
    );
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const common = { name: f.name, phone: f.phone, email: f.email, message: f.message, website: f.website };
    if (kind === "TOUR") submit({ kind, ...common, packageSlug, startDate: f.startDate, passengers: f.passengers || undefined });
    else if (kind === "VEHICLE") submit({ kind, ...common, vehicleSlug: f.vehicleSlug || vehicleSlug, pickup: f.pickup, destination: f.destination, startDate: f.startDate, endDate: f.endDate, pickupTime: f.pickupTime, passengers: f.passengers, tripType: f.tripType });
    else submit({ kind, ...common, eventCategory: f.eventCategory || eventCategory, startDate: f.startDate, eventLocation: f.eventLocation, guests: f.guests || undefined, budgetRange: f.budgetRange, transportAddOns: addons });
  }

  const sending = state.status === "sending";

  return (
    <form onSubmit={onSubmit} className="rounded-xl2 bg-white p-5 shadow-lift sm:p-7" noValidate={false}>
      <h3 className="font-display text-3xl text-navy">{title}</h3>
      <p className="mt-1 text-sm text-navy-500">No payment is taken online. Our team confirms everything with you by phone.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field error={err.name} name="name" label="Your name" req autoComplete="name" />
        <Field error={err.phone} name="phone" label="Mobile number" req type="tel" inputMode="tel" autoComplete="tel" placeholder="98xxxxxxxx" />
        <div className="sm:col-span-2"><Field error={err.email} name="email" label="Email (optional)" type="email" autoComplete="email" /></div>

        {kind === "TOUR" && <><Field error={err.startDate} name="startDate" label="Preferred start date" type="date" /><Field error={err.passengers} name="passengers" label="Travellers" type="number" min={1} max={200} inputMode="numeric" /></>}
        {kind === "VEHICLE" && <>
          <Field error={err.pickup} name="pickup" label="Pickup location" req /><Field error={err.destination} name="destination" label="Destination" req />
          <Field error={err.startDate} name="startDate" label="Pickup date" type="date" req /><Field error={err.pickupTime} name="pickupTime" label="Pickup time" type="time" />
          <Field error={err.endDate} name="endDate" label="Return date" type="date" /><Field error={err.passengers} name="passengers" label="Passengers" type="number" min={1} max={200} req inputMode="numeric" />
          {vehicleOptions.length > 0 && <label className="block"><span className={lab}>Vehicle</span>
            <select name="vehicleSlug" defaultValue={vehicleSlug ?? ""} className={input}><option value="">Not sure yet</option>{vehicleOptions.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}</select></label>}
          <label className="block"><span className={lab}>Trip type</span>
            <select name="tripType" className={input}><option value="">Select</option><option>Round trip</option><option>One way</option><option>Airport transfer</option><option>Wedding / event</option></select></label>
        </>}
        {kind === "EVENT" && <>
          <label className="block"><span className={lab}>Occasion *</span>
            <select name="eventCategory" required defaultValue={eventCategory ?? ""} className={input}><option value="" disabled>Select</option>{eventCategories.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}</select></label>
          <Field error={err.startDate} name="startDate" label="Event date" type="date" /><Field error={err.eventLocation} name="eventLocation" label="Location" /><Field error={err.guests} name="guests" label="Expected guests" type="number" min={1} inputMode="numeric" />
          <label className="block sm:col-span-2"><span className={lab}>Budget range</span>
            <select name="budgetRange" className={input}><option value="">Prefer to discuss</option><option>Under ₹1 lakh</option><option>₹1–3 lakh</option><option>₹3–6 lakh</option><option>₹6 lakh+</option></select></label>
          <fieldset className="sm:col-span-2"><legend className={lab}>Add transport (optional)</legend>
            <div className="mt-2 flex flex-wrap gap-2">{ADDONS.map(([v, l]) => (
              <button key={v} type="button" aria-pressed={addons.includes(v)} onClick={() => setAddons((a) => a.includes(v) ? a.filter((x) => x !== v) : [...a, v])}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${addons.includes(v) ? "border-emerald bg-emerald text-ivory" : "border-navy/15 text-navy"}`}>{l}</button>))}</div></fieldset>
        </>}

        <label className="block sm:col-span-2"><span className={lab}>Anything we should know?</span>
          <textarea name="message" rows={3} maxLength={1500} className={`${input} h-auto py-3`} /></label>
        {/* honeypot — hidden from people and assistive tech */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      </div>
      {state.status === "error" && <p role="alert" className="mt-4 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-600">{state.message}</p>}
      <button type="submit" disabled={sending} className="btn-coral mt-5 w-full disabled:opacity-60">{sending && <Loader2 className="h-4 w-4 animate-spin" />}{sending ? "Sending…" : "Send enquiry"}</button>
      <p className="mt-3 text-center text-xs text-navy/60">By sending, you agree we may contact you about this enquiry. See our <a className="underline" href="/privacy">privacy policy</a>.</p>
    </form>
  );
}
