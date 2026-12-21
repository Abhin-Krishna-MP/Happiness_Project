"use client";

import { useEffect, useId, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cubicPathD, evalCubicBezier, type CubicPts } from "./hero-shared";
import { GoldPillButton } from "./gold-pill-button";
import { HeroSupporting } from "./hero-supporting";

type ToursHeroProps = {
  paused: boolean;
  onAction: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const UNDERLINE_PTS: CubicPts = [
  [6, 34],
  [145, 14],
  [340, 44],
  [524, 12],
];
const UNDERLINE_PATH = cubicPathD(UNDERLINE_PTS);

export function ToursHero({ paused, onAction }: ToursHeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      const lines = root.querySelectorAll<HTMLElement>(".gj-th-line");
      const kicker = root.querySelector<HTMLElement>(".gj-th-kicker-text");
      const chars = root.querySelectorAll<HTMLElement>(".gj-th-char");
      const scriptWrap = root.querySelector<HTMLElement>(".gj-th-script-wrap");
      const strokeText = root.querySelector<SVGTextElement>(".gj-th-script-stroke");
      const depthText = root.querySelector<SVGTextElement>(".gj-th-script-depth");
      const fillText = root.querySelector<SVGTextElement>(".gj-th-script-fill");
      const writeClipRect = root.querySelector<SVGRectElement>(".gj-th-write-rect");
      const sheenGrad = root.querySelector<SVGLinearGradientElement>(`#gj-th-sheen-${uid}`);
      const sheenText = root.querySelector<SVGTextElement>(".gj-th-script-sheen");
      const underline = root.querySelector<SVGPathElement>(".gj-th-underline");
      const plane = root.querySelector<SVGGElement>(".gj-th-plane");
      const sparkle = root.querySelector<SVGGElement>(".gj-th-sparkle");

      const underlineLen = underline?.getTotalLength() ?? 520;
      if (underline) {
        underline.style.strokeDasharray = `${underlineLen}`;
        underline.style.strokeDashoffset = `${underlineLen}`;
      }

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      // Motion 1 (Tours): Z-Horizon Screen Breakout & Forward Floor-Hinge Unfold
      if (lines.length) {
        tl.fromTo(
          lines,
          { scaleX: 0, z: -200, opacity: 0, transformPerspective: 1100 },
          { scaleX: 1, z: 16, opacity: 1, duration: 0.56 },
          0,
        );
      }
      if (kicker) {
        tl.fromTo(
          kicker,
          {
            opacity: 0,
            z: -220,
            scale: 0.72,
            letterSpacing: "0.48em",
            filter: "blur(5px)",
            transformPerspective: 1100,
          },
          {
            opacity: 1,
            z: 18,
            scale: 1,
            letterSpacing: "0.28em",
            filter: "blur(0px)",
            duration: 0.65,
            clearProps: "filter",
          },
          0.04,
        );
      }

      // "Plan Your": Dramatic radial Z-tunnel surge coming forward out of screen depth
      if (chars.length) {
        const mid = (chars.length - 1) / 2;
        tl.fromTo(
          chars,
          { opacity: 0 },
          { opacity: 1, duration: 0.14, stagger: { each: 0.036, from: "center" }, ease: "power2.out" },
          0.06,
        );
        tl.fromTo(
          chars,
          {
            z: -360,
            x: (i: number) => (mid - i) * 22,
            y: 14,
            scale: 0.58,
            rotateX: 30,
            rotateY: (i: number) => (i - mid) * 20,
            filter: "blur(3px)",
            transformPerspective: 1000,
            transformOrigin: "50% 50% -40px",
          },
          {
            z: 36,
            x: 0,
            y: 0,
            scale: 1,
            rotateX: 0,
            rotateY: 0,
            filter: "blur(0px)",
            duration: 0.86,
            stagger: { each: 0.036, from: "center" },
            ease: "back.out(1.45)",
            clearProps: "filter",
          },
          0.06,
        );
      }

      // "Perfect Getaway": Floor-hinged 3D stage rising straight forward out of screen glass
      if (scriptWrap) {
        tl.fromTo(scriptWrap, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power2.out" }, 0.18);
        tl.fromTo(
          scriptWrap,
          {
            z: -320,
            y: 30,
            scale: 0.76,
            rotateX: 68,
            rotateY: -10,
            filter: "blur(3px)",
            transformPerspective: 1000,
            transformOrigin: "50% 75% -120px",
          },
          {
            z: 54,
            y: 0,
            scale: 1,
            rotateX: 0,
            rotateY: 0,
            filter: "blur(0px)",
            duration: 0.98,
            ease: "power3.out",
            clearProps: "filter",
          },
          0.18,
        );
      }

      // Animation 3: "Perfect Getaway" golden pen stroke-draw -> progressive left-to-right metallic reveal -> sheen
      if (strokeText) {
        tl.fromTo(
          strokeText,
          { strokeDashoffset: 680, opacity: 0.95 },
          { strokeDashoffset: 0, duration: 1.05, ease: "power2.inOut" },
          0.34,
        );
      }
      if (writeClipRect) {
        tl.fromTo(
          writeClipRect,
          { attr: { width: 0 } },
          { attr: { width: 660 }, duration: 0.95, ease: "power2.inOut" },
          0.46,
        );
      }
      if (fillText) {
        tl.fromTo(fillText, { opacity: 0.18 }, { opacity: 1, duration: 0.55, ease: "power2.out" }, 0.72);
      }
      if (depthText) {
        tl.fromTo(depthText, { opacity: 0 }, { opacity: 0.85, duration: 0.55 }, 0.82);
      }
      if (strokeText) {
        tl.to(strokeText, { opacity: 0.35, duration: 0.45 }, 1.15);
      }

      // Subtle travelling golden light reflection across script
      if (sheenGrad && sheenText) {
        tl.fromTo(sheenText, { opacity: 0 }, { opacity: 0.85, duration: 0.2 }, 1.18);
        tl.fromTo(
          sheenGrad,
          { attr: { x1: -220, x2: -40 } },
          { attr: { x1: 660, x2: 840 }, duration: 0.95, ease: "power2.inOut" },
          1.2,
        );
        tl.to(sheenText, { opacity: 0, duration: 0.25 }, 1.95);
      }

      // Sweeping underline draw + graceful airplane flight along curve to the end + subtle sparkle
      if (underline) {
        tl.to(underline, { strokeDashoffset: 0, duration: 1.05, ease: "power2.inOut" }, 1.12);
      }
      if (plane) {
        const flight = { t: 0.02 };
        const placePlane = (tVal: number, bankOffset = 0) => {
          const clamped = Math.min(1, Math.max(0, tVal));
          const { x, y, angle } = evalCubicBezier(UNDERLINE_PTS, clamped);
          const extra = tVal > 1 ? (tVal - 1) * 180 : 0;
          const rad = (angle * Math.PI) / 180;
          const px = x + Math.cos(rad) * extra;
          const py = y + Math.sin(rad) * extra;
          plane.setAttribute(
            "transform",
            `translate(${px.toFixed(2)}, ${py.toFixed(2)}) rotate(${(angle + bankOffset).toFixed(2)})`,
          );
        };
        placePlane(0.02);
        tl.fromTo(plane, { opacity: 0, scale: 0.72 }, { opacity: 1, scale: 1, duration: 0.24, ease: "power2.out" }, 1.12);
        tl.to(
          flight,
          {
            t: 1.06,
            duration: 1.12,
            ease: "power3.inOut",
            onUpdate: () => {
              // Subtle gentle lift/bank arc mid-flight settling smoothly at the end
              const bank = Math.sin(flight.t * Math.PI) * -4.5;
              placePlane(flight.t, bank);
            },
            onComplete: () => {
              // Gentle buoyant hover on inner wrapper so parent translate/rotate stays intact
              const floatEl = plane.querySelector<SVGGElement>(".gj-th-plane-float");
              if (floatEl && !reduced && !paused) {
                gsap.to(floatEl, {
                  y: -2.4,
                  duration: 2.2,
                  repeat: -1,
                  yoyo: true,
                  ease: "sine.inOut",
                });
              }
            },
          },
          1.12,
        );
      }
      if (sparkle) {
        tl.fromTo(
          sparkle,
          { opacity: 0, scale: 0.2, transformOrigin: "center center" },
          { opacity: 0.95, scale: 1.1, duration: 0.34, ease: "back.out(2)" },
          2.08,
        );
        tl.to(sparkle, { opacity: 0.68, scale: 0.82, duration: 0.55, ease: "sine.out" }, 2.42);
      }

      if (reduced || paused) {
        tl.progress(1);
        if (plane) {
          const end = evalCubicBezier(UNDERLINE_PTS, 1);
          const rad = (end.angle * Math.PI) / 180;
          const px = end.x + Math.cos(rad) * 10.8;
          const py = end.y + Math.sin(rad) * 10.8;
          plane.setAttribute("transform", `translate(${px.toFixed(2)}, ${py.toFixed(2)}) rotate(${end.angle.toFixed(2)})`);
          gsap.set(plane, { opacity: 1, scale: 1 });
        }
      }
    }, root);

    return () => ctx.revert();
  }, [paused, uid]);

  const words = ["Plan", "Your"];

  return (
    <div ref={rootRef} className="gj-th">
      <p className="gj-kicker gj-th-kicker">
        <span className="gj-th-line gj-th-line-left" aria-hidden="true" />
        <span className="gj-th-kicker-text">Tour packages</span>
        <span className="gj-th-line gj-th-line-right" aria-hidden="true" />
      </p>

      <h1 id="gj-heading" className="gj-th-heading">
        <span className="gj-th-plan" aria-label="Plan Your">
          {words.map((word, wIdx) => (
            <span key={word} className="gj-th-word" aria-hidden="true">
              {word.split("").map((ch, cIdx) => (
                <span key={`${wIdx}-${cIdx}`} className="gj-th-char">
                  <span className="gj-3d-back">{ch}</span>
                  <span className="gj-3d-face">{ch}</span>
                </span>
              ))}
              {wIdx === 0 && "\u00A0"}
            </span>
          ))}
        </span>

        <span className="gj-th-script-wrap" aria-label="Perfect Getaway">
          <svg
            className="gj-th-script-svg"
            viewBox="0 0 680 144"
            fill="none"
            aria-hidden="true"
            role="presentation"
          >
            <defs>
              <linearGradient id={`gj-th-gold-metal-${uid}`} x1="0%" y1="0%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#c4831a" />
                <stop offset="26%" stopColor="#fae59f" />
                <stop offset="50%" stopColor="#e6b447" />
                <stop offset="76%" stopColor="#fff6cf" />
                <stop offset="100%" stopColor="#ba7916" />
              </linearGradient>
              <linearGradient
                id={`gj-th-sheen-${uid}`}
                gradientUnits="userSpaceOnUse"
                x1="-220"
                y1="0"
                x2="-40"
                y2="60"
              >
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="50%" stopColor="#fffbe8" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id={`gj-th-write-clip-${uid}`}>
                <rect className="gj-th-write-rect" x="0" y="0" width="700" height="150" />
              </clipPath>
              <filter id={`gj-th-shadow-${uid}`} x="-10%" y="-20%" width="120%" height="150%">
                <feDropShadow dx="0" dy="3.5" stdDeviation="4.5" floodColor="#040a06" floodOpacity="0.62" />
              </filter>
            </defs>

            {/* Deeper 3D extrusion bevel stack */}
            <text
              className="gj-th-script-text gj-th-script-depth"
              x="4"
              y="102"
              dx="2.6"
              dy="4.2"
              fill="#221402"
              clipPath={`url(#gj-th-write-clip-${uid})`}
            >
              Perfect Getaway
            </text>

            {/* Golden pen calligraphic stroke-drawing layer */}
            <text
              className="gj-th-script-text gj-th-script-stroke"
              x="4"
              y="102"
              fill="none"
              stroke="#f7df94"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              Perfect Getaway
            </text>

            {/* Metallic champagne-gold gradient fill */}
            <text
              className="gj-th-script-text gj-th-script-fill"
              x="4"
              y="102"
              fill={`url(#gj-th-gold-metal-${uid})`}
              filter={`url(#gj-th-shadow-${uid})`}
              clipPath={`url(#gj-th-write-clip-${uid})`}
            >
              Perfect Getaway
            </text>

            {/* Travelling light reflection across the lettering */}
            <text
              className="gj-th-script-text gj-th-script-sheen"
              x="4"
              y="102"
              fill={`url(#gj-th-sheen-${uid})`}
              clipPath={`url(#gj-th-write-clip-${uid})`}
              opacity="0"
            >
              Perfect Getaway
            </text>
          </svg>

          {/* Sweeping underline + travelling airplane + finishing sparkle */}
          <svg
            className="gj-th-underline-svg"
            viewBox="0 0 560 48"
            fill="none"
            aria-hidden="true"
            role="presentation"
          >
            <defs>
              <linearGradient id={`gj-th-line-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#b88222" stopOpacity="0.35" />
                <stop offset="45%" stopColor="#f6dd8d" stopOpacity="0.98" />
                <stop offset="78%" stopColor="#fff3c4" stopOpacity="1" />
                <stop offset="100%" stopColor="#dfa93e" stopOpacity="0.88" />
              </linearGradient>
              <radialGradient id={`gj-th-spark-grad-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fffdf2" stopOpacity="0.98" />
                <stop offset="45%" stopColor="#f4d57c" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#d8a238" stopOpacity="0" />
              </radialGradient>
            </defs>

            <path
              className="gj-th-underline"
              d={UNDERLINE_PATH}
              stroke={`url(#gj-th-line-grad-${uid})`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            <g className="gj-th-sparkle" transform="translate(524, 12)" opacity="0">
              <circle r="12" fill={`url(#gj-th-spark-grad-${uid})`} />
              <path
                d="M0 -7.5 L1.3 -1.3 L7.5 0 L1.3 1.3 L0 7.5 L-1.3 1.3 L-7.5 0 L-1.3 -1.3 Z"
                fill="#fff9df"
              />
            </g>

            <g className="gj-th-plane" opacity="0" filter={`url(#gj-th-shadow-${uid})`}>
              <g className="gj-th-plane-float">
                <path
                  d="M -12 -1.6 L -3 -1.3 L 2 -11.5 L 4.6 -11.2 L 1.8 -1.2 L 8.8 -1.1 C 10.8 -1.1 12.2 -0.6 12.2 0 C 12.2 0.6 10.8 1.1 8.8 1.1 L 1.8 1.2 L 4.6 11.2 L 2 11.5 L -3 1.3 L -12 1.6 L -14.2 5.2 L -15.8 5.1 L -13.6 0 L -15.8 -5.1 L -14.2 -5.2 Z"
                  fill={`url(#gj-th-gold-metal-${uid})`}
                />
              </g>
            </g>
          </svg>
        </span>
      </h1>

      <HeroSupporting
        variant="tours"
        pillars={["Travel", "Explore", "Unwind"]}
        lines={[
          [
            { text: "Curated tour packages for " },
            { text: "memorable", highlight: true },
          ],
          [
            { text: "journeys and " },
            { text: "unforgettable", highlight: true },
            { text: " experiences." },
          ],
        ]}
        paused={paused}
        taglineDelay={1.38}
        descDelay={1.58}
      />

      <GoldPillButton variant="tours" label="Explore Tours" paused={paused} delay={1.82} onClick={onAction} />
    </div>
  );
}
