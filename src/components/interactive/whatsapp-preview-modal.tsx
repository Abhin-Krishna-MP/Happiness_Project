"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, ExternalLink, MessageCircle, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { useI18n } from "@/lib/i18n/context";
import { whatsappLink } from "@/lib/whatsapp";

export function WhatsappPreviewModal() {
  const { catalog, whatsappModal, closeWhatsappPreview } = useSiteState();
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (whatsappModal.open) {
      setDraft(whatsappModal.message);
      setCopied(false);
    }
  }, [whatsappModal.open, whatsappModal.message]);

  const href = whatsappLink(catalog.settings.whatsappE164, draft);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  }

  return (
    <AnimatePresence>
      {whatsappModal.open && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.whatsapp.title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeWhatsappPreview}
            className="fixed inset-0 bg-emerald-950/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg rounded-t-3xl bg-ivory-50 p-5 text-navy shadow-lift pb-safe sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1f9d55]/15 text-[#1f9d55]">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-navy">{t.whatsapp.title}</h3>
                  <p className="text-xs text-navy-500">{t.whatsapp.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeWhatsappPreview}
                aria-label={t.whatsapp.cancel}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-navy/15 bg-white text-navy hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-navy/70">
              {t.whatsapp.messageLabel} · {catalog.settings.phoneDisplay}
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={7}
                className="mt-2 w-full rounded-2xl border border-navy/15 bg-white p-3.5 text-sm leading-relaxed text-navy outline-none focus:border-teal focus:ring-2 focus:ring-teal/20"
              />
            </label>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <button type="button" onClick={handleCopy} className="btn-ghost min-h-[44px] px-4 text-xs">
                {copied ? <Check className="h-4 w-4 text-teal" /> : <Copy className="h-4 w-4" />}
                {copied ? t.whatsapp.copied : t.whatsapp.copy}
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={closeWhatsappPreview} className="btn-ghost min-h-[44px] px-4 text-xs">
                  {t.whatsapp.cancel}
                </button>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeWhatsappPreview}
                  className="btn min-h-[44px] bg-[#1f9d55] px-5 text-white hover:bg-[#198749]"
                >
                  {t.whatsapp.sendNow}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
