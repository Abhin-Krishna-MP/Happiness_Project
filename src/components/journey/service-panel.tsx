"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, X } from "lucide-react";
import Link from "next/link";
import { useSiteState } from "@/components/providers/site-state";
import { useEnquiry } from "@/components/forms/use-enquiry";
import { imageUrl, media } from "@/lib/content/media";
import type { MediaAsset } from "@/lib/content/types";
import { whatsappLink, waMessages } from "@/lib/whatsapp";
import type { Service } from "./timeline";

export type PanelRequest =
  | { type: "tours"; destination?: string }
  | { type: "vehicles" | "events" | "contact" | "estimator" };

const titles = {
  tours: "Find your journey",
  vehicles: "Find a vehicle",
  events: "Plan an event",
  contact: "Let’s talk",
  estimator: "Estimate your fare",
};

const labels = { tours: "Tour packages", vehicles: "Vehicle booking", events: "Event management" };

function Field({ name, label, error, children }: { name: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="gj-field">
      <label htmlFor={`gj-field-${name}`}>{label}</label>
      {children}
      {error && <span className="gj-field-error" id={`gj-error-${name}`}>{error}</span>}
    </div>
  );
}

const editorialFallbacks: Record<string, MediaAsset> = {
  munnar: media.heroMunnar,
  alleppey: { src: "/story/lagoon.webp", alt: "Illustration of a Kerala houseboat at dusk", tone: "lagoon", representative: true },
  kochi: media.heroKochi,
  kumarakom: { src: "/story/lagoon.webp", alt: "Illustration of a Kerala houseboat at dusk", tone: "lagoon", representative: true },
  weddings: media.eventBackwater,
  "receptions-anniversaries": media.eventBackwater,
};

