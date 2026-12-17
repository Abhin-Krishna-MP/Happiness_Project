"use client";
import { useRef, useState } from "react";

export type Submit = { status: "idle" | "sending" } | { status: "done"; ref: string } | { status: "error"; message: string; fields: Record<string, string> };

/** Posts to /api/enquiries. The idempotency key is created once per form so a double-click or retry cannot duplicate. */
export function useEnquiry() {
  const key = useRef<string>("");
  const [state, setState] = useState<Submit>({ status: "idle" });
  async function submit(body: Record<string, unknown>) {
    if (!key.current) key.current = (crypto.randomUUID?.() ?? `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "") .padEnd(16, "x");
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, idempotencyKey: key.current }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.ok) { setState({ status: "done", ref: j.ref }); key.current = ""; return; }
      setState({ status: "error", message: j.error ?? "Something went wrong. Please try again.", fields: j.fields ?? {} });
    } catch {
      setState({ status: "error", message: "We couldn't reach the server. Please check your connection, or call/WhatsApp us — nothing was submitted.", fields: {} });
    }
  }
  return { state, submit, reset: () => setState({ status: "idle" }) };
}
