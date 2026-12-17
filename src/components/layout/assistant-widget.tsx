"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, X } from "lucide-react";

interface Reply { text: string; links: { label: string; href: string }[]; suggestions: string[] }
interface Msg { from: "bot" | "me"; text: string; links?: Reply["links"] }
const START: Msg = { from: "bot", text: "Hi! I'm the Travel Assistant. Ask about tours, vehicles or events. I can't check live availability or confirm bookings — our team does that after your enquiry." };

export function AssistantWidget() {
  const [open, setOpen] = useState(false); const [msgs, setMsgs] = useState<Msg[]>([START]); const [text, setText] = useState(""); const [busy, setBusy] = useState(false);
  const [chips, setChips] = useState<string[]>(["Which vehicle for 12 people?", "Munnar packages", "Do you arrange weddings?", "How do I enquire?"]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, open]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);

  async function send(m: string) {
    const message = m.trim(); if (!message || busy) return; setText(""); setBusy(true); setMsgs((x) => [...x, { from: "me", text: message }]);
    try {
      const r = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "failed");
      setMsgs((x) => [...x, { from: "bot", text: j.text, links: j.links }]); setChips(j.suggestions ?? []);
    } catch (e) { setMsgs((x) => [...x, { from: "bot", text: e instanceof Error && e.message !== "failed" ? e.message : "Sorry, I couldn't answer just now. Please call or WhatsApp us." }]); }
    finally { setBusy(false); }
  }
  return (
    <>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="assistant-panel" aria-label={open ? "Close Travel Assistant" : "Open Travel Assistant"}
        className="fixed bottom-4 left-4 z-40 flex h-14 items-center gap-2 rounded-full bg-emerald px-4 text-ivory shadow-lift hover:bg-forest sm:bottom-6 sm:left-6">
        {open ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}<span className="hidden text-sm font-semibold sm:inline">Travel Assistant</span>
      </button>
      {open && (
        <section id="assistant-panel" role="dialog" aria-label="Travel Assistant" className="fixed bottom-20 left-4 right-4 z-40 flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-navy/10 bg-ivory-50 shadow-lift sm:left-6 sm:right-auto sm:w-[380px]">
          <header className="bg-emerald px-4 py-3 text-ivory"><p className="font-display text-xl leading-none">Travel Assistant</p><p className="text-xs text-ivory/70">Answers from our published info · not a quotation</p></header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {msgs.map((m, i) => (<div key={i} className={m.from === "me" ? "text-right" : ""}><p className={`inline-block max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-left text-sm ${m.from === "me" ? "bg-navy text-white" : "bg-white text-navy"}`}>{m.text}</p>
              {m.links && m.links.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{m.links.map((l) => l.href.startsWith("http") ? <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-emerald/30 px-2.5 py-1 text-xs font-semibold text-emerald hover:bg-emerald/10">{l.label}</a> : <Link key={l.href + l.label} href={l.href} onClick={() => setOpen(false)} className="rounded-full border border-emerald/30 px-2.5 py-1 text-xs font-semibold text-emerald hover:bg-emerald/10">{l.label}</Link>)}</div>}</div>))}
            {busy && <p className="text-xs text-navy/50">Typing…</p>}<div ref={end} />
          </div>
          {chips.length > 0 && <div className="flex flex-wrap gap-1.5 px-4 pb-2">{chips.map((c) => <button key={c} onClick={() => send(c)} disabled={busy} className="rounded-full bg-white px-2.5 py-1 text-xs text-navy/80 hover:bg-emerald/10">{c}</button>)}</div>}
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-navy/10 p-3">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Ask a question…" aria-label="Your message" className="h-10 min-w-0 flex-1 rounded-full border border-navy/15 bg-white px-4 text-sm outline-none focus:border-emerald" />
            <button disabled={busy || !text.trim()} aria-label="Send" className="grid h-10 w-10 place-items-center rounded-full bg-emerald text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
        </section>)}
    </>
  );
}
