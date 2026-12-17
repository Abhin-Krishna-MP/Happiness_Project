import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { can } from "@/lib/permissions";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { packageAction, packageDaysAction, packageDeleteAction } from "../../content-actions";
import { imageAction } from "../../media-actions";

export const metadata = { title: "Edit package", robots: { index: false } };

export default async function PackageEditor({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("packages.read");
  const { id } = await params;
  const isNew = id === "new";
  const write = can(user.role, "packages.write");
  if (isNew && !write) notFound();

  const p = isNew
    ? null
    : await db().tourPackage.findFirst({
        where: { id, ...nullOrMissing("deletedAt") },
        include: { itinerary: { orderBy: { day: "asc" } } },
      });
  if (!isNew && !p) notFound();

  const L = (a?: string[]) => (a ?? []).join("\n");
  const T = ({ name, label, def, rows = 3, max }: { name: string; label: string; def?: string; rows?: number; max?: number }) => (
    <label className="block text-xs font-semibold">
      {label}
      <textarea name={name} rows={rows} maxLength={max} defaultValue={def} disabled={!write} className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />
    </label>
  );
  const I = ({ name, label, def, type = "text", ...r }: { name: string; label: string; def?: string | number; type?: string } & Record<string, unknown>) => (
    <label className="block text-xs font-semibold">
      {label}
      <input name={name} type={type} defaultValue={def} disabled={!write} className={`${fieldCls} mt-1 font-normal`} {...r} />
    </label>
  );

  const daysText = (p?.itinerary ?? []).map((d) => `${d.title} | ${d.description}`).join("\n");

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href="/admin/packages" className="text-sm font-semibold text-emerald">
          ← Packages
        </Link>
        <h1 className="mt-2 font-display text-4xl text-navy">{isNew ? "New package" : p!.title}</h1>
      </div>

      <OpForm action={packageAction} hidden={{ id }} submit={isNew ? "Create package" : "Save changes"} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <I name="title" label="Title" def={p?.title} required minLength={3} />
          <I name="slug" label="URL slug" def={p?.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <I name="locationLabel" label="Location label" def={p?.locationLabel} required />
          <I name="days" label="Days" type="number" def={p?.days ?? 3} min={1} max={60} required />
          <I name="nights" label="Nights" type="number" def={p?.nights ?? 2} min={0} max={60} required />
        </div>
        <T name="overview" label="Overview" def={p?.overview} rows={4} max={3000} />
        <div className="grid gap-3 sm:grid-cols-3">
          <T name="highlights" label="Highlights (one per line)" def={L(p?.highlights)} rows={5} />
          <T name="inclusions" label="Inclusions (one per line)" def={L(p?.inclusions)} rows={5} />
          <T name="exclusions" label="Exclusions (one per line)" def={L(p?.exclusions)} rows={5} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <I name="categories" label="Categories (comma separated)" def={p?.categories.join(", ")} />
          <I name="startingPrice" label="Starting price ₹ (optional)" def={p?.startingPrice ? Number(p.startingPrice) : ""} inputMode="numeric" />
          <label className="block text-xs font-semibold">
            Status
            <select name="status" defaultValue={p?.status ?? "DRAFT"} disabled={!write} className={`${fieldCls} mt-1`}>
              <option value="DRAFT">Draft (hidden)</option>
              <option value="PUBLISHED">Published (live)</option>
              <option value="ARCHIVED">Archived (hidden)</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="illustrative" defaultChecked={p?.priceIsIllustrative ?? true} disabled={!write} />
            Price is illustrative / indicative
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="featured" defaultChecked={p?.featured} disabled={!write} />
            Featured on homepage
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <I name="seoTitle" label="SEO title (≤70)" def={p?.seoTitle ?? ""} maxLength={70} />
          <I name="seoDescription" label="SEO description (≤170)" def={p?.seoDescription ?? ""} maxLength={170} />
        </div>
        {!write && <p className="text-sm text-navy/60">View only.</p>}
      </OpForm>

      {!isNew && (
        <section className="rounded-2xl border border-navy/10 bg-white p-5">
          <h2 className="font-display text-2xl">Day-by-day visual itinerary</h2>
          <p className="mt-1 text-xs text-navy/60">One day per line, formatted as: Title | Description</p>
          <OpForm action={packageDaysAction} hidden={{ packageId: id }} submit="Save itinerary days" className="mt-3 space-y-3">
            <textarea name="daysText" rows={6} defaultValue={daysText} disabled={!write} className={`${fieldCls} h-auto py-2 font-normal`} />
          </OpForm>
        </section>
      )}

      {!isNew && write && (
        <section className="rounded-2xl border border-navy/10 bg-white p-5">
          <h2 className="font-display text-2xl">Photo</h2>
          {p!.imageSrc && (
            <p className="mt-1 text-xs text-navy/60">
              Current: {p!.imageSrc.startsWith("/media/") ? "uploaded photo" : p!.imageCreditName ? `Unsplash — ${p!.imageCreditName}` : "placeholder"}
            </p>
          )}
          <OpForm action={imageAction} hidden={{ kind: "package", id }} submit="Upload photo" className="mt-3 grid gap-2 sm:grid-cols-3">
            <label className="text-xs sm:col-span-2">
              Image (JPG, PNG or WebP, max 3 MB)
              <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className={fieldCls} />
            </label>
            <label className="text-xs">
              Describe the photo (alt text)
              <input name="alt" required minLength={3} maxLength={140} defaultValue={p!.imageAlt} className={fieldCls} />
            </label>
          </OpForm>
          <p className="mt-2 text-xs text-navy/50">Only upload photos you own or are licensed to use.</p>
        </section>
      )}

      {!isNew && write && <OpForm action={packageDeleteAction} hidden={{ id }} submit="Delete package (recoverable)" tone="danger" />}
    </div>
  );
}
