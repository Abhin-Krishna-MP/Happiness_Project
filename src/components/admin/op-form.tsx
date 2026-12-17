"use client";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import type { OpState } from "@/app/admin/(panel)/ops-actions";

/** Wraps a server action with pending, error and success states. Hidden fields carry ids. */
export function OpForm({ action, hidden, children, submit, className = "", tone = "primary" }: {
  action: (s: OpState, fd: FormData) => Promise<OpState>; hidden?: Record<string, string>; children?: React.ReactNode; submit: string; className?: string; tone?: "primary" | "ghost" | "danger";
}) {
  // Submitted manually (not via the form `action` prop) because React 19 resets uncontrolled fields after an action,
  // which would wipe what the user typed whenever the server returns a validation error.
  const [s, setS] = useState<OpState>({});
  const [pending, start] = useTransition();
  const run = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const fd = new FormData(e.currentTarget); setS({});
    for (const v of fd.values()) if (v instanceof File && v.size > 3 * 1024 * 1024) { setS({ error: `“${v.name}” is larger than 3 MB. Please resize or compress it.` }); return; }
    start(async () => { try { setS(await action({}, fd)); } catch { setS({ error: "The request failed (network problem or file too large). Nothing was changed — please try again." }); } });
  };
  const btn = tone === "primary" ? "btn-primary" : tone === "danger" ? "btn bg-coral text-white hover:bg-coral-600" : "btn-ghost";
  return (
    <form onSubmit={run} className={className}>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <button disabled={pending} className={`${btn} !h-10 !px-4 text-sm disabled:opacity-60`}>{pending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}{submit}</button>
      {s.error && <p role="alert" className="mt-2 rounded-lg bg-coral-100 p-2.5 text-sm font-semibold text-coral-600">{s.error}</p>}
      {s.ok && !s.error && <p role="status" className="mt-2 text-sm font-semibold text-emerald">{s.ok}</p>}
    </form>
  );
}
export const fieldCls = "h-10 w-full rounded-lg border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-emerald focus:ring-2 focus:ring-emerald/20";
