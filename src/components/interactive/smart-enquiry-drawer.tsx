"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, Car, CheckCircle2, Compass, Loader2, MessageCircle, PartyPopper, ShieldCheck, X } from "lucide-react";
import { useEnquiry } from "@/components/forms/use-enquiry";
import { useSiteState } from "@/components/providers/site-state";
import { useI18n } from "@/lib/i18n/context";
import { normalisePhone } from "@/lib/phone-client";
import { cn } from "@/lib/utils";

const ADDONS = [
  ["bridal-car", "Bridal car"],
  ["guest-shuttle", "Guest shuttle"],
  ["traveller", "Traveller"],
  ["urbania", "Urbania"],
  ["bus", "Bus"],
] as const;

const FIELD_CLS =
  "mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-white px-3.5 text-sm text-navy outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20 aria-[invalid=true]:border-coral";
const LABEL_CLS = "block text-[11px] font-semibold uppercase tracking-wider text-navy/70";

export function SmartEnquiryDrawer() {
  const { catalog, enquiryOpen, enquiryPayload, closeEnquiry, openWhatsappPreview } = useSiteState();
  const { t } = useI18n();
  const { state, submit, reset } = useEnquiry();

  const [tab, setTab] = useState<"TOUR" | "VEHICLE" | "EVENT">("TOUR");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [pickup, setPickup] = useState("Thrissur");
  const [destination, setDestination] = useState("");
  const [passengers, setPassengers] = useState("2");
  const [packageSlug, setPackageSlug] = useState("");
  const [vehicleSlug, setVehicleSlug] = useState("");
  const [tripType, setTripType] = useState("Round trip");
  const [eventCategory, setEventCategory] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [guests, setGuests] = useState("");
  const [budgetRange, setBudgetRange] = useState("");
  const [addons, setAddons] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  // Sync incoming context when drawer opens
  useEffect(() => {
    if (!enquiryOpen) return;
    reset();
    setLocalErrors({});
    const k = enquiryPayload.kind === "ITINERARY" ? "TOUR" : (enquiryPayload.kind ?? "TOUR");
    setTab(k);
    setPackageSlug(enquiryPayload.packageSlug ?? catalog.packages[0]?.slug ?? "custom-kerala-journey");
    setVehicleSlug(enquiryPayload.vehicleSlug ?? "");
    setEventCategory(enquiryPayload.eventCategory ?? catalog.eventCategories[0]?.name ?? "Weddings");
    if (enquiryPayload.pickup) setPickup(enquiryPayload.pickup);
    if (enquiryPayload.destination) setDestination(enquiryPayload.destination);
    if (enquiryPayload.startDate) setStartDate(enquiryPayload.startDate);
    if (enquiryPayload.endDate) setEndDate(enquiryPayload.endDate);
    if (enquiryPayload.passengers) setPassengers(String(enquiryPayload.passengers));
    if (enquiryPayload.guests) setGuests(String(enquiryPayload.guests));
    if (enquiryPayload.budgetRange) setBudgetRange(enquiryPayload.budgetRange);
    if (enquiryPayload.eventLocation) setEventLocation(enquiryPayload.eventLocation);
    if (enquiryPayload.tripType) setTripType(enquiryPayload.tripType);
    if (enquiryPayload.prefillMessage) setMessage(enquiryPayload.prefillMessage);
    else setMessage("");
  }, [enquiryOpen, enquiryPayload, catalog.packages, catalog.eventCategories, reset]);

  // Prevent background scroll when open
  useEffect(() => {
    if (!enquiryOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [enquiryOpen]);

  const serverFields = state.status === "error" ? state.fields : {};
  const err = useMemo(() => ({ ...serverFields, ...localErrors }), [serverFields, localErrors]);

  const selectedPackage = catalog.packages.find((p) => p.slug === packageSlug);
  const selectedVehicle = catalog.vehicles.find((v) => v.slug === vehicleSlug);

  function buildWhatsappText() {
    if (tab === "TOUR") {
      return `Hello Happiness Projects,\n\nI would like to enquire about a tour package.\nPackage: ${(selectedPackage?.title ?? packageSlug) || "Custom Kerala Journey"}\nPreferred date: ${startDate || "Flexible"}\nTravellers: ${passengers || "To discuss"}\n${message ? `Requirements: ${message}\n` : ""}\nPlease share availability and quotation details.`;
    }
    if (tab === "VEHICLE") {
      return `Hello Happiness Projects,\n\nI would like to enquire about a vehicle booking.\nVehicle: ${selectedVehicle?.name ?? (vehicleSlug || "Suggest best vehicle")}\nTrip type: ${tripType}\nPickup: ${pickup}\nDestination: ${destination || "To discuss"}\nDates: ${startDate || "Flexible"}${endDate ? ` to ${endDate}` : ""}\nPassengers: ${passengers || "To discuss"}\n${message ? `Notes: ${message}\n` : ""}\nPlease share availability and quotation details.`;
    }
    return `Hello Happiness Projects,\n\nI would like to plan an event.\nOccasion: ${eventCategory || "Celebration"}\nEvent date: ${startDate || "Flexible"}\nLocation / Venue: ${eventLocation || "Kerala"}\nExpected guests: ${guests || "To discuss"}\nBudget range: ${budgetRange || "Prefer to discuss"}\n${addons.length ? `Transport add-ons: ${addons.join(", ")}\n` : ""}${message ? `Requirements: ${message}\n` : ""}\nPlease share further details.`;
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = t.enquiry.errors.nameRequired;
    if (!normalisePhone(phone)) next.phone = t.enquiry.errors.phoneInvalid;
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t.enquiry.errors.emailInvalid;
    if (tab === "VEHICLE") {
      if (pickup.trim().length < 2) next.pickup = t.enquiry.errors.pickupRequired;
      if (destination.trim().length < 2) next.destination = t.enquiry.errors.destinationRequired;
      if (!startDate) next.startDate = t.enquiry.errors.dateRequired;
    }
    if (tab === "EVENT" && !eventCategory.trim()) {
      next.eventCategory = t.enquiry.errors.occasionRequired;
    }
    setLocalErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    const common = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      message: message.trim(),
      website,
    };

    if (enquiryPayload.kind === "ITINERARY" && enquiryPayload.stops?.length && tab === "TOUR") {
      submit({
        kind: "ITINERARY",
        ...common,
        vehicleSlug: vehicleSlug || undefined,
        startDate: startDate || undefined,
        passengers: passengers ? Number(passengers) : undefined,
        stops: enquiryPayload.stops,
      });
      return;
    }

    if (tab === "TOUR") {
      submit({
        kind: "TOUR",
        ...common,
        packageSlug: packageSlug || "custom-kerala-journey",
        startDate: startDate || undefined,
        passengers: passengers ? Number(passengers) : undefined,
      });
      return;
    }

    if (tab === "VEHICLE") {
      submit({
        kind: "VEHICLE",
        ...common,
        vehicleSlug: vehicleSlug || undefined,
        pickup: pickup.trim(),
        destination: destination.trim(),
        startDate,
        endDate: endDate || undefined,
        pickupTime: pickupTime || undefined,
        passengers: Math.max(1, Number(passengers) || 1),
        tripType,
      });
      return;
    }

    submit({
      kind: "EVENT",
      ...common,
      eventCategory: eventCategory.trim(),
      startDate: startDate || undefined,
      eventLocation: eventLocation.trim() || undefined,
      guests: guests ? Number(guests) : undefined,
      budgetRange: budgetRange || undefined,
      transportAddOns: addons,
    });
  }

  const sending = state.status === "sending";

  return (
    <AnimatePresence>
      {enquiryOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-end sm:items-stretch" role="dialog" aria-modal="true" aria-label={t.enquiry.title}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeEnquiry}
            className="fixed inset-0 bg-emerald-950/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ y: "100%", x: 0 }}
            animate={{ y: 0, x: 0 }}
            exit={{ y: "100%", x: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
            className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-ivory-50 text-navy shadow-lift sm:max-h-none sm:w-[460px] sm:rounded-l-3xl sm:rounded-tr-none"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-navy/10 bg-ivory px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <p className="eyebrow text-teal">{catalog.settings.name}</p>
                <h2 className="mt-1 font-display text-3xl font-medium text-navy">{t.enquiry.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-500">{t.enquiry.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={closeEnquiry}
                aria-label={t.common.close}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-navy/15 bg-white text-navy transition hover:bg-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 pb-safe sm:px-6">
              {state.status === "done" ? (
                <div role="status" className="rounded-2xl bg-white p-6 text-center shadow-soft ring-1 ring-navy/5">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-teal" />
                  <h3 className="mt-3 font-display text-3xl text-navy">{t.enquiry.successTitle}</h3>
                  <p className="mt-1 text-xs uppercase tracking-wider text-navy-500">{t.enquiry.successRef}</p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-emerald">{state.ref}</p>
                  <p className="mt-4 text-sm leading-relaxed text-navy-500">{t.enquiry.successBody}</p>
                  <p className="mt-3 rounded-xl bg-ivory px-3 py-2 text-xs font-medium text-navy/80">
                    {t.enquiry.notBookingNote}
                  </p>
                  <div className="mt-5 grid gap-2.5">
                    <button
                      type="button"
                      onClick={() => openWhatsappPreview(`Hello Happiness Projects, my enquiry reference is ${state.ref}.\n${buildWhatsappText()}`, state.ref)}
                      className="btn-primary w-full"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {t.enquiry.whatsappPreview}
                    </button>
                    <button type="button" onClick={closeEnquiry} className="btn-ghost w-full">
                      {t.common.close}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {/* Category tabs */}
                  <div role="tablist" aria-label="Enquiry type" className="grid grid-cols-3 gap-1.5 rounded-2xl bg-cream p-1.5">
                    {(
                      [
                        { key: "TOUR", icon: Compass, label: t.enquiry.tabs.TOUR },
                        { key: "VEHICLE", icon: Car, label: t.enquiry.tabs.VEHICLE },
                        { key: "EVENT", icon: PartyPopper, label: t.enquiry.tabs.EVENT },
                      ] as const
                    ).map((item) => {
                      const active = tab === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setTab(item.key);
                            setLocalErrors({});
                          }}
                          className={cn(
                            "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition",
                            active ? "bg-coral text-white shadow-soft" : "text-navy/75 hover:bg-white/60",
                          )}
                        >
                          <item.icon className="h-4 w-4" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Contact basics */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className={LABEL_CLS}>
                      {t.enquiry.name} *
                      <input
                        name="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        aria-invalid={!!err.name}
                        className={FIELD_CLS}
                        placeholder="Abhin Krishna"
                      />
                      {err.name && <span className="mt-1 block text-[11px] font-semibold normal-case tracking-normal text-coral-600">{err.name}</span>}
                    </label>
                    <label className={LABEL_CLS}>
                      {t.enquiry.phone} *
                      <input
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        autoComplete="tel"
                        aria-invalid={!!err.phone}
                        className={FIELD_CLS}
                        placeholder="+91 98xxx xxxxx"
                      />
                      {err.phone && <span className="mt-1 block text-[11px] font-semibold normal-case tracking-normal text-coral-600">{err.phone}</span>}
                    </label>
                  </div>

                  <label className={LABEL_CLS}>
                    {t.enquiry.email}
                    <input
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      aria-invalid={!!err.email}
                      className={FIELD_CLS}
                      placeholder="name@example.com"
                    />
                    {err.email && <span className="mt-1 block text-[11px] font-semibold normal-case tracking-normal text-coral-600">{err.email}</span>}
                  </label>

                  {/* Category-specific fields */}
                  {tab === "TOUR" && (
                    <div className="space-y-3 rounded-2xl border border-navy/10 bg-white p-3.5">
                      <label className={LABEL_CLS}>
                        Selected Package / Journey
                        <select value={packageSlug} onChange={(e) => setPackageSlug(e.target.value)} className={FIELD_CLS}>
                          {catalog.packages.map((p) => (
                            <option key={p.slug} value={p.slug}>
                              {p.title} ({p.days}D/{p.nights}N)
                            </option>
                          ))}
                          <option value="custom-kerala-journey">Custom Kerala Journey</option>
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={LABEL_CLS}>
                          {t.enquiry.travelDate}
                          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={FIELD_CLS} />
                        </label>
                        <label className={LABEL_CLS}>
                          {t.enquiry.travellers}
                          <input
                            type="number"
                            min={1}
                            max={200}
                            inputMode="numeric"
                            value={passengers}
                            onChange={(e) => setPassengers(e.target.value)}
                            className={FIELD_CLS}
                          />
                        </label>
                      </div>
                      {enquiryPayload.kind === "ITINERARY" && enquiryPayload.stops && enquiryPayload.stops.length > 0 && (
                        <div className="rounded-xl bg-ivory p-2.5 text-xs text-navy">
                          <p className="font-semibold text-emerald">Custom stops included ({enquiryPayload.stops.length}):</p>
                          <p className="mt-0.5 text-navy-500">
                            {enquiryPayload.stops.map((s) => `${s.place} (${s.nights}N)`).join(" → ")}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {tab === "VEHICLE" && (
                    <div className="space-y-3 rounded-2xl border border-navy/10 bg-white p-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <label className={LABEL_CLS}>
                          {t.enquiry.pickup} *
                          <input value={pickup} onChange={(e) => setPickup(e.target.value)} aria-invalid={!!err.pickup} className={FIELD_CLS} />
                          {err.pickup && <span className="mt-1 block text-[11px] normal-case text-coral-600">{err.pickup}</span>}
                        </label>
                        <label className={LABEL_CLS}>
                          {t.enquiry.destination} *
                          <input
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            aria-invalid={!!err.destination}
                            placeholder="Munnar / Kochi Airport"
                            className={FIELD_CLS}
                          />
                          {err.destination && <span className="mt-1 block text-[11px] normal-case text-coral-600">{err.destination}</span>}
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={LABEL_CLS}>
                          {t.enquiry.travelDate} *
                          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} aria-invalid={!!err.startDate} className={FIELD_CLS} />
                          {err.startDate && <span className="mt-1 block text-[11px] normal-case text-coral-600">{err.startDate}</span>}
                        </label>
                        <label className={LABEL_CLS}>
                          {t.enquiry.returnDate}
                          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={FIELD_CLS} />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={LABEL_CLS}>
                          {t.enquiry.pickupTime}
                          <input type="time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} className={FIELD_CLS} />
                        </label>
                        <label className={LABEL_CLS}>
                          {t.enquiry.passengers} *
                          <input
                            type="number"
                            min={1}
                            max={200}
                            inputMode="numeric"
                            value={passengers}
                            onChange={(e) => setPassengers(e.target.value)}
                            className={FIELD_CLS}
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={LABEL_CLS}>
                          {t.enquiry.vehicle}
                          <select value={vehicleSlug} onChange={(e) => setVehicleSlug(e.target.value)} className={FIELD_CLS}>
                            <option value="">Suggest best match</option>
                            {catalog.vehicles.map((v) => (
                              <option key={v.slug} value={v.slug}>
                                {v.name} ({v.seats} seats)
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className={LABEL_CLS}>
                          {t.enquiry.tripType}
                          <select value={tripType} onChange={(e) => setTripType(e.target.value)} className={FIELD_CLS}>
                            <option>Round trip</option>
                            <option>One way</option>
                            <option>Multi-day tour</option>
                            <option>Airport transfer</option>
                            <option>Event / wedding transport</option>
                          </select>
                        </label>
                      </div>
                    </div>
                  )}

                  {tab === "EVENT" && (
                    <div className="space-y-3 rounded-2xl border border-navy/10 bg-white p-3.5">
                      <label className={LABEL_CLS}>
                        {t.enquiry.occasion} *
                        <select
                          value={eventCategory}
                          onChange={(e) => setEventCategory(e.target.value)}
                          aria-invalid={!!err.eventCategory}
                          className={FIELD_CLS}
                        >
                          {catalog.eventCategories.map((c) => (
                            <option key={c.slug} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        {err.eventCategory && <span className="mt-1 block text-[11px] normal-case text-coral-600">{err.eventCategory}</span>}
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={LABEL_CLS}>
                          {t.enquiry.travelDate}
                          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={FIELD_CLS} />
                        </label>
                        <label className={LABEL_CLS}>
                          {t.enquiry.guests}
                          <input
                            type="number"
                            min={1}
                            max={20000}
                            inputMode="numeric"
                            value={guests}
                            onChange={(e) => setGuests(e.target.value)}
                            placeholder="150"
                            className={FIELD_CLS}
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label className={LABEL_CLS}>
                          {t.enquiry.eventLocation}
                          <input
                            value={eventLocation}
                            onChange={(e) => setEventLocation(e.target.value)}
                            placeholder="Thrissur / Kochi / Kumarakom"
                            className={FIELD_CLS}
                          />
                        </label>
                        <label className={LABEL_CLS}>
                          {t.enquiry.budget}
                          <select value={budgetRange} onChange={(e) => setBudgetRange(e.target.value)} className={FIELD_CLS}>
                            <option value="">Prefer to discuss</option>
                            <option>Under ₹1 lakh</option>
                            <option>₹1–3 lakh</option>
                            <option>₹3–6 lakh</option>
                            <option>₹6 lakh+</option>
                          </select>
                        </label>
                      </div>
                      <div>
                        <span className={LABEL_CLS}>Guest Transport Add-ons</span>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {ADDONS.map(([val, lbl]) => {
                            const selected = addons.includes(val);
                            return (
                              <button
                                key={val}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setAddons((prev) => (selected ? prev.filter((x) => x !== val) : [...prev, val]))}
                                className={cn(
                                  "min-h-[36px] rounded-full border px-3 text-xs font-semibold transition",
                                  selected ? "border-emerald bg-emerald text-ivory" : "border-navy/15 bg-ivory-50 text-navy hover:border-navy/40",
                                )}
                              >
                                {lbl}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <label className={LABEL_CLS}>
                    {t.enquiry.notes}
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                      maxLength={1500}
                      placeholder="Preferred hotels, stops, theme ideas, or special needs…"
                      className={`${FIELD_CLS} h-auto py-2.5`}
                    />
                  </label>

                  {/* Honeypot field */}
                  <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <label>
                      Website
                      <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
                    </label>
                  </div>

                  {state.status === "error" && (
                    <p role="alert" className="rounded-xl bg-coral-100 p-3 text-xs font-semibold text-coral-600">
                      {state.message}
                    </p>
                  )}

                  <button type="submit" disabled={sending} className="btn-coral w-full disabled:opacity-60">
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                    {sending ? t.enquiry.sending : t.enquiry.submit}
                  </button>

                  <div className="relative flex items-center py-1">
                    <span className="h-px flex-1 bg-navy/10" />
                    <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-navy/45">or</span>
                    <span className="h-px flex-1 bg-navy/10" />
                  </div>

                  <button
                    type="button"
                    onClick={() => openWhatsappPreview(buildWhatsappText(), tab)}
                    className="btn w-full border border-teal/35 bg-white text-emerald hover:border-teal hover:bg-teal-100/40"
                  >
                    <MessageCircle className="h-4 w-4 text-teal" />
                    {t.enquiry.whatsappPreview}
                  </button>

                  <p className="flex items-start gap-2 pt-1 text-[11px] leading-relaxed text-navy/60">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                    <span>
                      {t.enquiry.privacyPrefix}{" "}
                      <a href="/privacy" onClick={closeEnquiry} className="font-semibold underline">
                        {t.enquiry.privacyLink}
                      </a>
                      . {t.enquiry.notBookingNote}
                    </span>
                  </p>
                </form>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
