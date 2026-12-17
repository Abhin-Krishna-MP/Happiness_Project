/**
 * Travel Assistant — deterministic, read-only retrieval over the business content.
 * It never calls a model, never writes anything, and every figure it states comes from the data passed in
 * (as "starting from", flagged indicative). It cannot see live availability and says so.
 */
import type { BusinessSettings, EventCategory, EventPackageTier, Faq, TourPackage, Vehicle, Money } from "./content/types";

export interface AssistantData { settings: BusinessSettings; packages: TourPackage[]; vehicles: Vehicle[]; tiers: EventPackageTier[]; categories: EventCategory[]; faqs: Faq[] }
export interface AssistantReply { text: string; links: { label: string; href: string }[]; suggestions: string[] }

const STOP = new Set(["the", "a", "an", "is", "are", "to", "for", "of", "in", "on", "and", "or", "do", "you", "i", "we", "me", "my", "can", "what", "how", "with", "have", "any", "your", "about", "please", "need", "want", "get", "it", "there"]);
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t && !STOP.has(t));
const has = (q: string, ...words: string[]) => words.some((w) => new RegExp(`\\b${w}`, "i").test(q));
const money = (m: Money | null) => (m ? `from ₹${m.amount.toLocaleString("en-IN")}${m.illustrative ? " (indicative demo figure)" : " (indicative)"}` : null);
const SUGGEST = ["Which vehicle for 12 people?", "Munnar packages", "Do you arrange weddings?", "How do I enquire?"];
const ENQUIRE = { label: "Send an enquiry", href: "/contact" };

