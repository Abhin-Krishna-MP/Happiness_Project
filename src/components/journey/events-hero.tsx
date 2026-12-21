"use client";

import { useEffect, useId, useRef } from "react";
import { gsap } from "gsap";
import { cubicPathD, evalCubicBezier, type CubicPts } from "./hero-shared";
import { GoldPillButton } from "./gold-pill-button";
import { HeroSupporting } from "./hero-supporting";

type EventsHeroProps = {
  paused: boolean;
  onAction: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const UNDERLINE_PTS: CubicPts = [
  [12, 34],
  [175, 10],
  [395, 44],
  [580, 16],
];
const UNDERLINE_PATH = cubicPathD(UNDERLINE_PTS);
const ECHO_PATH = "M 358 31 C 440 37, 514 31, 562 12";

export function EventsHero({ paused, onAction }: EventsHeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    let ctx: gsap.Context | null = null;

    const start = () => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const lines = root.querySelectorAll<HTMLElement>(".gj-eh-line");
        const kickerWrap = root.querySelector<HTMLElement>(".gj-eh-kicker-wrap");
        const kickerChars = root.querySelectorAll<HTMLElement>(".gj-eh-kicker-char");
        const kickerSheen = root.querySelector<HTMLElement>(".gj-eh-kicker-sheen");
        const momentChars = root.querySelectorAll<HTMLElement>(".gj-eh-char");
        const momentSweep = root.querySelector<HTMLElement>(".gj-eh-moments-sweep");
        const strokeText = root.querySelector<SVGTextElement>(".gj-eh-script-stroke");
        const depthText = root.querySelector<SVGTextElement>(".gj-eh-script-depth");
        const fillText = root.querySelector<SVGTextElement>(".gj-eh-script-fill");
        const writeClipRect = root.querySelector<SVGRectElement>(".gj-eh-write-rect");
        const sheenGrad = root.querySelector<SVGLinearGradientElement>(`#gj-eh-sheen-${uid}`);
        const sheenText = root.querySelector<SVGTextElement>(".gj-eh-script-sheen");
        const underline = root.querySelector<SVGPathElement>(".gj-eh-underline");
        const echoLine = root.querySelector<SVGPathElement>(".gj-eh-echo");
        const sparkle = root.querySelector<SVGGElement>(".gj-eh-sparkle");
        const sparkleInner = root.querySelector<SVGGElement>(".gj-eh-sparkle-inner");

        const underlineLen = underline?.getTotalLength() ?? 580;
        if (underline) {
          underline.style.strokeDasharray = `${underlineLen}`;
          underline.style.strokeDashoffset = `${underlineLen}`;
        }
        const echoLen = echoLine?.getTotalLength() ?? 210;
        if (echoLine) {
          echoLine.style.strokeDasharray = `${echoLen}`;
          echoLine.style.strokeDashoffset = `${echoLen}`;
        }

        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        // 0.0 - 0.6s: EVENT MANAGEMENT left & right horizontal gold lines + staggered letter reveal + spacing expansion + sheen
        if (lines.length) {
          tl.fromTo(lines, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.42 }, 0);
        }
        if (kickerWrap) {
          tl.fromTo(kickerWrap, { letterSpacing: "0.18em" }, { letterSpacing: "0.28em", duration: 0.56 }, 0.04);
        }
        if (kickerChars.length) {
          tl.fromTo(
            kickerChars,
            { opacity: 0, y: 6 },
            { opacity: 1, y: 0, duration: 0.34, stagger: 0.018 },
            0.04,
          );
        }
        if (kickerSheen) {
          tl.fromTo(
            kickerSheen,
            { xPercent: -120, opacity: 0 },
            { xPercent: 220, opacity: 0.85, duration: 0.42, ease: "power2.inOut" },
            0.22,
          );
          tl.to(kickerSheen, { opacity: 0, duration: 0.14 }, 0.54);
        }

        // 0.6 - 1.5s: "Moments" staggered character upward reveal with blur-to-sharp & 3D rotation + ivory sweep
        if (momentChars.length) {
          tl.fromTo(
            momentChars,
            { opacity: 0, y: 24, rotateX: -28, z: -22, filter: "blur(6px)" },
            {
              opacity: 1,
              y: 0,
              rotateX: 0,
              z: 0,
              filter: "blur(0px)",
              duration: 0.62,
              stagger: 0.042,
              clearProps: "filter",
            },
            0.6,
          );
        }
        if (momentSweep) {
          tl.fromTo(
            momentSweep,
            { xPercent: -110, opacity: 0 },
            { xPercent: 185, opacity: 0.72, duration: 0.56, ease: "power2.inOut" },
            1.02,
          );
          tl.to(momentSweep, { opacity: 0, duration: 0.18 }, 1.44);
        }

        // 1.4 - 3.2s: "made timeless." golden pen stroke draw -> progressive left-to-right metallic fill + 3D emboss -> reflection
        if (strokeText) {
          tl.fromTo(
            strokeText,
            { strokeDashoffset: 760, opacity: 0.96 },
            { strokeDashoffset: 0, duration: 1.18, ease: "power2.inOut" },
            1.4,
          );
        }
        if (writeClipRect) {
          tl.fromTo(
            writeClipRect,
            { attr: { width: 0 } },
            { attr: { width: 740 }, duration: 1.08, ease: "power2.inOut" },
            1.65,
          );
        }
        if (fillText) {
          tl.fromTo(fillText, { opacity: 0.18 }, { opacity: 1, duration: 0.62 }, 1.92);
        }
        if (depthText) {
          tl.fromTo(depthText, { opacity: 0 }, { opacity: 0.88, duration: 0.58 }, 2.02);
        }
        if (strokeText) {
          tl.to(strokeText, { opacity: 0.32, duration: 0.48 }, 2.42);
        }
        if (sheenGrad && sheenText) {
          tl.fromTo(sheenText, { opacity: 0 }, { opacity: 0.9, duration: 0.18 }, 2.45);
          tl.fromTo(
            sheenGrad,
            { attr: { x1: -220, x2: -40 } },
            { attr: { x1: 680, x2: 860 }, duration: 0.75, ease: "power2.inOut" },
            2.48,
          );
          tl.to(sheenText, { opacity: 0, duration: 0.22 }, 3.05);
        }

        // 3.0 - 3.8s: Decorative golden underline + echo flourish draw + travelling sparkle + finishing flare
        if (underline) {
          tl.to(underline, { strokeDashoffset: 0, duration: 0.72, ease: "power2.inOut" }, 3.0);
        }
        if (echoLine) {
          tl.to(echoLine, { strokeDashoffset: 0, duration: 0.52, ease: "power2.out" }, 3.24);
        }
        if (sparkle && sparkleInner) {
          const travel = { t: 0.04 };
          const placeSparkle = (tVal: number) => {
            const { x, y } = evalCubicBezier(UNDERLINE_PTS, tVal);
            sparkle.setAttribute("transform", `translate(${x.toFixed(2)}, ${y.toFixed(2)})`);
          };
          placeSparkle(0.04);
          tl.fromTo(
            sparkleInner,
            { opacity: 0, scale: 0.35, transformOrigin: "center center" },
            { opacity: 1, scale: 1.08, duration: 0.18 },
            3.0,
          );
          tl.to(
            travel,
            {
              t: 0.68,
              duration: 0.72,
              ease: "power2.inOut",
              onUpdate: () => placeSparkle(travel.t),
            },
            3.02,
          );
          tl.to(sparkleInner, { opacity: 1, scale: 1.24, duration: 0.18, ease: "back.out(2)" }, 3.7);
          tl.to(sparkleInner, { opacity: 0.85, scale: 0.92, duration: 0.35, ease: "sine.out" }, 3.88);
        }

        if (reduced || paused) {
          tl.progress(1);
          if (sparkle && sparkleInner) {
            const end = evalCubicBezier(UNDERLINE_PTS, 0.68);
            sparkle.setAttribute("transform", `translate(${end.x.toFixed(2)}, ${end.y.toFixed(2)})`);
            gsap.set(sparkleInner, { opacity: 0.85, scale: 0.92 });
          }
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
  }, [paused, uid]);

  const kickerText = "Event management";

  return (
    <div ref={rootRef} className="gj-eh">
      <p className="gj-kicker gj-eh-kicker" aria-label={kickerText}>
        <span className="gj-eh-line gj-eh-line-left" aria-hidden="true" />
        <span className="gj-eh-kicker-wrap" aria-hidden="true">
          {kickerText.split("").map((ch, idx) => (
            <span key={idx} className="gj-eh-kicker-char">
              {ch === " " ? "\u00A0" : ch}
            </span>
          ))}
          <span className="gj-eh-kicker-sheen" />
        </span>
        <span className="gj-eh-line gj-eh-line-right" aria-hidden="true" />
      </p>

      <h1 id="gj-heading" className="gj-eh-heading">
        <span className="gj-eh-moments" aria-label="Moments">
          {"Moments".split("").map((ch, idx) => (
            <span key={idx} className="gj-eh-char" aria-hidden="true">
              {ch}
            </span>
          ))}
          <span className="gj-eh-moments-sweep" aria-hidden="true" />
        </span>

        <span className="gj-eh-script-wrap" aria-label="Made Timeless.">
          <svg
            className="gj-eh-script-svg"
            viewBox="0 0 700 148"
            fill="none"
            aria-hidden="true"
            role="presentation"
          >
            <defs>
              <linearGradient id={`gj-eh-gold-metal-${uid}`} x1="0%" y1="0%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#c6861d" />
                <stop offset="28%" stopColor="#f9e6a4" />
                <stop offset="52%" stopColor="#e5b346" />
                <stop offset="76%" stopColor="#fff7d4" />
                <stop offset="100%" stopColor="#b87815" />
              </linearGradient>
              <linearGradient
                id={`gj-eh-sheen-${uid}`}
                gradientUnits="userSpaceOnUse"
                x1="-220"
                y1="0"
                x2="-40"
                y2="70"
              >
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="50%" stopColor="#fffbe8" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id={`gj-eh-write-clip-${uid}`}>
                <rect className="gj-eh-write-rect" x="0" y="0" width="740" height="154" />
              </clipPath>
              <filter id={`gj-eh-shadow-${uid}`} x="-10%" y="-20%" width="120%" height="150%">
                <feDropShadow dx="0" dy="3.5" stdDeviation="4.5" floodColor="#040a06" floodOpacity="0.62" />
              </filter>
            </defs>

            {/* Subtle 3D extrusion depth */}
            <text
              className="gj-eh-script-text gj-eh-script-depth"
              x="6"
              y="104"
              dx="1.8"
              dy="3.0"
              fill="#281803"
              clipPath={`url(#gj-eh-write-clip-${uid})`}
            >
              Made Timeless.
            </text>

            {/* Golden calligraphy pen stroke-drawing layer */}
            <text
              className="gj-eh-script-text gj-eh-script-stroke"
              x="6"
              y="104"
              fill="none"
              stroke="#f7df94"
              strokeWidth="1.45"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              Made Timeless.
            </text>

            {/* Metallic champagne-gold gradient fill with delicate edge highlight */}
            <text
              className="gj-eh-script-text gj-eh-script-fill"
              x="6"
              y="104"
              fill={`url(#gj-eh-gold-metal-${uid})`}
              stroke="rgba(255, 245, 200, 0.35)"
              strokeWidth="0.4"
              filter={`url(#gj-eh-shadow-${uid})`}
              clipPath={`url(#gj-eh-write-clip-${uid})`}
            >
              Made Timeless.
            </text>

            {/* Travelling golden reflective light sweep */}
            <text
              className="gj-eh-script-text gj-eh-script-sheen"
              x="6"
              y="104"
              fill={`url(#gj-eh-sheen-${uid})`}
              clipPath={`url(#gj-eh-write-clip-${uid})`}
              opacity="0"
            >
              Made Timeless.
            </text>
          </svg>

          {/* Decorative golden curved underline + echo flourish + travelling sparkle */}
          <svg
            className="gj-eh-underline-svg"
            viewBox="0 0 595 50"
            fill="none"
            aria-hidden="true"
            role="presentation"
          >
            <defs>
              <linearGradient id={`gj-eh-line-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#b88222" stopOpacity="0.28" />
                <stop offset="48%" stopColor="#f8e196" stopOpacity="0.98" />
                <stop offset="74%" stopColor="#fff4cb" stopOpacity="1" />
                <stop offset="100%" stopColor="#d89e34" stopOpacity="0.42" />
              </linearGradient>
              <radialGradient id={`gj-eh-spark-grad-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fffdf2" stopOpacity="1" />
                <stop offset="42%" stopColor="#f6d880" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#d8a238" stopOpacity="0" />
              </radialGradient>
            </defs>

            <path
              className="gj-eh-underline"
              d={UNDERLINE_PATH}
              stroke={`url(#gj-eh-line-grad-${uid})`}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              className="gj-eh-echo"
              d={ECHO_PATH}
              stroke={`url(#gj-eh-line-grad-${uid})`}
              strokeWidth="1.05"
              strokeLinecap="round"
              opacity="0.78"
            />

            <g className="gj-eh-sparkle">
              <g className="gj-eh-sparkle-inner" opacity="0">
                <circle r="13" fill={`url(#gj-eh-spark-grad-${uid})`} />
                <path
                  d="M0 -8 L1.4 -1.4 L8 0 L1.4 1.4 L0 8 L-1.4 1.4 L-8 0 L-1.4 -1.4 Z"
                  fill="#fffaf0"
                />
              </g>
            </g>
          </svg>
        </span>
      </h1>

      <HeroSupporting
        pillars={["Celebrate", "Connect", "Cherish"]}
        lines={[
          [
            { text: "Beautifully planned celebrations for " },
            { text: "meaningful moments", highlight: true },
          ],
          [
            { text: " and " },
            { text: "unforgettable experiences", highlight: true },
            { text: "." },
          ],
        ]}
        paused={paused}
        taglineDelay={3.48}
        descDelay={3.72}
      />

      {/* 4.3 - 5.0s: Plan an Event button scale/fade + SVG gold border draw + travelling reflection */}
      <GoldPillButton label="Plan an Event" paused={paused} delay={4.3} onClick={onAction} />
    </div>
  );
}
