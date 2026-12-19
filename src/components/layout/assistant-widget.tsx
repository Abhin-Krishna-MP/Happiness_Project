"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";

interface Reply {
  text: string;
  links: { label: string; href: string }[];
  suggestions: string[];
}
interface Msg {
  from: "bot" | "me";
  text: string;
  links?: Reply["links"];
}

const START: Msg = {
  from: "bot",
  text: "Welcome to the Happiness Projects Concierge. Ask about Kerala & India packages, vehicles, or event planning. All answers reflect our published offerings — our team confirms live availability and final quotations personally.",
};

export function AssistantWidget({ hideTrigger = false }: { hideTrigger?: boolean }) {
  const { assistantOpen, setAssistantOpen, openEnquiry } = useSiteState();
  const [msgs, setMsgs] = useState<Msg[]>([START]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [chips, setChips] = useState<string[]>([
    "Which vehicle for 12 people?",
    "Munnar packages",
    "Do you arrange weddings?",
    "How do I enquire?",
  ]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, assistantOpen]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAssistantOpen(false);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [setAssistantOpen]);

  async function send(m: string) {
    const message = m.trim();
    if (!message || busy) return;
    setText("");
    setBusy(true);
    setMsgs((x) => [...x, { from: "me", text: message }]);
    try {
      const r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "failed");
      setMsgs((x) => [...x, { from: "bot", text: j.text, links: j.links }]);
      setChips(j.suggestions ?? []);
    } catch (e) {
      setMsgs((x) => [
        ...x,
        {
          from: "bot",
          text:
            e instanceof Error && e.message !== "failed"
              ? e.message
              : "Sorry, I couldn't answer right now. Please call or WhatsApp our team.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={() => setAssistantOpen(!assistantOpen)}
          aria-expanded={assistantOpen}
          aria-controls="assistant-panel"
          aria-label={assistantOpen ? "Close Travel Concierge" : "Open Travel Concierge"}
          className="fixed bottom-4 right-[126px] z-40 hidden h-10 items-center gap-2 rounded-full border border-gold/35 bg-emerald/95 px-3.5 text-ivory shadow-lift backdrop-blur-md transition hover:bg-teal lg:flex"
        >
          {assistantOpen ? <X className="h-5 w-5" /> : <Sparkles className="h-4 w-4 text-gold" />}
          <span className="text-xs font-semibold tracking-wide">Travel Concierge</span>
        </button>
      )}

      <AnimatePresence>
        {assistantOpen && (
          <motion.section
            id="assistant-panel"
            role="dialog"
            aria-label="Travel Concierge"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
            className="fixed bottom-[78px] left-3 right-3 z-50 flex max-h-[68vh] flex-col overflow-hidden rounded-3xl border border-gold/25 bg-ivory-50 text-navy shadow-lift lg:bottom-20 lg:left-auto lg:right-6 lg:w-[390px]"
          >
            <header className="flex items-center justify-between bg-emerald px-4 py-3.5 text-ivory">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-gold">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-xl leading-none">Travel Concierge</p>
                  <p className="mt-1 text-[11px] text-ivory/70">Grounded in company data · not a quotation</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssistantOpen(false)}
                aria-label="Close Travel Concierge"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-ivory hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {msgs.map((m, i) => (
                <div key={i} className={m.from === "me" ? "text-right" : ""}>
                  <p
                    className={`inline-block max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-left text-sm leading-relaxed ${
                      m.from === "me" ? "bg-emerald text-ivory" : "bg-white text-navy shadow-soft ring-1 ring-navy/5"
                    }`}
                  >
                    {m.text}
                  </p>
                  {m.links && m.links.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.links.map((l) =>
                        l.href === "/contact" ? (
                          <button
                            key={l.label}
                            type="button"
                            onClick={() => {
                              setAssistantOpen(false);
                              openEnquiry({ kind: "TOUR" });
                            }}
                            className="rounded-full bg-coral px-3 py-1 text-xs font-semibold text-white hover:bg-coral-600"
                          >
                            Prepare Enquiry
                          </button>
                        ) : l.href.startsWith("http") ? (
                          <a
                            key={l.href}
                            href={l.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-full border border-teal/30 bg-white px-2.5 py-1 text-xs font-semibold text-emerald hover:bg-teal-100/50"
                          >
                            {l.label}
                          </a>
                        ) : (
                          <Link
                            key={l.href + l.label}
                            href={l.href}
                            onClick={() => setAssistantOpen(false)}
                            className="rounded-full border border-teal/30 bg-white px-2.5 py-1 text-xs font-semibold text-emerald hover:bg-teal-100/50"
                          >
                            {l.label}
                          </Link>
                        ),
                      )}
                    </div>
                  )}
                </div>
              ))}
              {busy && <p className="text-xs text-navy/50">Checking our catalog…</p>}
              <div ref={end} />
            </div>

            {chips.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-navy/5 bg-ivory/70 px-4 py-2">
                {chips.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => send(c)}
                    disabled={busy}
                    className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-navy/85 ring-1 ring-navy/10 hover:border-teal hover:text-emerald"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
              }}
              className="flex gap-2 border-t border-navy/10 bg-white p-3"
            >
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={300}
                placeholder="Ask about destinations, fleet, or events…"
                aria-label="Your message"
                className="h-10 min-w-0 flex-1 rounded-full border border-navy/15 bg-ivory-50 px-4 text-sm outline-none focus:border-teal"
              />
              <button
                type="submit"
                disabled={busy || !text.trim()}
                aria-label="Send"
                className="grid h-10 w-10 place-items-center rounded-full bg-coral text-white disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
