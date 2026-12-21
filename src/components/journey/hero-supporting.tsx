"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import type { HeroMotionVariant } from "./hero-shared";

export type DescriptionSegment = {
  text: string;
  highlight?: boolean;
};

type HeroSupportingProps = {
  variant: HeroMotionVariant;
  pillars: readonly [string, string, string];
  lines: readonly (readonly DescriptionSegment[])[];
  paused: boolean;
  taglineDelay: number;
  descDelay: number;
};

const PILLAR_FROM_STATE: Record<HeroMotionVariant, gsap.TweenVars> = {
  tours: {
    opacity: 0,
    z: -190,
    scale: 0.78,
    rotateX: 28,
    filter: "blur(4px)",
    transformPerspective: 1100,
    transformOrigin: "50% 50% -40px",
  },
  vehicles: {
    opacity: 0,
    x: 26,
    z: -140,
    rotateY: 76,
    filter: "blur(3px)",
    transformPerspective: 1100,
    transformOrigin: "left center",
  },
  events: {
    opacity: 0,
    y: -16,
    z: -165,
    rotateX: -62,
    filter: "blur(4px)",
    transformPerspective: 1100,
    transformOrigin: "50% 100% -24px",
  },
};

const PILLAR_STAGGER: Record<HeroMotionVariant, gsap.StaggerVars | number> = {
  tours: { each: 0.022, from: "center" },
  vehicles: 0.018,
  events: { each: 0.02, from: "edges" },
};

const DESC_FROM_STATE: Record<HeroMotionVariant, gsap.TweenVars> = {
  tours: {
    opacity: 0,
    y: 12,
    z: -170,
    scale: 0.9,
    rotateX: 22,
    filter: "blur(5px)",
    transformPerspective: 1100,
    transformOrigin: "50% 50% -50px",
  },
  vehicles: {
    opacity: 0,
    x: 34,
    z: -150,
    rotateY: -22,
    rotateZ: -1.5,
    filter: "blur(4px)",
    transformPerspective: 1100,
    transformOrigin: "left center",
  },
  events: {
    opacity: 0,
    y: -14,
    z: -145,
    rotateX: -36,
    filter: "blur(4px)",
    transformPerspective: 1100,
    transformOrigin: "50% 0% -30px",
  },
};

/** Shared luxury supporting tagline and 2-line highlighted description with consistent-size 3D reveals. */
export function HeroSupporting({
  variant,
  pillars,
  lines,
  paused,
  taglineDelay,
  descDelay,
}: HeroSupportingProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    let ctx: gsap.Context | null = null;

    if (!reduced && !paused) {
      gsap.set(root, { opacity: 0 });
    }

    const start = () => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        gsap.set(root, { opacity: 1 });
        const chars = root.querySelectorAll<HTMLElement>(".gj-sup-char");
        const desc = root.querySelector<HTMLElement>(".gj-sup-desc");
        const highlights = root.querySelectorAll<HTMLElement>(".gj-sup-hl");

        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        // 3D depth entrance for uppercase pillars tailored to chapter motion
        if (chars.length) {
          tl.fromTo(
            chars,
            PILLAR_FROM_STATE[variant],
            {
              opacity: 1,
              x: 0,
              y: 0,
              z: 20,
              scale: 1,
              rotateX: 0,
              rotateY: 0,
              filter: "blur(0px)",
              duration: 0.48,
              stagger: PILLAR_STAGGER[variant],
              clearProps: "filter",
            },
            taglineDelay,
          );
        }

        // 3D screen-depth reveal for description
        if (desc) {
          tl.fromTo(
            desc,
            DESC_FROM_STATE[variant],
            {
              opacity: 1,
              x: 0,
              y: 0,
              z: 22,
              scale: 1,
              rotateX: 0,
              rotateY: 0,
              rotateZ: 0,
              filter: "blur(0px)",
              duration: 0.62,
              clearProps: "filter",
            },
            descDelay,
          );
        }

        // Highlighted words emerge forward slightly after body copy + single warm golden light gleam
        if (highlights.length) {
          tl.fromTo(
            highlights,
            { opacity: 0.35, z: -24, scale: 0.94, transformPerspective: 1100 },
            { opacity: 1, z: 12, scale: 1, duration: 0.5, stagger: 0.12 },
            descDelay + 0.18,
          );
          tl.fromTo(
            highlights,
            { filter: "brightness(1)" },
            {
              filter: "brightness(1.36)",
              duration: 0.42,
              repeat: 1,
              yoyo: true,
              stagger: 0.16,
              ease: "sine.inOut",
              clearProps: "filter",
            },
            descDelay + 0.34,
          );
        }

        if (reduced || paused) {
          tl.progress(1);
        }
      }, root);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(start);
    } else {
      start();
    }

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [descDelay, paused, taglineDelay, variant]);

  return (
    <div ref={rootRef} className="gj-sup">
      <p className="gj-sup-pillars" aria-label={pillars.join(" / ")}>
        {pillars.map((word, wIdx) => (
          <span key={word} className="gj-sup-pillar-group" aria-hidden="true">
            {wIdx > 0 && <span className="gj-sup-char gj-sup-sep">/</span>}
            <span className="gj-sup-word">
              {word.split("").map((ch, cIdx) => (
                <span key={`${wIdx}-${cIdx}`} className="gj-sup-char">
                  {ch}
                </span>
              ))}
            </span>
          </span>
        ))}
      </p>

      <p className="gj-sup-desc">
        {lines.map((segments, lIdx) => (
          <span key={lIdx} className="gj-sup-line">
            {lIdx > 0 && <br className="gj-sup-br" />}
            {segments.map((seg, sIdx) =>
              seg.highlight ? (
                <span key={sIdx} className="gj-sup-hl">
                  {seg.text}
                </span>
              ) : (
                <span key={sIdx}>{seg.text}</span>
              ),
            )}
          </span>
        ))}
      </p>
    </div>
  );
}