export function answer(raw: string, d: AssistantData): AssistantReply {
  const q = raw.trim().slice(0, 300); const t = new Set(tokens(q)); const links: AssistantReply["links"] = [];
  const reply = (text: string, l = links, suggestions = SUGGEST): AssistantReply => ({ text, links: l, suggestions });
  if (!q) return reply("Ask me about our tour packages, vehicles or events.");

  if (has(q, "hi\\b", "hello", "hey", "namaste", "good (morning|evening)") && t.size <= 3)
    return reply(`Hello! I'm the ${d.settings.name} Travel Assistant. I can tell you about our tours, vehicles and events. I can't check live availability or confirm bookings — our team does that after your enquiry.`);

  if (has(q, "pay", "payment", "advance", "upi", "card", "online"))
    return reply("We don't take payments on the website. Once the team confirms your trip by phone, advance and balance are paid directly to us (cash, UPI or bank transfer) and recorded with a receipt.", [ENQUIRE]);

  if (has(q, "phone", "call", "contact", "whatsapp", "email", "address", "location", "where are you", "reach"))
    return reply(`You can call ${d.settings.phoneDisplay}, WhatsApp us, or email ${d.settings.email}. We're based in ${d.settings.city}, ${d.settings.region}.`, [{ label: "Contact page", href: "/contact" }, { label: "WhatsApp", href: `https://wa.me/${d.settings.whatsappE164.replace(/\D/g, "")}` }]);

  if (has(q, "availab", "book", "reserve", "free on", "confirm"))
    return reply("I can't see live availability and I can't confirm a booking. Send an enquiry with your dates and our team will check and confirm with you directly — an enquiry is not a confirmed booking.", [ENQUIRE, { label: "Plan a custom trip", href: "/plan" }]);

  // Vehicle by group size
  const n = q.match(/(\d{1,3})\s*(people|persons?|pax|passengers?|members?|seats?|adults?|guests?|of us)/i) ?? q.match(/\bfor\s+(\d{1,3})\b/i);
  if (n && (has(q, "vehicle", "bus", "van", "car", "traveller", "travel", "seat", "people", "persons", "pax", "passenger", "group", "members", "adults", "guests", "trip") )) {
    const need = Number(n[1]); const ok = d.vehicles.filter((v) => v.status === "active" && v.seats >= need).sort((a, b) => a.seats - b.seats);
    if (need < 1 || need > 200) return reply("Please tell me a group size between 1 and 200.");
    if (ok.length === 0) return reply(`For ${need} passengers we'd arrange more than one vehicle. Tell us your plan and the team will suggest a combination.`, [ENQUIRE]);
    const v = ok[0]; const price = money(v.startingPrice);
    return reply(`For ${need} people, the smallest vehicle that fits is the ${v.name} (${v.seats} seats)${price ? `, ${price}` : ""}. ${v.summary} Final cost depends on distance, days and season; the trip estimator gives an indicative figure, and our team confirms the actual quotation.`,
      [{ label: v.name, href: `/fleet/${v.slug}` }, { label: "Trip estimator", href: "/#estimator" }, ENQUIRE]);
  }

  if (has(q, "price", "cost", "rate", "charges", "budget", "how much", "cheap", "quote", "quotation", "estimate")) {
    const lines = [...d.vehicles.filter((v) => v.startingPrice && v.status === "active").slice(0, 4).map((v) => `${v.name} ${money(v.startingPrice)}`), ...d.packages.filter((p) => p.startingPrice).slice(0, 3).map((p) => `${p.title} ${money(p.startingPrice)}`)];
    return reply(`I can't give you a quotation — final prices depend on dates, distance and season, and the team confirms them. ${lines.length ? `Starting-from guides: ${lines.join("; ")}.` : ""} For an indicative number, try the trip estimator; for a real quote, send an enquiry.`, [{ label: "Trip estimator", href: "/#estimator" }, ENQUIRE]);
  }

  // Events
  const cat = d.categories.find((c) => tokens(c.name).some((w) => t.has(w)) || has(q, c.slug.replace(/-/g, " ")));
  if (cat) return reply(`${cat.name}: ${cat.summary} Services we can help arrange: ${cat.services.slice(0, 6).join(", ")}. Packages and pricing are tailored — send an enquiry with your date and guest count.`, [{ label: "Events", href: "/events" }, ENQUIRE]);
  if (has(q, "event", "wedding", "decor", "stage", "catering", "sadya", "party", "birthday", "reception", "engagement"))
    return reply(`We plan ${d.categories.map((c) => c.name.toLowerCase()).slice(0, 8).join(", ")} and more, including decoration, catering and guest transport.${d.tiers.length ? ` Planning tiers: ${d.tiers.map((x) => x.name).join(", ")}.` : ""}`, [{ label: "Events", href: "/events" }, ENQUIRE]);

  // Packages by destination/title words
  const scored = d.packages.map((p) => ({ p, s: tokens(`${p.title} ${p.locationLabel} ${p.categories.join(" ")}`).filter((w) => t.has(w) && w.length > 3).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
  if (scored.length) return reply(`Here's what we have: ${scored.map(({ p }) => `${p.title} (${p.days}D/${p.nights}N${p.startingPrice ? `, ${money(p.startingPrice)}` : ""})`).join("; ")}. Every itinerary can be customised.`, [...scored.map(({ p }) => ({ label: p.title, href: `/packages/${p.slug}` })), ENQUIRE]);
  if (has(q, "package", "tour", "trip", "itinerary", "honeymoon", "family", "holiday", "weekend", "destination", "kerala", "india"))
    return reply(`We have ${d.packages.length} published packages, e.g. ${d.packages.slice(0, 3).map((p) => p.title).join(", ")}. You can also build a custom itinerary.`, [{ label: "All packages", href: "/packages" }, { label: "Custom itinerary", href: "/plan" }]);
  if (has(q, "fleet", "vehicle", "bus", "traveller", "innova", "urbania", "taxi", "cab", "car"))
    return reply(`Our fleet: ${d.vehicles.filter((v) => v.status === "active").map((v) => `${v.name} (${v.seats})`).join(", ")}. Tell me your group size and I'll suggest one.`, [{ label: "Fleet", href: "/fleet" }]);

  // FAQ fallback by word overlap
  const best = d.faqs.map((f) => ({ f, s: tokens(`${f.q} ${f.a}`).filter((w) => t.has(w)).length })).sort((a, b) => b.s - a.s)[0];
  if (best && best.s >= 2) return reply(best.f.a, [ENQUIRE]);

  return reply("I'm not sure about that one, and I'd rather not guess. Our team can answer directly — send an enquiry or call us.", [ENQUIRE, { label: "Contact", href: "/contact" }]);
}
