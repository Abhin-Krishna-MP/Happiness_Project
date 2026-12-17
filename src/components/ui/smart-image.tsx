"use client";
import { useState } from "react";
import { imageUrl } from "@/lib/content/media";
import type { MediaAsset, Tone } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const toneBg: Record<Tone, string> = {
  emerald: "from-[#0C574A] via-[#073F38] to-[#101B2B]",
  sunset: "from-[#E77D68] via-[#C6A46A] to-[#0C574A]",
  lagoon: "from-[#13705F] via-[#0C574A] to-[#101B2B]",
  gold: "from-[#DCC394] via-[#C6A46A] to-[#5b4a2d]",
  navy: "from-[#1C2A3E] via-[#101B2B] to-[#0A121D]",
  coral: "from-[#E77D68] via-[#b4584a] to-[#101B2B]",
};

const WIDTHS = [480, 768, 1080, 1440, 1920];

/**
 * Responsive, lazy image with a designed fallback.
 * The fallback shows while loading, when a photo has not been supplied yet,
 * or if the CDN fails — the layout never breaks.
 */
export function SmartImage({
  image, sizes = "100vw", priority = false, className, imgClassName, showLabel = false,
}: { image: MediaAsset; sizes?: string; priority?: boolean; className?: string; imgClassName?: string; showLabel?: boolean }) {
  const [state, setState] = useState<"loading" | "loaded" | "error">(image.src ? "loading" : "error");
  const src = image.src;
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br", toneBg[image.tone], className)}>
      {state !== "loaded" && (
        <div aria-hidden className="absolute inset-0">
          <div className="absolute inset-0 opacity-30 [background:radial-gradient(60%_50%_at_70%_20%,rgba(255,255,255,.35),transparent_70%)]" />
          {showLabel && (
            <span className="absolute bottom-3 left-3 font-display text-lg italic text-white/70">{image.alt.split(" (")[0]}</span>
          )}
        </div>
      )}
      {src && state !== "error" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(src, 1080)}
          srcSet={WIDTHS.map((w) => `${imageUrl(src, w)} ${w}w`).join(", ")}
          sizes={sizes}
          alt={image.alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setState("loaded")}
          onError={() => setState("error")}
          className={cn("absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-lux", state === "loaded" ? "opacity-100" : "opacity-0", imgClassName)}
        />
      )}
    </div>
  );
}
