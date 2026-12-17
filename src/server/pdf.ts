import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { db, nullOrMissing, transaction } from "./db";
import { nextReference } from "./references";
import { fromPaise } from "@/lib/money";
import { OpsError } from "./bookings";
import { STATUS_LABEL } from "@/lib/booking-machine";

const EMERALD = rgb(0.027, 0.247, 0.22), NAVY = rgb(0.063, 0.106, 0.169), GOLD = rgb(0.776, 0.643, 0.416), GREY = rgb(0.4, 0.43, 0.47), LINE = rgb(0.86, 0.85, 0.8);
const W = 595.28, H = 841.89, M = 44;
const inr = (n: bigint) => `₹${fromPaise(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dt = (d?: Date | null, utc = false) => (d ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: utc ? "UTC" : "Asia/Kolkata" }) : "—");

class Doc {
  page!: PDFPage; y = 0;
  private constructor(readonly pdf: PDFDocument, readonly f: PDFFont, readonly b: PDFFont) {}
  static async create() {
    const pdf = await PDFDocument.create(); pdf.registerFontkit(fontkit);
    const dir = path.join(process.cwd(), "assets", "fonts");
    const [reg, bold] = await Promise.all([readFile(path.join(dir, "DejaVuSans.ttf")), readFile(path.join(dir, "DejaVuSans-Bold.ttf"))]);
    return new Doc(pdf, await pdf.embedFont(reg, { subset: true }), await pdf.embedFont(bold, { subset: true }));
  }
  async newPage(title: string, ref: string) {
    this.page = this.pdf.addPage([W, H]); const p = this.page;
    const logo = await this.pdf.embedPng(await readFile(path.join(process.cwd(), "public", "brand", "logo-full-800.png")));
    const h = 52, w = (logo.width / logo.height) * h; // keep the logo's own aspect ratio — never stretched
    p.drawImage(logo, { x: M, y: H - M - h, width: w, height: h });
    p.drawText(title.toUpperCase(), { x: W - M - this.b.widthOfTextAtSize(title.toUpperCase(), 17), y: H - M - 14, size: 17, font: this.b, color: EMERALD });
    p.drawText(ref, { x: W - M - this.f.widthOfTextAtSize(ref, 10), y: H - M - 32, size: 10, font: this.f, color: GREY });
    p.drawLine({ start: { x: M, y: H - M - h - 12 }, end: { x: W - M, y: H - M - h - 12 }, thickness: 1.5, color: GOLD });
    this.y = H - M - h - 34;
  }
  text(s: string, o: { x?: number; size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; maxW?: number; gap?: number } = {}) {
    const size = o.size ?? 10, font = o.bold ? this.b : this.f, x = o.x ?? M, maxW = o.maxW ?? W - M - x;
    for (const line of wrap(s, font, size, maxW)) { this.page.drawText(line, { x, y: this.y, size, font, color: o.color ?? NAVY }); this.y -= size + (o.gap ?? 4); }
  }
  kv(rows: [string, string][], x = M, labelW = 92) { for (const [k, v] of rows) { if (!v) continue; this.page.drawText(k, { x, y: this.y, size: 9, font: this.f, color: GREY }); const ys = this.y; this.text(v, { x: x + labelW, size: 10, maxW: 200 }); if (this.y === ys) this.y -= 14; } }
  rule() { this.page.drawLine({ start: { x: M, y: this.y }, end: { x: W - M, y: this.y }, thickness: 0.6, color: LINE }); this.y -= 14; }
  row(cols: string[], xs: number[], o: { bold?: boolean; right?: number[] } = {}) {
    for (let i = 0; i < cols.length; i++) { const font = o.bold ? this.b : this.f; const w = font.widthOfTextAtSize(cols[i], 10); const x = o.right?.includes(i) ? xs[i] - w : xs[i]; this.page.drawText(cols[i], { x, y: this.y, size: 10, font, color: NAVY }); }
    this.y -= 18;
  }
  footer(lines: string[], s: { name: string; phoneDisplay: string; email: string; city: string; region: string; streetAddress: string | null }) {
    const wrapped = lines.flatMap((l) => wrap(l, this.f, 8, W - 2 * M));
    let y = 56 + wrapped.length * 11; // anchored above the rule, however many lines the notes wrap to
    for (const w of wrapped) { this.page.drawText(w, { x: M, y, size: 8, font: this.f, color: GREY }); y -= 11; }
    this.page.drawLine({ start: { x: M, y: 46 }, end: { x: W - M, y: 46 }, thickness: 0.6, color: LINE });
    const addr = [s.streetAddress, s.city, s.region].filter(Boolean).join(", ");
    this.page.drawText(`${s.name} · ${addr} · ${s.phoneDisplay} · ${s.email}`, { x: M, y: 32, size: 8, font: this.f, color: EMERALD });
  }
}
function wrap(s: string, font: PDFFont, size: number, maxW: number): string[] {
  const out: string[] = [];
  for (const para of s.split("\n")) { let line = ""; for (const word of para.split(/\s+/)) { const t = line ? `${line} ${word}` : word; if (font.widthOfTextAtSize(t, size) <= maxW) line = t; else { if (line) out.push(line); line = word; } } out.push(line); }
  return out;
}

async function load(bookingId: string) {
  const [b, s] = await Promise.all([
    db().booking.findUnique({ where: { id: bookingId }, include: { enquiry: { include: { customer: true } }, payments: { where: nullOrMissing("voidedAt"), orderBy: { createdAt: "asc" } }, assignments: { where: nullOrMissing("releasedAt"), include: { vehicle: true, driver: true } } } }),
    db().businessSettings.findUniqueOrThrow({ where: { id: "main" } }),
  ]);
  if (!b) throw new OpsError("Booking not found", "not_found");
  return { b, s, e: b.enquiry, c: b.enquiry.customer };
}
const tripLine = (e: { pickup: string | null; destination: string | null; packageSlug: string | null; eventCategory: string | null; startDate: Date | null; endDate: Date | null }) =>
  [e.packageSlug ? `Package: ${e.packageSlug}` : null, e.eventCategory ? `Event: ${e.eventCategory}` : null, e.pickup && e.destination ? `${e.pickup} → ${e.destination}` : null, e.startDate ? `${dt(e.startDate, true)}${e.endDate ? ` – ${dt(e.endDate, true)}` : ""}` : null].filter(Boolean).join("  ·  ") || "Trip details as discussed";

export async function quotationPdf(bookingId: string) {
  const { b, s, e, c } = await load(bookingId);
  if (b.quotedPaise == null) throw new OpsError("Set the quoted amount before generating a quotation.");
  const d = await Doc.create(); await d.newPage("Quotation", b.ref);
  d.kv([["Prepared for", c.name], ["Phone", c.phone], ["Date", dt(new Date())], ["Enquiry ref", e.ref]]); d.y -= 6; d.rule();
  d.text("Trip details", { bold: true, size: 11 }); d.text(tripLine(e), { gap: 6 }); if (e.passengers) d.text(`Passengers: ${e.passengers}`); const v = b.assignments[0]?.vehicle; if (v) d.text(`Vehicle: ${v.name} (${v.seats} seats)`); d.y -= 8; d.rule();
  const xs = [M, W - M]; d.row(["Description", "Amount"], xs, { bold: true, right: [1] });
  d.row([b.quoteNote?.split("\n")[0] || "Transport / services as discussed", inr(b.quotedPaise)], xs, { right: [1] });
  d.rule(); d.row(["Total quoted", inr(b.quotedPaise)], xs, { bold: true, right: [1] });
  if (b.advancePaise) d.row(["Advance requested to confirm", inr(b.advancePaise)], xs, { right: [1] });
  d.footer(["This is a quotation, not a confirmed booking. A booking is confirmed only when Happiness Projects confirms it to you directly after the advance is received.", "Payments are accepted directly (cash, UPI or bank transfer) — we never ask you to pay through a link. Amounts are in Indian Rupees; tolls, parking and permits are as agreed in writing unless stated."], s);
  return d.pdf.save();
}

export async function invoicePdf(bookingId: string) {
  const { b, s, e, c } = await load(bookingId);
  if (b.quotedPaise == null) throw new OpsError("Set the quoted amount before generating an invoice.");
  const invoiceNo = b.invoiceNo ?? await transaction(async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({ where: { id: b.id }, select: { invoiceNo: true } });
    if (booking.invoiceNo) return booking.invoiceNo;
    const ref = await nextReference(tx, "invoice");
    await tx.booking.update({ where: { id: b.id }, data: { invoiceNo: ref } });
    return ref;
  }, true);
  const paid = b.payments.reduce((total, p) => total + p.amountPaise, 0n);
  const balance = b.quotedPaise > paid ? b.quotedPaise - paid : 0n;
  const d = await Doc.create(); await d.newPage("Invoice", invoiceNo);
  d.kv([["Billed to", c.name], ["Phone", c.phone], ["Invoice date", dt(new Date())], ["Booking", b.ref]]); d.y -= 6; d.rule();
  d.text(tripLine(e), { gap: 8 }); d.rule(); const xs = [M, W - M]; d.row(["Description", "Amount"], xs, { bold: true, right: [1] });
  d.row([b.quoteNote?.split("\n")[0] || "Transport / services as agreed", inr(b.quotedPaise)], xs, { right: [1] }); d.rule();
  d.row(["Total", inr(b.quotedPaise)], xs, { bold: true, right: [1] });
  for (const p of b.payments) d.row([`Received ${dt(p.receivedOn, true)} · ${p.method.replace("_", " ").toLowerCase()} · ${p.receiptNo}`, `− ${inr(p.amountPaise)}`], xs, { right: [1] });
  d.rule(); d.row(["Balance due", inr(balance)], xs, { bold: true, right: [1] });
  d.footer(["Payments are recorded by Happiness Projects staff when received directly. This invoice does not include tax registration details; add them in Settings if your business is GST-registered."], s);
  return d.pdf.save();
}

export async function receiptPdf(paymentId: string) {
  const p = await db().payment.findUnique({ where: { id: paymentId }, include: { booking: { include: { enquiry: { include: { customer: true } } } } } });
  if (!p) throw new OpsError("Payment not found", "not_found");
  const s = await db().businessSettings.findUniqueOrThrow({ where: { id: "main" } });
  const others = await db().payment.aggregate({ where: { bookingId: p.bookingId, ...nullOrMissing("voidedAt") }, _sum: { amountPaise: true } });
  const d = await Doc.create(); await d.newPage("Payment receipt", p.receiptNo);
  if (p.voidedAt) { d.text(`VOID — ${p.voidReason ?? ""}`, { bold: true, size: 14, color: rgb(0.8, 0.2, 0.15) }); d.y -= 6; }
  d.kv([["Received from", p.booking.enquiry.customer.name], ["Booking", p.booking.ref], ["Date received", dt(p.receivedOn, true)], ["Method", p.method.replace("_", " ").toLowerCase()], ["Reference", p.reference ?? ""]]); d.y -= 6; d.rule();
  d.text(`Amount received: ${inr(p.amountPaise)}`, { bold: true, size: 15, color: EMERALD, gap: 10 });
  const received = others._sum.amountPaise ?? 0n;
  if (p.booking.quotedPaise != null) d.text(`Total booking value ${inr(p.booking.quotedPaise)} · received to date ${inr(received)} · balance ${inr(p.booking.quotedPaise - received)}`, { size: 9, color: GREY });
  d.footer(["Thank you. This receipt acknowledges a payment recorded by Happiness Projects staff."], s);
  return d.pdf.save();
}

export async function dutySlipPdf(bookingId: string) {
  const { b, s, e, c } = await load(bookingId);
  const a = b.assignments[0]; if (!a) throw new OpsError("Assign a vehicle before generating a duty slip.");
  const d = await Doc.create(); await d.newPage("Duty slip", b.ref);
  d.kv([["Vehicle", `${a.vehicle.name}${a.vehicle.registration ? ` (${a.vehicle.registration})` : ""}`], ["Driver", a.driver ? `${a.driver.name} · ${a.driver.phone}` : "To be assigned"], ["Duty period", `${dt(a.startAt)} – ${dt(new Date(a.endAt.getTime() - 1))}`], ["Passenger", `${c.name} · ${c.phone}`], ["Passengers", String(e.passengers ?? "—")], ["Pickup", e.pickup ?? "—"], ["Pickup time", e.pickupTime ?? "—"], ["Destination", e.destination ?? "—"], ["Status", STATUS_LABEL[b.status]]]); d.y -= 10; d.rule();
  d.text("To be filled by driver", { bold: true, size: 11, gap: 10 });
  for (const l of ["Start odometer (km): ____________", "End odometer (km): ____________", "Start time: ____________   End time: ____________", "Tolls / parking (₹): ____________", "Remarks: ______________________________________________", "Passenger signature: ____________________"]) { d.text(l, { gap: 14 }); }
  d.footer(["Internal document — not an invoice. Drive safely and keep this slip with the vehicle."], s);
  return d.pdf.save();
}
