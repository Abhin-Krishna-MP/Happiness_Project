"use client";

import { ArrowRight, ChevronRight } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";

export function FooterBookButton() {
  const { openEnquiry } = useSiteState();
  return (
    <button
      type="button"
      onClick={() => openEnquiry({ kind: "TOUR" })}
      className="group inline-flex min-h-[46px] w-full max-w-[238px] items-center justify-between gap-3 rounded-full border border-[#DEC07A]/85 bg-[#062014]/55 pl-6 pr-1.5 text-[0.84rem] font-medium tracking-[0.015em] text-[#FBF6EA] shadow-[0_0_24px_-12px_rgba(222,192,122,0.45)] backdrop-blur-sm transition duration-300 hover:border-[#F2D893] hover:bg-[#DEC07A]/12 active:scale-[0.98]"
    >
      <span className="whitespace-nowrap">Book Your Journey</span>
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#F2D583_0%,#C99634_100%)] text-[#092115] shadow-sm transition-transform duration-300 group-hover:translate-x-0.5"
      >
        <ArrowRight className="h-4 w-4 stroke-[2.2]" />
      </span>
    </button>
  );
}

export function FooterEnquiryLink() {
  const { openEnquiry } = useSiteState();
  return (
    <button
      type="button"
      onClick={() => openEnquiry({ kind: "TOUR" })}
      className="group flex w-full items-center justify-between gap-3 py-1 text-left text-[0.85rem] text-[#DCE6DF]/85 transition hover:text-[#F6DF9C]"
    >
      <span>Enquiry</span>
      <ChevronRight
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0 text-[#D9B96E]/80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#F6DF9C]"
      />
    </button>
  );
}
