"use client";

import { useId } from "react";
import { usePathname } from "next/navigation";
import { useSiteState } from "@/components/providers/site-state";
import { waMessages } from "@/lib/whatsapp";

const floatBtnClass =
  "flex h-[52px] w-[52px] items-center justify-center rounded-full border-0 bg-[#fffaf0] text-[#0c3d1d] shadow-[0_4px_12px_rgba(100,80,20,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0b4a22] hover:text-[#fffaf0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a24c]";

export function WhatsAppFab() {
  const pathname = usePathname();
  const botMaskId = useId();
  const { catalog, openWhatsappPreview, assistantOpen, setAssistantOpen } = useSiteState();

  function handleClick() {
    let msg = waMessages.general();
    let label = "General Enquiry";

    if (pathname.startsWith("/packages/")) {
      const slug = pathname.replace("/packages/", "");
      const pkg = catalog.packages.find((p) => p.slug === slug);
      if (pkg) {
        msg = waMessages.package(pkg.title);
        label = pkg.title;
      }
    } else if (pathname.startsWith("/fleet/")) {
      const slug = pathname.replace("/fleet/", "");
      const veh = catalog.vehicles.find((v) => v.slug === slug);
      if (veh) {
        msg = waMessages.vehicle(veh.name);
        label = veh.name;
      }
    } else if (pathname.startsWith("/events")) {
      msg = waMessages.event();
      label = "Event Management";
    } else if (pathname.startsWith("/destinations/")) {
      const slug = pathname.replace("/destinations/", "");
      const dest = catalog.destinations.find((d) => d.slug === slug);
      if (dest) {
        msg = `Hello Happiness Projects,\n\nI would like to plan a journey to ${dest.name}.\nTravel dates:\nTravellers:\n\nPlease share options.`;
        label = dest.name;
      }
    }

    openWhatsappPreview(msg, label);
  }

  return (
    <div
      className="fixed bottom-[76px] right-[clamp(1rem,2.2vw,2rem)] z-40 flex flex-col gap-[14px] lg:bottom-[max(1.1rem,env(safe-area-inset-bottom))]"
      aria-label="Quick contact"
    >
      <button
        type="button"
        onClick={handleClick}
        aria-label="Chat on WhatsApp"
        title="WhatsApp"
        className={floatBtnClass}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 28 28"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 25l1.8-6A11 11 0 1 1 9 23.2z" />
          <path
            d="M10 9c-1 2 0 5 3 8s6 4 8 3c.5-1 .3-1.7-.3-2l-2-1c-.6-.2-1 .3-1.4.8-1.5-.6-3.2-2.3-3.8-3.8.5-.4 1-.8.8-1.4l-1-2c-.3-.6-1-.8-2.3-.6z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      </button>

      <a
        href={`tel:${catalog.settings.phoneE164}`}
        aria-label={`Call ${catalog.settings.phoneDisplay}`}
        title="Call"
        className={floatBtnClass}
      >
        <svg width="23" height="23" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true">
          <path d="M6 2l4 1 1 5-3 2c1.6 3.4 4.6 6.4 8 8l2-3 5 1 1 4c0 2-2 4-4 4C10 24 2 16 2 6c0-2 2-4 4-4z" />
        </svg>
      </a>

      <button
        type="button"
        onClick={() => setAssistantOpen(!assistantOpen)}
        aria-label={assistantOpen ? "Close Travel Concierge" : "Open Travel Concierge"}
        aria-expanded={assistantOpen}
        aria-controls="assistant-panel"
        title="Travel Concierge"
        className={floatBtnClass}
      >
        <svg width="25" height="25" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">
          <defs>
            <mask id={botMaskId}>
              <rect width="28" height="28" fill="#fff" />
              <circle cx="10" cy="15" r="2.2" fill="#000" />
              <circle cx="18" cy="15" r="2.2" fill="#000" />
            </mask>
          </defs>
          <g mask={`url(#${botMaskId})`}>
            <rect x="4" y="8" width="20" height="15" rx="5" />
            <rect x="13" y="3" width="2" height="5" />
            <circle cx="14" cy="3" r="2" />
            <rect x="1" y="13" width="3" height="5" rx="1.5" />
            <rect x="24" y="13" width="3" height="5" rx="1.5" />
          </g>
        </svg>
      </button>
    </div>
  );
}
