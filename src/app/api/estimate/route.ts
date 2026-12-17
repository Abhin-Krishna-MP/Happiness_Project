import { NextResponse } from "next/server";
import { z } from "zod";
import { content } from "@/lib/content";
import { calculateEstimate } from "@/server/estimate";
import { clientIp, rateLimit } from "@/server/rate-limit";

const Body = z.object({
  destination: z.string().min(1).max(60),
  vehicle: z.string().min(1).max(60),
  days: z.coerce.number().int().min(1).max(30),
  passengers: z.coerce.number().int().min(1).max(60),
  roundTrip: z.boolean().default(true),
}).strict();

export async function POST(req: Request) {
  const rl = rateLimit(`estimate:${clientIp(req.headers)}`, 30);
  if (!rl.ok) return NextResponse.json({ ok: false, error: "Too many requests. Please try again in a minute." }, { status: 429 });

  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Please check the trip details." }, { status: 400 });

  const { destination: dSlug, vehicle: vSlug, days, passengers, roundTrip } = parsed.data;
  const [destination, vehicle, rules] = await Promise.all([content.getDestination(dSlug), content.getVehicle(vSlug), content.listPricingRules()]);
  const rule = rules.find((r) => r.vehicleSlug === vSlug);
  if (!destination || !vehicle) return NextResponse.json({ ok: false, error: "Unknown destination or vehicle." }, { status: 404 });
  if (!rule) return NextResponse.json({ ok: false, error: "Pricing for this vehicle is confirmed by our team. Please request a quotation." }, { status: 422 });

  const result = calculateEstimate({ destination, vehicle, rule, days, passengers, roundTrip });
  return NextResponse.json(result, { status: result.ok ? 200 : 422, headers: { "Cache-Control": "no-store" } });
}
