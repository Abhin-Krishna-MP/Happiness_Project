import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDate, fmtDateTime, maskPhone } from "@/lib/format";
import { can } from "@/lib/permissions";
import { whatsappLink } from "@/lib/whatsapp";
import { fillTemplate } from "@/lib/templates";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { convertAction, enquiryNoteAction, enquiryStatusAction } from "../../ops-actions";
import { enquiryTrashAction } from "../../crm-actions";

export const metadata = { title: "Enquiry", robots: { index: false } };

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("enquiries.read");
  const { id } = await params;
  const e = await db().enquiry.findFirst({ where: { id, ...nullOrMissing("deletedAt") }, include: { customer: true, booking: true, notes: { orderBy: { createdAt: "desc" } }, itinerary: { include: { stops: { orderBy: { position: "asc" } } } } } });
  if (!e) notFound();
  const templates = can(user.role, "customers.contact") ? await db().messageTemplate.findMany({ orderBy: { name: "asc" } }) : [];
  const contact = can(user.role, "customers.contact"); const write = can(user.role, "enquiries.write");
  const rows: [string, string | number | null | undefined][] = [
    ["Type", e.kind], ["Package", e.packageSlug], ["Vehicle", e.vehicleSlug], ["Pickup", e.pickup], ["Destination", e.destination],
    ["Start", e.startDate ? fmtDate(e.startDate, true) : null], ["End", e.endDate ? fmtDate(e.endDate, true) : null], ["Pickup time", e.pickupTime], ["Passengers", e.passengers], ["Trip type", e.tripType],
    ["Event", e.eventCategory], ["Event location", e.eventLocation], ["Guests", e.guests], ["Budget", e.budgetRange], ["Transport add-ons", e.transportAddOns.join(", ") || null],
    ["Indicative estimate shown to customer", e.estimateTotal ? `₹${Number(e.estimateTotal).toLocaleString("en-IN")} (indicative only)` : null], ["Source", e.source],
  ];
  return (
    <div className="max-w-4xl">
      <Link href="/admin/enquiries" className="text-sm font-semibold text-emerald">← Enquiries</Link>
      <h1 className="mt-2 font-display text-4xl text-navy">{e.ref} <span className="ml-2 align-middle rounded-full bg-emerald/10 px-3 py-1 font-sans text-xs font-bold text-emerald">{e.status}</span></h1>
      <p className="text-sm text-navy/60">Received {fmtDateTime(e.createdAt)} · this is an enquiry, not a confirmed booking</p>

      <section className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Customer</h2>
          <p className="mt-2 font-semibold">{e.customer.name}</p>
          <p className="text-sm">{contact ? e.customer.phone : maskPhone(e.customer.phone)}</p>{contact && e.customer.email && <p className="text-sm">{e.customer.email}</p>}
          {contact && templates.length > 0 && <div className="mt-3"><p className="text-xs font-semibold text-navy/60">Send a template on WhatsApp</p><div className="mt-1 flex flex-wrap gap-1.5">{templates.map((t) => <a key={t.id} target="_blank" rel="noopener noreferrer" className="rounded-full border border-emerald/30 px-2.5 py-1 text-xs font-semibold text-emerald hover:bg-emerald/10" href={whatsappLink(e.customer.phone, fillTemplate(t.body, { name: e.customer.name, ref: e.ref }))}>{t.name}</a>)}</div></div>}
          {contact && <a className="mt-3 inline-block text-sm font-semibold text-emerald hover:underline" target="_blank" rel="noopener noreferrer" href={whatsappLink(e.customer.phone, `Hello ${e.customer.name}, this is Happiness Projects about your enquiry ${e.ref}.`)}>Reply on WhatsApp →</a>}
        </div>
        <div className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Details</h2>
          <dl className="mt-2 grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-sm">{rows.filter(([, v]) => v != null && v !== "").map(([k, v]) => (<div key={k} className="contents"><dt className="text-navy/60">{k}</dt><dd className="font-medium">{v}</dd></div>))}</dl>
          {e.message && <p className="mt-3 rounded-lg bg-ivory p-3 text-sm">“{e.message}”</p>}
        </div>
      </section>

      {e.itinerary && <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Custom itinerary</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{e.itinerary.stops.map((s) => <li key={s.id}><b>{s.place}</b> · {s.nights} night{s.nights > 1 ? "s" : ""}{s.notes ? ` — ${s.notes}` : ""}</li>)}</ol></section>}

      {write && <section className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Workflow</h2>
          {!e.booking && <OpForm action={enquiryTrashAction} hidden={{ id: e.id }} submit="Move to recycle bin" tone="ghost" className="mt-4 border-t border-navy/10 pt-4" />}
          {e.booking ? <p className="mt-2 text-sm">Booking <Link className="font-semibold text-emerald" href={`/admin/bookings/${e.booking.id}`}>{e.booking.ref}</Link> exists for this enquiry.</p> : (<>
            <OpForm action={enquiryStatusAction} hidden={{ id: e.id }} submit="Update status" className="mt-3 flex flex-wrap items-start gap-2">
              <select name="status" defaultValue={e.status === "CONVERTED" ? "NEW" : e.status} aria-label="Enquiry status" className={`${fieldCls} !w-44`}>{["NEW", "CONTACTED", "INTERESTED", "LOST"].map((s) => <option key={s}>{s}</option>)}</select></OpForm>
            {can(user.role, "bookings.write") && <OpForm action={convertAction} hidden={{ id: e.id }} submit="Convert to booking record" className="mt-4 border-t border-navy/10 pt-4"><p className="mb-2 text-xs text-navy/60">Creates a booking in “New”. Nothing is confirmed or reserved until you move it forward and assign a vehicle.</p></OpForm>}</>)}
        </div>
        <div className="rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Internal notes</h2>
          <OpForm action={enquiryNoteAction} hidden={{ id: e.id }} submit="Add note" className="mt-2"><textarea name="body" required maxLength={2000} rows={2} aria-label="Note" className={`${fieldCls} mb-2 h-auto py-2`} /></OpForm>
          <ul className="mt-3 space-y-2 text-sm">{e.notes.map((n) => <li key={n.id} className="rounded-lg bg-ivory p-2.5">{n.body}<span className="block text-xs text-navy/50">{fmtDateTime(n.createdAt)}</span></li>)}{e.notes.length === 0 && <li className="text-navy/50">No notes yet.</li>}</ul>
        </div>
      </section>}
    </div>
  );
}
