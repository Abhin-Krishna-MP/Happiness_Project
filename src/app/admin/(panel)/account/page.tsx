import QRCode from "qrcode";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { openSecret } from "@/server/auth/secret-box";
import { mfaUri } from "@/server/auth/core";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { changePasswordAction, disableMfaAction, enableMfaAction, startMfaAction } from "./actions";

export const metadata = { title: "My account", robots: { index: false } };

export default async function Account() {
  const user = await requireUser();
  const row = await db().adminUser.findUniqueOrThrow({ where: { id: user.id } });
  const pending = !row.mfaEnabled && row.mfaSecret;
  const secret = pending ? openSecret(row.mfaSecret!) : null;
  const qr = pending ? await QRCode.toString(mfaUri(secret!, row.email), { type: "svg", margin: 1, width: 200 }) : null;
  return (<div className="max-w-2xl"><h1 className="font-display text-4xl text-navy">My account</h1><p className="text-sm text-navy/60">{row.name} · {row.email}</p>
    <section className="mt-5 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Two-factor authentication</h2>
      <p className="text-sm text-navy/70">{row.mfaEnabled ? "On. Sign-in asks for a 6-digit code from your authenticator app." : "Off. Recommended for everyone, especially owners and managers."}</p>
      {!row.mfaEnabled && !pending && <OpForm action={startMfaAction as never} submit="Set up two-factor" className="mt-3" />}
      {pending && qr && <div className="mt-3"><div className="inline-block rounded-xl border border-navy/10 bg-white p-2" dangerouslySetInnerHTML={{ __html: qr }} /><p className="mt-2 break-all text-xs text-navy/60">Can&rsquo;t scan? Enter this key manually: <code className="font-semibold">{secret}</code></p>
        <OpForm action={enableMfaAction} submit="Turn on" className="mt-3 flex flex-wrap items-end gap-2"><label className="text-xs font-semibold">6-digit code<input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete="one-time-code" className={`${fieldCls} mt-1 !w-36`} /></label></OpForm></div>}
      {row.mfaEnabled && <OpForm action={disableMfaAction} submit="Turn off" tone="ghost" className="mt-3 grid gap-2 sm:grid-cols-3"><label className="text-xs">Password<input type="password" name="password" required autoComplete="current-password" className={fieldCls} /></label><label className="text-xs">Current code<input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={fieldCls} /></label></OpForm>}
    </section>
    <section className="mt-4 rounded-2xl border border-navy/10 bg-white p-5"><h2 className="font-display text-2xl">Change password</h2>
      <OpForm action={changePasswordAction} submit="Change password" className="mt-3 grid gap-2 sm:grid-cols-3"><label className="text-xs">Current<input type="password" name="current" required autoComplete="current-password" className={fieldCls} /></label><label className="text-xs">New (12+ chars)<input type="password" name="next" required minLength={12} autoComplete="new-password" className={fieldCls} /></label><label className="text-xs">Repeat new<input type="password" name="again" required minLength={12} autoComplete="new-password" className={fieldCls} /></label></OpForm></section></div>);
}
