"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

export type DescriptionSegment = {
  text: string;
  highlight?: boolean;
};

type HeroSupportingProps = {
  pillars: readonly [string, string, string];
  lines: readonly (readonly DescriptionSegment[])[];
  paused: boolean;
  taglineDelay: number;
  descDelay: number;
};

/** Shared luxury supporting tagline and 2-line highlighted description with coordinated GSAP reveals. */
export function HeroSupporting({ pillars, lines, paused, taglineDelay, descDelay }: HeroSupportingProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    let ctx: gsap.Context | null = null;

    const start = () => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const chars = root.querySelectorAll<HTMLElement>(".gj-sup-char");
        const desc = root.querySelector<HTMLElement>(".gj-sup-desc");
        const highlights = root.querySelectorAll<HTMLElement>(".gj-sup-hl");

        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        // Staggered letter animation for uppercase tagline
        if (chars.length) {
          tl.fromTo(
            chars,
            { opacity: 0, y: 7 },
            { opacity: 1, y: 0, duration: 0.36, stagger: 0.015 },
            taglineDelay,
          );
        }

        // Smooth upward fade-in for description
        if (desc) {
          tl.fromTo(desc, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.54 }, descDelay);
        }

        // Highlighted words settle slightly after surrounding text + single subtle golden light sweep
        if (highlights.length) {
          tl.fromTo(
            highlights,
            { opacity: 0.28, y: 4 },
            { opacity: 1, y: 0, duration: 0.48, stagger: 0.12 },
            descDelay + 0.18,
          );
          tl.fromTo(
            highlights,
            { backgroundPosition: "160% 50%" },
            { backgroundPosition: "0% 50%", duration: 1.05, stagger: 0.16, ease: "power2.inOut" },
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
  }, [descDelay, paused, taglineDelay]);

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