function PreviewPhoto({ image, fallback }: { image: MediaAsset; fallback?: MediaAsset }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const original = image.src && !failed;
  const backup = !loaded && fallback?.src;
  const visible = loaded ? image : backup ? fallback : undefined;
  return (
    <figure className="gj-preview-figure" hidden={!original && !backup}>
      <div className="gj-preview-image">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {backup && <img src={backup} alt={fallback?.alt ?? ""} decoding="async" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {original && <img src={imageUrl(image.src!, 960)} alt={loaded ? image.alt : ""} decoding="async"
          onLoad={() => setLoaded(true)} onError={() => { setLoaded(false); setFailed(true); }}
          style={{ opacity: loaded ? 1 : 0 }} />}
      </div>
      {visible && (visible.representative || visible.credit || visible === fallback) && (
        <figcaption className="gj-image-label">
          {visible.representative ? "Representative image" : "Editorial image"}
          {visible.credit && <> · <a href={visible.credit.url}>{visible.credit.name}</a></>}
        </figcaption>
      )}
    </figure>
  );
}

function ServiceForm({ request }: { request: { type: Service; destination?: string } }) {
  const { catalog } = useSiteState();
  const { state, submit } = useEnquiry();
  const pending = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState(request.destination ?? "");
  const [chosenPackage, setChosenPackage] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [chosenVehicle, setChosenVehicle] = useState("");
  const [chosenEvent, setChosenEvent] = useState(catalog.eventCategories[0]?.slug ?? "");
  const [startDate, setStartDate] = useState("");
  const type = request.type;
  const destination = catalog.destinations.find((item) => item.slug === place);
  const packages = catalog.packages.filter((item) => !place || item.destinationSlugs.includes(place));
  const tour = packages.find((item) => item.slug === chosenPackage) ?? packages[0];
  const fleet = catalog.vehicles.filter((item) => item.status === "active");
  const categories = [...new Set(fleet.map((item) => item.category))];
  const matchingFleet = fleet.filter((item) => !vehicleType || item.category === vehicleType);
  const vehicle = matchingFleet.find((item) => item.slug === chosenVehicle);
  const occasion = catalog.eventCategories.find((item) => item.slug === chosenEvent);
  const [custom, setCustom] = useState(false);
  const preview = type === "tours" ? (custom ? destination : tour ?? destination) : type === "vehicles" ? vehicle : occasion;
  const description = preview && ("overview" in preview ? preview.overview : preview.summary);
  const previewTitle = preview && ("title" in preview ? preview.title : preview.name);
  const detailHref = type === "tours" ? (!custom && tour ? `/packages/${tour.slug}` : destination ? `/destinations/${destination.slug}` : "/packages")
    : type === "vehicles" ? (vehicle ? `/fleet/${vehicle.slug}` : "/fleet") : "/events#configurator";
  const errors = state.status === "error" ? state.fields : {};
  const sending = state.status === "sending";

  useEffect(() => {
    if (state.status === "done" || state.status === "error") feedback.current?.focus();
  }, [state.status]);

  function attrs(name: string) {
    return { name, id: `gj-field-${name}`, "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `gj-error-${name}` : undefined };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? "").trim();
    const number = (key: string) => read(key) ? Number(read(key)) : undefined;
    const contact = { name: read("name"), phone: read("phone"), email: read("email"), message: read("message"), website: read("website") };
    let payload: Record<string, unknown>;
    if (type === "tours") {
      payload = { kind: "TOUR", packageSlug: !custom && tour ? tour.slug : "custom-kerala-journey",
        startDate, passengers: number("passengers"),
        message: custom || !tour ? [destination?.name && `Preferred destination: ${destination.name}`, contact.message].filter(Boolean).join("\n").slice(0, 1500) : contact.message };
    } else if (type === "vehicles") {
      payload = { kind: "VEHICLE", vehicleSlug: vehicle?.slug, pickup: read("pickup"), destination: read("destination"),
        startDate, endDate: read("endDate"), passengers: number("passengers"),
        message: vehicleType && !vehicle ? [`Preferred category: ${vehicleType}`, contact.message].filter(Boolean).join("\n").slice(0, 1500) : contact.message };
    } else {
      payload = { kind: "EVENT", eventCategory: occasion?.name, startDate, eventLocation: read("eventLocation"), guests: number("guests") };
    }
    pending.current = true;
    try {
      await submit({ ...contact, ...payload });
    } finally {
      pending.current = false;
    }
  }

  if (state.status === "done") {
    return <div className="gj-feedback" role="status" tabIndex={-1} ref={feedback}>
      <Check aria-hidden="true" />
      <h3>Enquiry received</h3>
      <p>Your reference is <strong>{state.ref}</strong>. The team will follow up to discuss your request.</p>
    </div>;
  }

  return (
    <form className="gj-form" onSubmit={handleSubmit}>
      <fieldset disabled={sending} className="gj-fields">
        <legend className="sr-only">Plan your {type === "tours" ? "journey" : type === "vehicles" ? "ride" : "event"}</legend>
        {type === "tours" && <>
          <Field name="destinationFilter" label="Destination">
            <select id="gj-field-destinationFilter" name="destinationFilter" value={place} onChange={(event) => { setPlace(event.target.value); setChosenPackage(""); setCustom(false); }}>
              <option value="">All destinations</option>
              {catalog.destinations.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select>
          </Field>
          <Field name="packageSlug" label="Tour package" error={errors.packageSlug}>
            <select {...attrs("packageSlug")} value={custom ? "custom" : tour?.slug ?? "custom"} onChange={(event) => {
              setCustom(event.target.value === "custom");
              setChosenPackage(event.target.value);
            }}>
              {packages.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
              <option value="custom">Custom journey</option>
            </select>
          </Field>
        </>}
        {type === "vehicles" && <>
          <Field name="vehicleCategory" label="Vehicle category">
            <select id="gj-field-vehicleCategory" value={vehicleType} onChange={(event) => { setVehicleType(event.target.value); setChosenVehicle(""); }}>
              <option value="">All categories</option>
              {categories.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
            </select>
          </Field>
          <Field name="vehicleSlug" label="Vehicle preference" error={errors.vehicleSlug}>
            <select {...attrs("vehicleSlug")} value={vehicle?.slug ?? ""} onChange={(event) => setChosenVehicle(event.target.value)}>
              <option value="">Suggest a vehicle</option>
              {matchingFleet.map((item) => <option key={item.slug} value={item.slug}>{item.name} · {item.seats} seats</option>)}
            </select>
          </Field>
        </>}
        {type === "events" && <Field name="eventCategory" label="Occasion" error={errors.eventCategory}>
          <select {...attrs("eventCategory")} value={chosenEvent} onChange={(event) => setChosenEvent(event.target.value)} required>
            <option value="" disabled>Choose an occasion</option>
            {catalog.eventCategories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </Field>}

        <div className="gj-preview gj-wide">
          {preview?.image.src && <PreviewPhoto key={preview.image.src} image={preview.image}
            fallback={editorialFallbacks[preview.slug] ?? (type === "tours" && !custom && tour
              ? editorialFallbacks[tour.destinationSlugs[0]] : undefined)} />}
          {previewTitle && <h3>{previewTitle}</h3>}
          {description && <p>{description}</p>}
          {type === "tours" && !custom && tour && <p>{tour.days} days · {tour.nights} nights{tour.highlights.length > 0 && ` · ${tour.highlights.slice(0, 3).join(" · ")}`}</p>}
          {type === "vehicles" && vehicle && <p>{[vehicle.seats + " seats", vehicle.airConditioned ? "Air-conditioned" : "", vehicle.luggage, ...vehicle.amenities.slice(0, 3)].filter(Boolean).join(" · ")}</p>}
          {type === "events" && occasion && <p>{occasion.services.slice(0, 4).join(" · ")}</p>}
          <Link href={detailHref}>
            {type === "tours" ? (!custom && tour ? "View itinerary" : destination ? "View destination" : "All packages")
              : type === "vehicles" ? (vehicle ? "View vehicle details" : "View the fleet") : "Open event configurator"}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {type === "vehicles" && <>
          <Field name="pickup" label="Pickup location" error={errors.pickup}>
            <input {...attrs("pickup")} required minLength={2} maxLength={120} />
          </Field>
          <Field name="destination" label="Destination" error={errors.destination}>
            <input {...attrs("destination")} required minLength={2} maxLength={120} />
          </Field>
        </>}
        <Field name="startDate" label={type === "events" ? "Preferred event date" : type === "vehicles" ? "Travel date" : "Preferred travel date"} error={errors.startDate}>
          <input {...attrs("startDate")} type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required={type === "vehicles"} />
        </Field>
        {type === "vehicles" && <Field name="endDate" label="Return date (optional)" error={errors.endDate}>
          <input {...attrs("endDate")} type="date" min={startDate || undefined} />
        </Field>}
        {type === "events" ? <>
          <Field name="guests" label="Guest count" error={errors.guests}>
            <input {...attrs("guests")} type="number" inputMode="numeric" min={1} max={20000} />
          </Field>
          <Field name="eventLocation" label="Event location" error={errors.eventLocation}>
            <input {...attrs("eventLocation")} maxLength={160} />
          </Field>
        </> : <Field name="passengers" label={type === "tours" ? "Travellers" : "Passengers"} error={errors.passengers}>
          <input {...attrs("passengers")} type="number" inputMode="numeric" min={1} max={200}
            defaultValue={type === "vehicles" ? 1 : undefined} required={type === "vehicles"} />
        </Field>}
        <Field name="name" label="Your name" error={errors.name}>
          <input {...attrs("name")} autoComplete="name" minLength={2} maxLength={80} required />
        </Field>
        <Field name="phone" label="Mobile number" error={errors.phone}>
          <input {...attrs("phone")} type="tel" autoComplete="tel" maxLength={25} required />
        </Field>
        <Field name="email" label="Email (optional)" error={errors.email}>
          <input {...attrs("email")} type="email" autoComplete="email" maxLength={120} />
        </Field>
        <div className="gj-wide">
          <Field name="message" label="Additional requirements" error={errors.message}>
            <textarea {...attrs("message")} maxLength={1500} rows={3} />
          </Field>
        </div>
        <div className="gj-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      </fieldset>
      {state.status === "error" && <div className="gj-feedback gj-feedback-error" role="alert" ref={feedback} tabIndex={-1}>{state.message}</div>}
      <button className="gj-button" type="submit" disabled={sending || (type === "events" && !occasion)}>
        {sending ? "Sending enquiry…" : "Send enquiry"} <ArrowRight size={17} aria-hidden="true" />
      </button>
      <p className="gj-form-note">The team will follow up to discuss your request. <Link href="/privacy">Privacy policy</Link></p>
    </form>
  );
}

export function ServicePanel({ request, onClose, estimator }: { request: PanelRequest; onClose: () => void; estimator: ReactNode }) {
  const { catalog } = useSiteState();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const type = request.type;
  const [service, setService] = useState<Service | null>(null);
  const current = service ?? type;
  const settings = catalog.settings;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    const scroll = window.scrollY;
    element.showModal();
    root.style.overflow = "hidden";
    return () => {
      element.close();
      root.style.overflow = before;
      window.scrollTo({ top: scroll, behavior: "instant" });
    };
  }, []);

  return (
    <dialog ref={dialog} className="gj-dialog" aria-labelledby={title} onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="gj-drawer">
        <div className="gj-drawer-top">
          <div>
            <p className="gj-kicker">{current === "contact" || current === "estimator" ? "Happiness Projects" : labels[current]}</p>
            <h2 id={title}>{titles[current]}</h2>
          </div>
          <button className="gj-close" type="button" onClick={onClose} aria-label="Close panel" autoFocus><X aria-hidden="true" size={22} /></button>
        </div>
        {current === "estimator" ? estimator : current === "contact" ? <div className="gj-panel-contact">
          <div className="gj-contact-options" aria-label="Enquire about a service">
            {(Object.keys(labels) as Service[]).map((item) => (
              <button type="button" key={item} onClick={() => { setService(item); dialog.current?.querySelector<HTMLElement>(".gj-close")?.focus(); }}>
                {labels[item]} <ArrowRight size={17} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p>{settings.city}, {settings.region}</p>
          <a href={`tel:${settings.phoneE164}`}>{settings.phoneDisplay}</a>
          <a href={`mailto:${settings.email}`}>{settings.email}</a>
          <a href={whatsappLink(settings.whatsappE164, waMessages.general())}>WhatsApp <ArrowUpRight size={15} aria-hidden="true" /></a>
          <Link href="/contact">Contact page <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <nav className="gj-contact-nav" aria-label="More from Happiness Projects">
            <Link href="/about">About</Link>
            <Link href="/destinations">Destinations</Link>
            <Link href="/plan">Custom itinerary</Link>
            <Link href="/journal">Journal</Link>
            <Link href="/wishlist">Wishlist</Link>
          </nav>
        </div> : <ServiceForm request={{ type: current, destination: request.type === "tours" ? request.destination : undefined }} />}
      </div>
    </dialog>
  );
}
