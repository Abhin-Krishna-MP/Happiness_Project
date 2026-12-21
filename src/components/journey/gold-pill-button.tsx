"use client";

import { useLayoutEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import type { HeroMotionVariant } from "./hero-shared";

type GoldPillButtonProps = {
  label: string;
  paused: boolean;
  variant?: HeroMotionVariant;
  delay?: number;
  animateEntrance?: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const CTA_FROM_STATE: Record<HeroMotionVariant, gsap.TweenVars> = {
  tours: {
    opacity: 0,
    z: -190,
    scale: 0.78,
    rotateX: 28,
    filter: "blur(5px)",
    transformPerspective: 1100,
    transformOrigin: "50% 50% -40px",
  },
  vehicles: {
    opacity: 0,
    x: -24,
    z: -165,
    scale: 0.88,
    rotateY: -40,
    filter: "blur(4px)",
    transformPerspective: 1100,
    transformOrigin: "18% 50% -40px",
  },
  events: {
    opacity: 0,
    y: 22,
    z: -175,
    scale: 0.86,
    rotateX: -38,
    filter: "blur(4px)",
    transformPerspective: 1100,
    transformOrigin: "50% 100% -40px",
  },
};

/** Pill CTA button with an animated SVG golden border draw, 3D Z-depth entrance, and rim sheen. */
export function GoldPillButton({
  label,
  paused,
  variant = "tours",
  delay = 0.2,
  animateEntrance = true,
  onClick,
}: GoldPillButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drawRef = useRef<SVGRectElement>(null);
  const sheenRef = useRef<SVGRectElement>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const btn = btnRef.current;
    const svg = svgRef.current;
    const draw = drawRef.current;
    const sheen = sheenRef.current;
    if (!wrap || !btn || !svg || !draw || !sheen) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let borderLen = 490;
    let drawn = false;

    if (!reduced && !paused && animateEntrance) {
      gsap.set(wrap, { opacity: 0 });
    }

    const syncGeometry = () => {
      const w = Math.max(140, Math.round(btn.offsetWidth));
      const h = Math.max(44, Math.round(btn.offsetHeight));
      const rw = Math.max(10, w - 2);
      const rh = Math.max(10, h - 2);
      const rx = rh / 2;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      for (const rect of [draw, sheen]) {
        rect.setAttribute("width", String(rw));
        rect.setAttribute("height", String(rh));
        rect.setAttribute("rx", String(rx));
      }
      borderLen = 2 * (rw + rh - 2 * rx) + 2 * Math.PI * rx;
      draw.style.strokeDasharray = `${borderLen}`;
      if (!drawn) draw.style.strokeDashoffset = `${borderLen}`;
      sheen.style.strokeDasharray = `76 ${borderLen}`;
    };

    syncGeometry();
    const ro = new ResizeObserver(syncGeometry);
    ro.observe(btn);

    let cancelled = false;
    let ctx: gsap.Context | null = null;

    const start = () => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

        if (animateEntrance) {
          tl.fromTo(
            wrap,
            CTA_FROM_STATE[variant],
            {
              opacity: 1,
              x: 0,
              y: 0,
              z: 30,
              scale: 1,
              rotateX: 0,
              rotateY: 0,
              filter: "blur(0px)",
              duration: 0.62,
              clearProps: "filter",
            },
            delay,
          );
        }
        tl.to(
          draw,
          {
            strokeDashoffset: 0,
            duration: 0.72,
            ease: "power2.inOut",
            onComplete: () => {
              drawn = true;
            },
          },
          delay + 0.08,
        );

        if (!reduced && !paused) {
          tl.fromTo(sheen, { opacity: 0 }, { opacity: 0.84, duration: 0.25 }, delay + 0.52);
          tl.to(
            sheen,
            {
              strokeDashoffset: -(borderLen + 76),
              duration: 3.4,
              repeat: -1,
              repeatDelay: 2.2,
              ease: "power1.inOut",
            },
            delay + 0.56,
          );
        }

        if (reduced || paused) {
          tl.progress(1);
          drawn = true;
          gsap.set(sheen, { opacity: 0 });
        }
      }, wrap);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(start);
    } else {
      start();
    }

    return () => {
      cancelled = true;
      ro.disconnect();
      ctx?.revert();
    };
  }, [animateEntrance, delay, label, paused, variant]);

  return (
    <div ref={wrapRef} className="gj-actions gj-pill-wrap">
      <button ref={btnRef} className="gj-button gj-pill-cta" type="button" onClick={onClick}>
        <svg ref={svgRef} className="gj-pill-btn-svg" viewBox="0 0 224 54" aria-hidden="true">
          <rect
            ref={drawRef}
            x="1"
            y="1"
            width="222"
            height="52"
            rx="26"
            fill="none"
            stroke="rgba(238, 206, 128, 0.85)"
            strokeWidth="1.5"
          />
          <rect
            ref={sheenRef}
            x="1"
            y="1"
            width="222"
            height="52"
            rx="26"
            fill="none"
            stroke="#fff6d4"
            strokeWidth="1.8"
            opacity="0"
          />
        </svg>
        <span>{label}</span>
        <ArrowRight className="gj-pill-cta-arrow" aria-hidden="true" />
      </button>
    </div>
  );
}
