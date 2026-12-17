import { NextResponse } from "next/server";
import { createEnquiry } from "@/server/enquiries";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { enquirySchema } from "@/server/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  if (!rateLimit(`enquiry:${ip}`, 8, 10 * 60_000).ok) return NextResponse.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 20_000) return NextResponse.json({ ok: false, error: "Request too large." }, { status: 413 });

  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }

  // Honeypot: pretend success so bots learn nothing, but store nothing.
  const hp = typeof json === "object" && json ? (json as Record<string, unknown>).website : undefined;
  if (typeof hp === "string" && hp.length > 0) return NextResponse.json({ ok: true, ref: "HP-RECEIVED" });

  const parsed = enquirySchema.safeParse(json);
  if (!parsed.success) {
    const fields = Object.fromEntries(parsed.error.issues.map((i) => [i.path.join(".") || "form", i.message]));
    return NextResponse.json({ ok: false, error: "Please check the highlighted details.", fields }, { status: 400 });
  }
  try {
    const r = await createEnquiry(parsed.data);
    return NextResponse.json({ ok: true, ref: r.ref, duplicate: r.duplicate }, { status: r.duplicate ? 200 : 201 });
  } catch (e) {
    console.error("enquiry.create failed", e instanceof Error ? e.message : e); // never send internals to the client
    return NextResponse.json({ ok: false, error: "We couldn't save your enquiry just now. Please call or WhatsApp us — nothing was submitted." }, { status: 500 });
  }
}
