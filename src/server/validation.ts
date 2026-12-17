import { z } from "zod";

/** Normalise Indian mobile numbers to E.164. Accepts 10 digits, 0/91/+91 prefixes, spaces, dashes. */
export function normalisePhone(raw: string): string | null {
  const d = raw.replace(/[\s\-().]/g, "");
  const m = d.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : null;
}

const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) => text(max).optional().transform((v) => (v ? v : undefined));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").optional().or(z.literal("").transform(() => undefined));

const contact = {
  name: text(80).min(2, "Please enter your name"),
  phone: z.string().trim().transform((v, ctx) => {
    const p = normalisePhone(v);
    if (!p) { ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit mobile number" }); return z.NEVER; }
    return p;
  }),
  email: z.string().trim().max(120).email("Enter a valid email").optional().or(z.literal("").transform(() => undefined)),
  message: optText(1500),
  /** Anti-spam honeypot — real users never fill this in. */
  website: z.string().max(0).optional(),
  idempotencyKey: z.string().min(16).max(64).regex(/^[A-Za-z0-9_-]+$/),
};

export const tourEnquiry = z.object({ kind: z.literal("TOUR"), ...contact, packageSlug: text(80).min(1), startDate: date, passengers: z.coerce.number().int().min(1).max(200).optional() }).strict();
export const vehicleEnquiry = z.object({
  kind: z.literal("VEHICLE"), ...contact, vehicleSlug: optText(80), pickup: text(120).min(2), destination: text(120).min(2),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: date, pickupTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("").transform(() => undefined)),
  passengers: z.coerce.number().int().min(1).max(200), tripType: optText(40),
  estimateTotal: z.coerce.number().min(0).max(10_000_000).optional(),
}).strict();
export const eventEnquiry = z.object({
  kind: z.literal("EVENT"), ...contact, eventCategory: text(80).min(1), startDate: date, eventLocation: optText(160),
  guests: z.coerce.number().int().min(1).max(20000).optional(), budgetRange: optText(60),
  transportAddOns: z.array(z.enum(["bridal-car", "guest-shuttle", "traveller", "urbania", "bus"])).max(5).default([]),
}).strict();
export const itineraryEnquiry = z.object({
  kind: z.literal("ITINERARY"), ...contact, vehicleSlug: optText(80), startDate: date, passengers: z.coerce.number().int().min(1).max(200).optional(),
  stops: z.array(z.object({ place: text(80).min(2), nights: z.coerce.number().int().min(0).max(30).default(1), notes: optText(300) })).min(1).max(20),
}).strict();

export const enquirySchema = z.discriminatedUnion("kind", [tourEnquiry, vehicleEnquiry, eventEnquiry, itineraryEnquiry]);
export type EnquiryInput = z.infer<typeof enquirySchema>;
