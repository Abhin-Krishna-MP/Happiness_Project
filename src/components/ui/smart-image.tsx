"use client";

import { useEffect, useRef, useState } from "react";
import { imageUrl } from "@/lib/content/media";
import type { MediaAsset, Tone } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const toneBg: Record<Tone, string> = {
  emerald: "from-[#167C75] via-[#092C25] to-[#061E19]",
  sunset: "from-[#FF7155] via-[#D6B77A] to-[#092C25]",
  lagoon: "from-[#167C75] via-[#092C25] to-[#172A25]",
  gold: "from-[#E6CFA0] via-[#D6B77A] to-[#594726]",
  navy: "from-[#243E37] via-[#172A25] to-[#061E19]",
  coral: "from-[#FF7155] via-[#B45343] to-[#092C25]",
};

const WIDTHS = [480, 768, 1080, 1440, 1920];

/**
 * Responsive image with designed gradient fallback beneath.
 * Renders at full opacity immediately so SSR/cached images never remain hidden before JS hydration.
 */
export function SmartImage({
  image,
  sizes = "100vw",
  priority = false,
  className,
  imgClassName,
  showLabel = false,
}: {
  image: MediaAsset;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  showLabel?: boolean;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(!image.src);
  const src = image.src;
  const isUnsplash = Boolean(src?.startsWith("https://images.unsplash.com/"));

  useEffect(() => {
    setFailed(!src);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0) {
      setFailed(true);
    }
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br", toneBg[image.tone], className)}>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 opacity-30 [background:radial-gradient(60%_50%_at_70%_20%,rgba(255,255,255,.35),transparent_70%)]" />
        {showLabel && (
          <span className="absolute bottom-3 left-3 font-display text-lg italic text-white/75">
            {image.alt.split(" (")[0]}
          </span>
        )}
      </div>
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={isUnsplash ? imageUrl(src, 1080) : src}
          srcSet={isUnsplash ? WIDTHS.map((w) => `${imageUrl(src, w)} ${w}w`).join(", ") : undefined}
          sizes={isUnsplash ? sizes : undefined}
          alt={image.alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setFailed(true)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-lux",
            imgClassName,
          )}
        />
      )}
    </div>
  );
}
