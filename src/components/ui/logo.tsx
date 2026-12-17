import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Official logo usage. The artwork is never redrawn or recoloured:
 *  - "lockup": full original lockup (light surfaces only — wordmark is navy)
 *  - "mark":   the H+P mark with the wordmark set in brand type; works on light and dark
 */
export function Logo({ variant = "mark", tone = "dark", className }: { variant?: "lockup" | "mark"; tone?: "dark" | "light"; className?: string }) {
  if (variant === "lockup") {
    return <Image src="/brand/logo-full-800.png" alt="Happiness Projects — Events & Tour Planners" width={800} height={570} className={cn("h-auto w-48", className)} priority />;
  }
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <Image src="/brand/logo-mark-256.png" alt="" width={256} height={236} className="h-10 w-auto shrink-0" priority />
      <span className="leading-none">
        <span className={cn("block font-sans text-[0.95rem] font-extrabold tracking-[0.06em]", tone === "dark" ? "text-navy" : "text-white")}>HAPPINESS PROJECTS</span>
        <span className={cn("mt-1 block text-[0.56rem] font-semibold tracking-[0.2em]", tone === "dark" ? "text-navy/70" : "text-white/75")}>EVENTS &amp; TOUR PLANNERS</span>
      </span>
    </span>
  );
}
