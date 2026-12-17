import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { z } from "zod";
import { content } from "@/lib/content";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

const Body = z
  .object({
    title: z.string().trim().min(2).max(120),
    subtitle: z.string().trim().max(160).optional(),
    days: z
      .array(
        z.object({
          day: z.coerce.number().int().min(1).max(60),
          title: z.string().trim().min(1).max(140),
          description: z.string().trim().max(1000).default(""),
        }),
      )
      .min(1)
      .max(60),
    inclusions: z.array(z.string().trim().max(160)).max(20).default([]),
    exclusions: z.array(z.string().trim().max(160)).max(20).default([]),
  })
  .strict();

function wrapText(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxW) {
        line = candidate;
      } else {
        if (line) out.push(line);
        line = word;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

const FOREST = rgb(0.035, 0.173, 0.145);
const INK = rgb(0.09, 0.165, 0.145);
const GOLD = rgb(0.839, 0.718, 0.478);
const MUTED = rgb(0.35, 0.42, 0.4);
const W = 595.28;
const H = 841.89;
const M = 44;

export async function POST(req: Request) {
  if (!rateLimit(`itinerary-pdf:${clientIp(req.headers)}`, 20, 60_000).ok) {
    return NextResponse.json({ error: "Too many PDF requests. Please wait a minute." }, { status: 429 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid itinerary payload." }, { status: 400 });
  }

  const settings = await content.getSettings();
  const data = parsed.data;

  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fontDir = path.join(process.cwd(), "assets", "fonts");
  const [regBuf, boldBuf, logoBuf] = await Promise.all([
    readFile(path.join(fontDir, "DejaVuSans.ttf")),
    readFile(path.join(fontDir, "DejaVuSans-Bold.ttf")),
    readFile(path.join(process.cwd(), "public", "brand", "logo-full-800.png")),
  ]);
  const fontReg = await pdf.embedFont(regBuf, { subset: true });
  const fontBold = await pdf.embedFont(boldBuf, { subset: true });
  const logo = await pdf.embedPng(logoBuf);

  let page = pdf.addPage([W, H]);
  const logoH = 48;
  const logoW = (logo.width / logo.height) * logoH;
  page.drawImage(logo, { x: M, y: H - M - logoH, width: logoW, height: logoH });

  const hdr = "ITINERARY SUMMARY";
  page.drawText(hdr, {
    x: W - M - fontBold.widthOfTextAtSize(hdr, 14),
    y: H - M - 16,
    size: 14,
    font: fontBold,
    color: FOREST,
  });
  page.drawText("Indicative route · Customizable on enquiry", {
    x: W - M - fontReg.widthOfTextAtSize("Indicative route · Customizable on enquiry", 8.5),
    y: H - M - 31,
    size: 8.5,
    font: fontReg,
    color: MUTED,
  });
  page.drawLine({ start: { x: M, y: H - M - logoH - 10 }, end: { x: W - M, y: H - M - logoH - 10 }, thickness: 1.4, color: GOLD });

  let y = H - M - logoH - 34;

  const ensureSpace = (needed: number) => {
    if (y - needed > 72) return;
    page = pdf.addPage([W, H]);
    y = H - M;
  };

  for (const line of wrapText(data.title, fontBold, 18, W - 2 * M)) {
    page.drawText(line, { x: M, y, size: 18, font: fontBold, color: INK });
    y -= 22;
  }
  if (data.subtitle) {
    for (const line of wrapText(data.subtitle, fontReg, 10, W - 2 * M)) {
      page.drawText(line, { x: M, y, size: 10, font: fontReg, color: MUTED });
      y -= 14;
    }
  }
  y -= 10;

  for (const item of data.days) {
    const titleLines = wrapText(`Day ${String(item.day).padStart(2, "0")} — ${item.title}`, fontBold, 11, W - 2 * M);
    const descLines = item.description ? wrapText(item.description, fontReg, 9.5, W - 2 * M - 14) : [];
    ensureSpace(titleLines.length * 15 + descLines.length * 13 + 14);

    for (const line of titleLines) {
      page.drawText(line, { x: M, y, size: 11, font: fontBold, color: FOREST });
      y -= 15;
    }
    for (const line of descLines) {
      page.drawText(line, { x: M + 14, y, size: 9.5, font: fontReg, color: INK });
      y -= 13;
    }
    y -= 8;
  }

  if (data.inclusions.length > 0) {
    ensureSpace(40 + data.inclusions.length * 13);
    y -= 6;
    page.drawText("Typical Inclusions", { x: M, y, size: 11, font: fontBold, color: FOREST });
    y -= 16;
    for (const inc of data.inclusions) {
      for (const line of wrapText(`• ${inc}`, fontReg, 9.5, W - 2 * M)) {
        page.drawText(line, { x: M + 6, y, size: 9.5, font: fontReg, color: INK });
        y -= 13;
      }
    }
  }

  if (data.exclusions.length > 0) {
    ensureSpace(40 + data.exclusions.length * 13);
    y -= 6;
    page.drawText("Exclusions", { x: M, y, size: 11, font: fontBold, color: FOREST });
    y -= 16;
    for (const exc of data.exclusions) {
      for (const line of wrapText(`• ${exc}`, fontReg, 9.5, W - 2 * M)) {
        page.drawText(line, { x: M + 6, y, size: 9.5, font: fontReg, color: MUTED });
        y -= 13;
      }
    }
  }

  // Footer on last page
  page.drawLine({ start: { x: M, y: 52 }, end: { x: W - M, y: 52 }, thickness: 0.7, color: GOLD });
  page.drawText(
    "This itinerary summary is customizable and not a confirmed booking or final quotation. Final pricing & availability are confirmed by our team.",
    { x: M, y: 38, size: 7.5, font: fontReg, color: MUTED },
  );
  page.drawText(`${settings.name} · ${settings.city}, ${settings.region} · ${settings.phoneDisplay} · ${settings.email}`, {
    x: M,
    y: 26,
    size: 8,
    font: fontBold,
    color: FOREST,
  });

  const bytes = await pdf.save();
  const safeName = data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "itinerary";

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeName}-itinerary.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
