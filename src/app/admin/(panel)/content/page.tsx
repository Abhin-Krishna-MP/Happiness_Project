import { requirePermission } from "@/server/auth/session";
import { db } from "@/server/db";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { faqAction, heroExperienceAction, settingsAction, siteContentAction, testimonialAction } from "../content-actions";
import { imageAction } from "../media-actions";

export const metadata = { title: "Website Content, Hero & Settings", robots: { index: false } };

export default async function SiteContentAdminPage() {
  await requirePermission("settings.write");

  const [settings, heroExperiences, testimonials, faqs, overrides] = await Promise.all([
    db().businessSettings.findUnique({ where: { id: "main" } }),
    db().heroExperience.findMany({ orderBy: { sort: "asc" } }),
    db().testimonial.findMany({ orderBy: { sort: "asc" } }),
    db().faq.findMany({ orderBy: { sort: "asc" } }),
    db().siteContent.findMany({ orderBy: [{ section: "asc" }, { key: "asc" }] }),
  ]);

  return (
    <div className="max-w-5xl space-y-10">
      <div>
        <h1 className="font-display text-4xl text-navy">Website Content, Hero &amp; Settings</h1>
        <p className="text-sm text-navy/60">Manage contact details, social links, hero experiences, guest testimonials, FAQs, and translation overrides.</p>
      </div>

      {/* Contact & Business Settings */}
      {settings && (
        <section className="rounded-2xl border border-navy/10 bg-white p-5">
          <h2 className="font-display text-2xl">Contact Information &amp; Social Links</h2>
          <OpForm action={settingsAction} submit="Save contact settings" className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold">
              Company Name
              <input name="name" defaultValue={settings.name} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Tagline
              <input name="tagline" defaultValue={settings.tagline} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Email
              <input name="email" type="email" defaultValue={settings.email} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Phone Display
              <input name="phoneDisplay" defaultValue={settings.phoneDisplay} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Phone E.164
              <input name="phoneE164" defaultValue={settings.phoneE164} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              WhatsApp Number (digits/E.164)
              <input name="whatsappE164" defaultValue={settings.whatsappE164} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              City
              <input name="city" defaultValue={settings.city} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Region / State
              <input name="region" defaultValue={settings.region} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Country
              <input name="country" defaultValue={settings.country} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold sm:col-span-3">
              Street Address (leave blank until ready)
              <input name="streetAddress" defaultValue={settings.streetAddress ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Instagram URL
              <input name="instagramUrl" defaultValue={settings.instagramUrl ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Facebook URL
              <input name="facebookUrl" defaultValue={settings.facebookUrl ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              YouTube URL
              <input name="youtubeUrl" defaultValue={settings.youtubeUrl ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
          </OpForm>
        </section>
      )}

      {/* Hero Experiences */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl">Hero Experiences</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {heroExperiences.map((exp) => (
            <div key={exp.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4">
              <OpForm action={heroExperienceAction} hidden={{ id: exp.id }} submit="Save hero slide" className="space-y-2.5">
                <p className="font-display text-xl">{exp.title}</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold">
                    Title
                    <input name="title" defaultValue={exp.title} required className={`${fieldCls} mt-1 font-normal`} />
                  </label>
                  <label className="text-xs font-semibold">
                    Map Destination Slug
                    <input name="destinationSlug" defaultValue={exp.destinationSlug} required className={`${fieldCls} mt-1 font-normal`} />
                  </label>
                </div>
                <label className="block text-xs font-semibold">
                  Eyebrow
                  <input name="eyebrow" defaultValue={exp.eyebrow} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold">
                    Headline Start
                    <input name="headlineStart" defaultValue={exp.headlineStart} required className={`${fieldCls} mt-1 font-normal`} />
                  </label>
                  <label className="text-xs font-semibold">
                    Headline Italic
                    <input name="headlineItalic" defaultValue={exp.headlineItalic} required className={`${fieldCls} mt-1 font-normal`} />
                  </label>
                </div>
                <label className="block text-xs font-semibold">
                  Description
                  <textarea name="description" rows={2} defaultValue={exp.description} required className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold">
                    Primary CTA Label
                    <input name="primaryLabel" defaultValue={exp.primaryLabel} required className={`${fieldCls} mt-1 font-normal`} />
                  </label>
                  <label className="text-xs font-semibold">
                    Primary CTA Href
                    <input name="primaryHref" defaultValue={exp.primaryHref} required className={`${fieldCls} mt-1 font-normal`} />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" name="active" defaultChecked={exp.active} /> Active in switcher
                </label>
              </OpForm>
              <OpForm action={imageAction} hidden={{ kind: "heroExperience", id: exp.id, alt: exp.title }} submit="Upload backdrop" className="border-t border-navy/10 pt-2">
                <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="text-xs" />
              </OpForm>
            </div>
          ))}
          {heroExperiences.length === 0 && (
            <p className="text-sm text-navy/60">Run the database seed script to populate editable Hero Experience records.</p>
          )}
        </div>
      </section>

      {/* Testimonials */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl">Testimonials</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {testimonials.map((rev) => (
            <OpForm key={rev.id} action={testimonialAction} hidden={{ id: rev.id }} submit="Save review" className="space-y-2 rounded-2xl border border-navy/10 bg-white p-4">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold">
                  Customer Name
                  <input name="name" defaultValue={rev.name} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
                <label className="text-xs font-semibold">
                  Trip / Event Context
                  <input name="context" defaultValue={rev.context} required className={`${fieldCls} mt-1 font-normal`} />
                </label>
              </div>
              <label className="block text-xs font-semibold">
                Quote
                <textarea name="quote" rows={2} defaultValue={rev.quote} required className={`${fieldCls} mt-1 h-auto py-2 font-normal`} />
              </label>
              <div className="flex gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" name="published" defaultChecked={rev.published} /> Published
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" name="isDemo" defaultChecked={rev.isDemo} /> Demo placeholder
                </label>
              </div>
            </OpForm>
          ))}
          <OpForm action={testimonialAction} hidden={{ id: "new" }} submit="+ Add consented review" className="space-y-2 rounded-2xl border border-dashed border-navy/25 bg-white p-4">
            <p className="font-display text-xl">Add real customer review</p>
            <div className="grid grid-cols-2 gap-2">
              <input name="name" required placeholder="Customer name" className={`${fieldCls} font-normal`} />
              <input name="context" required placeholder="e.g. Munnar Family Tour" className={`${fieldCls} font-normal`} />
            </div>
            <textarea name="quote" rows={2} required placeholder="Authentic review quote…" className={`${fieldCls} h-auto py-2 font-normal`} />
            <label className="flex items-center gap-1.5 text-xs">
              <input type="checkbox" name="published" defaultChecked /> Publish immediately
            </label>
          </OpForm>
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl">FAQs</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {faqs.map((f) => (
            <OpForm key={f.id} action={faqAction} hidden={{ id: f.id }} submit="Save FAQ" className="space-y-2 rounded-2xl border border-navy/10 bg-white p-4">
              <input name="question" defaultValue={f.question} required className={`${fieldCls} font-semibold`} />
              <textarea name="answer" rows={2} defaultValue={f.answer} required className={`${fieldCls} h-auto py-2 font-normal`} />
            </OpForm>
          ))}
        </div>
      </section>

      {/* Translations & Website Copy */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="font-display text-2xl">Translations &amp; Website Copy Overrides</h2>
        <OpForm action={siteContentAction} submit="Save translation entry" className="mt-3 grid gap-3 sm:grid-cols-4">
          <input name="key" required placeholder="Key (e.g. hero.eyebrow)" className={`${fieldCls} font-normal`} />
          <select name="locale" defaultValue="en" className={`${fieldCls} font-normal`}>
            <option value="en">English (en)</option>
            <option value="ml">Malayalam (ml)</option>
            <option value="hi">Hindi (hi)</option>
          </select>
          <input name="section" defaultValue="general" className={`${fieldCls} font-normal`} />
          <input name="value" required placeholder="Translated text" className={`${fieldCls} font-normal`} />
        </OpForm>
        {overrides.length > 0 && (
          <ul className="mt-4 divide-y divide-navy/10 text-xs">
            {overrides.map((o) => (
              <li key={o.id} className="flex justify-between gap-4 py-2">
                <span>
                  <b>{o.key}</b> [{o.locale}]
                </span>
                <span className="text-navy/70">{o.value}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
