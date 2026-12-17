"use client";

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { waMessages } from "@/lib/whatsapp";

export function WhatsAppFab() {
  const pathname = usePathname();
  const { catalog, openWhatsappPreview } = useSiteState();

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
    <button
      type="button"
      onClick={handleClick}
      aria-label="Review and chat on WhatsApp"
      className="group fixed bottom-4 right-4 z-40 hidden h-10 items-center gap-2 rounded-full bg-[#1f9d55] px-3.5 text-white shadow-lift transition-all hover:bg-[#198749] lg:flex"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="text-xs font-semibold">WhatsApp</span>
    </button>
  );
}
