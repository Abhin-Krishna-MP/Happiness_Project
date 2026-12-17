import { NextResponse } from "next/server";
import { z } from "zod";
import { answer } from "@/lib/assistant";
import { content } from "@/lib/content";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";
const Body = z.object({ message: z.string().trim().min(1).max(300) }).strict();

/** Read-only: answers from published content. Writes nothing, creates no enquiry, calls no external service. */
export async function POST(req: Request) {
  if (!rateLimit(`assistant:${clientIp(req.headers)}`, 30, 60_000).ok) return NextResponse.json({ error: "Too many messages. Please wait a minute." }, { status: 429 });
  if (Number(req.headers.get("content-length") ?? 0) > 2000) return NextResponse.json({ error: "Message too long." }, { status: 413 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Send a short message (1–300 characters)." }, { status: 400 });
  const [settings, packages, vehicles, tiers, categories, faqs] = await Promise.all([content.getSettings(), content.listPackages(), content.listVehicles(), content.listEventTiers(), content.listEventCategories(), content.listFaqs()]);
  return NextResponse.json(answer(parsed.data.message, { settings, packages, vehicles, tiers, categories, faqs }), { headers: { "Cache-Control": "no-store" } });
}
