"use client";

import { usePathname } from "next/navigation";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return usePathname() === "/" ? null : children;
}
