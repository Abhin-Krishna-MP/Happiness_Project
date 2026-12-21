"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { cubicPathD, evalCubicBezier, type CubicPts } from "./hero-shared";
import { GoldPillButton } from "./gold-pill-button";
import { HeroSupporting } from "./hero-supporting";

type VehiclesHeroProps = {
  paused: boolean;
  onAction: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const UNDERLINE_PTS: CubicPts = [
  [10, 32],
  [155, 8],
  [355, 42],
  [536, 18],
];
const UNDERLINE_PATH = cubicPathD(UNDERLINE_PTS);

export function VehiclesHero({ paused, onAction }: VehiclesHeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");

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
        const lines = root.querySelectorAll<HTMLElement>(".gj-vh-line");
        const kickerChars = root.querySelectorAll<HTMLElement>(".gj-vh-kicker-char");
        const kickerSheen = root.querySelector<HTMLElement>(".gj-vh-kicker-sheen");
        const travelChars = root.querySelectorAll<HTMLElement>(".gj-vh-char");
        const travelSweep = root.querySelector<HTMLElement>(".gj-vh-travel-sweep");
        const scriptWrap = root.querySelector<HTMLElement>(".gj-vh-script-wrap");
        const strokeText = root.querySelector<SVGTextElement>(".gj-vh-script-stroke");
        const depthText = root.querySelector<SVGTextElement>(".gj-vh-script-depth");
        const fillText = root.querySelector<SVGTextElement>(".gj-vh-script-fill");
        const writeClipRect = root.querySelector<SVGRectElement>(".gj-vh-write-rect");
        const sheenGrad = root.querySelector<SVGLinearGradientElement>(`#gj-vh-sheen-${uid}`);
        const sheenText = root.querySelector<SVGTextElement>(".gj-vh-script-sheen");
        const underline = root.querySelector<SVGPathElement>(".gj-vh-underline");
        const sparkle = root.querySelector<SVGGElement>(".gj-vh-sparkle");
        const sparkleInner = root.querySelector<SVGGElement>(".gj-vh-sparkle-inner");

        const underlineLen = underline?.getTotalLength() ?? 540;
        if (underline) {
          underline.style.strokeDasharray = `${underlineLen}`;
          underline.style.strokeDashoffset = `${underlineLen}`;
        }

        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        // Motion 2 (Vehicles): Aerodynamic Y-Vane Carousel Swing & Torsional Blade Turn
        if (lines.length) {
          tl.fromTo(
            lines,
            { scaleX: 0, opacity: 0, z: -120, rotateY: 45, transformPerspective: 1100 },
            { scaleX: 1, opacity: 1, z: 16, rotateY: 0, duration: 0.56 },
            0,
          );
        }
        if (kickerChars.length) {
          tl.fromTo(
            kickerChars,
            {
              opacity: 0,
              rotateY: -92,
              z: -120,
              x: 12,
              transformPerspective: 1100,
              transformOrigin: "left center",
            },
            { opacity: 1, rotateY: 0, z: 18, x: 0, duration: 0.48, stagger: 0.022 },
            0.06,
          );
        }
        if (kickerSheen) {
          tl.fromTo(
            kickerSheen,
            { xPercent: -120, opacity: 0 },
            { xPercent: 220, opacity: 0.9, duration: 0.72, ease: "power2.inOut" },
            0.35,
          );
          tl.to(kickerSheen, { opacity: 0, duration: 0.15 }, 0.95);
        }

        // "Travel": Characters pivot sharply out of edge-on Y-blades into 3D relief
        if (travelChars.length) {
          tl.fromTo(
            travelChars,
            { opacity: 0 },
            { opacity: 1, duration: 0.22, stagger: 0.048, ease: "power2.out" },
            0.08,
          );
          tl.fromTo(
            travelChars,
            {
              x: 68,
              z: -340,
              rotateY: 96,
              rotateZ: -7,
              skewY: -4,
              filter: "blur(5px)",
              transformPerspective: 1050,
              transformOrigin: "0% 50% -48px",
            },
            {
              x: 0,
              z: 38,
              rotateY: 0,
              rotateZ: 0,
              skewY: 0,
              filter: "blur(0px)",
              duration: 0.84,
              stagger: 0.048,
              ease: "back.out(1.25)",
              clearProps: "filter",
            },
            0.08,
          );
        }
        if (travelSweep) {
          tl.fromTo(
            travelSweep,
            { xPercent: -110, opacity: 0 },
            { xPercent: 180, opacity: 0.75, duration: 0.68, ease: "power2.inOut" },
            0.62,
          );
          tl.to(travelSweep, { opacity: 0, duration: 0.2 }, 1.12);
        }

        // "Beautifully.": Oblique wing turn from deep left Z-gate into golden sculptural relief
        if (scriptWrap) {
          tl.fromTo(scriptWrap, { opacity: 0 }, { opacity: 1, duration: 0.26, ease: "power2.out" }, 0.28);
          tl.fromTo(
            scriptWrap,
            {
              x: -54,
              z: -340,
              scale: 0.8,
              rotateY: -56,
              rotateZ: -4,
              filter: "blur(4px)",
              transformPerspective: 1050,
              transformOrigin: "12% 55% -150px",
            },
            {
              x: 0,
              z: 54,
              scale: 1,
              rotateY: 0,
              rotateZ: 0,
              filter: "blur(0px)",
              duration: 1.04,
              ease: "power3.out",
              clearProps: "filter",
            },
            0.28,
          );
        }

        // Animation C: "Beautifully." calligraphy pen reveal -> metallic champagne-gold gradient -> sheen -> underline + travelling sparkle
        if (strokeText) {
          tl.fromTo(
            strokeText,
            { strokeDashoffset: 720, opacity: 0.95 },
            { strokeDashoffset: 0, duration: 1.08, ease: "power2.inOut" },
            0.44,
          );
        }
        if (writeClipRect) {
          tl.fromTo(
            writeClipRect,
            { attr: { width: 0 } },
            { attr: { width: 640 }, duration: 0.98, ease: "power2.inOut" },
            0.58,
          );
        }
        if (fillText) {
          tl.fromTo(fillText, { opacity: 0.16 }, { opacity: 1, duration: 0.58 }, 0.82);
        }
        if (depthText) {
          tl.fromTo(depthText, { opacity: 0 }, { opacity: 0.86, duration: 0.55 }, 0.9);
        }
        if (strokeText) {
          tl.to(strokeText, { opacity: 0.3, duration: 0.45 }, 1.24);
        }

        // Reflective golden sweep across "beautifully."
        if (sheenGrad && sheenText) {
          tl.fromTo(sheenText, { opacity: 0 }, { opacity: 0.88, duration: 0.18 }, 1.26);
          tl.fromTo(
            sheenGrad,
            { attr: { x1: -220, x2: -40 } },
            { attr: { x1: 640, x2: 820 }, duration: 0.92, ease: "power2.inOut" },
            1.28,
          );
          tl.to(sheenText, { opacity: 0, duration: 0.25 }, 2.02);
        }

        // Sweeping underline draw + sparkle travelling along the Bezier curve + soft finish glow
        if (underline) {
          tl.to(underline, { strokeDashoffset: 0, duration: 0.92, ease: "power2.inOut" }, 1.32);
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
            { opacity: 1, scale: 1.08, duration: 0.2 },
            1.32,
          );
          tl.to(
            travel,
            {
              t: 0.72,
              duration: 0.95,
              ease: "power2.inOut",
              onUpdate: () => placeSparkle(travel.t),
            },
            1.34,
          );
          tl.to(sparkleInner, { opacity: 0.85, scale: 0.92, duration: 0.4, ease: "sine.out" }, 2.28);
        }

        if (reduced || paused) {
          tl.progress(1);
          if (sparkle && sparkleInner) {
            const end = evalCubicBezier(UNDERLINE_PTS, 0.72);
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

  const kickerText = "Vehicle booking";

  return (
    <div ref={rootRef} className="gj-vh">
      <p className="gj-kicker gj-vh-kicker" aria-label={kickerText}>
        <span className="gj-vh-line gj-vh-line-left" aria-hidden="true" />
        <span className="gj-vh-kicker-wrap" aria-hidden="true">
          {kickerText.split("").map((ch, idx) => (
            <span key={idx} className="gj-vh-kicker-char">
              {ch === " " ? "\u00A0" : ch}
            </span>
          ))}
          <span className="gj-vh-kicker-sheen" />
        </span>
        <span className="gj-vh-line gj-vh-line-right" aria-hidden="true" />
      </p>

      <h1 id="gj-heading" className="gj-vh-heading">
        <span className="gj-vh-travel" aria-label="Travel">
          {"Travel".split("").map((ch, idx) => (
            <span key={idx} className="gj-vh-char" aria-hidden="true">
              <span className="gj-3d-face">{ch}</span>
            </span>
          ))}
          <span className="gj-vh-travel-sweep" aria-hidden="true" />
        </span>

        <span className="gj-vh-script-wrap" aria-label="Beautifully.">
          <svg
            className="gj-vh-script-svg"
            viewBox="0 0 600 148"
            fill="none"
            aria-hidden="true"
            role="presentation"
          >
            <defs>
              <linearGradient id={`gj-vh-gold-metal-${uid}`} x1="0%" y1="0%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#c6861d" />
                <stop offset="28%" stopColor="#f9e6a4" />
                <stop offset="52%" stopColor="#e5b346" />
                <stop offset="76%" stopColor="#fff7d4" />
                <stop offset="100%" stopColor="#b87815" />
              </linearGradient>
              <linearGradient
                id={`gj-vh-sheen-${uid}`}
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
              <clipPath id={`gj-vh-write-clip-${uid}`}>
                <rect className="gj-vh-write-rect" x="0" y="0" width="640" height="154" />
              </clipPath>
              <filter id={`gj-vh-shadow-${uid}`} x="-10%" y="-20%" width="120%" height="150%">
                <feDropShadow dx="0" dy="3.5" stdDeviation="4.5" floodColor="#040a06" floodOpacity="0.62" />
              </filter>
            </defs>

            {/* Deeper 3D extrusion bevel */}
            <text
              className="gj-vh-script-text gj-vh-script-depth"
              x="8"
              y="104"
              dx="2.6"
              dy="4.2"
              fill="#221402"
              clipPath={`url(#gj-vh-write-clip-${uid})`}
            >
              Beautifully.
            </text>

            {/* Golden calligraphy pen stroke-drawing layer */}
            <text
              className="gj-vh-script-text gj-vh-script-stroke"
              x="8"
              y="104"
              fill="none"
              stroke="#f7df94"
              strokeWidth="1.45"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              Beautifully.
            </text>

            {/* Metallic champagne-gold gradient fill */}
            <text
              className="gj-vh-script-text gj-vh-script-fill"
              x="8"
              y="104"
              fill={`url(#gj-vh-gold-metal-${uid})`}
              filter={`url(#gj-vh-shadow-${uid})`}
              clipPath={`url(#gj-vh-write-clip-${uid})`}
            >
              Beautifully.
            </text>

            {/* Travelling golden reflective light sweep */}
            <text
              className="gj-vh-script-text gj-vh-script-sheen"
              x="8"
              y="104"
              fill={`url(#gj-vh-sheen-${uid})`}
              clipPath={`url(#gj-vh-write-clip-${uid})`}
              opacity="0"
            >
              Beautifully.
            </text>
          </svg>

          {/* Decorative golden S-underline + travelling sparkle */}
          <svg
            className="gj-vh-underline-svg"
            viewBox="0 0 550 50"
            fill="none"
            aria-hidden="true"
            role="presentation"
          >
            <defs>
              <linearGradient id={`gj-vh-line-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#b88222" stopOpacity="0.3" />
                <stop offset="48%" stopColor="#f8e196" stopOpacity="0.98" />
                <stop offset="76%" stopColor="#fff4cb" stopOpacity="1" />
                <stop offset="100%" stopColor="#d89e34" stopOpacity="0.45" />
              </linearGradient>
              <radialGradient id={`gj-vh-spark-grad-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fffdf2" stopOpacity="1" />
                <stop offset="40%" stopColor="#f6d880" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#d8a238" stopOpacity="0" />
              </radialGradient>
            </defs>

            <path
              className="gj-vh-underline"
              d={UNDERLINE_PATH}
              stroke={`url(#gj-vh-line-grad-${uid})`}
              strokeWidth="2.1"
              strokeLinecap="round"
            />

            <g className="gj-vh-sparkle">
              <g className="gj-vh-sparkle-inner" opacity="0">
                <circle r="13" fill={`url(#gj-vh-spark-grad-${uid})`} />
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
        variant="vehicles"
        pillars={["Ride", "Discover", "Arrive"]}
        lines={[
          [
            { text: "Comfortable rides for " },
            { text: "every journey", highlight: true },
            { text: ", with" },
          ],
          [
            { text: " reliable vehicles", highlight: true },
            { text: " and seamless travel experiences." },
          ],
        ]}
        paused={paused}
        taglineDelay={1.5}
        descDelay={1.74}
      />

      <GoldPillButton variant="vehicles" label="Find a Vehicle" paused={paused} delay={1.98} onClick={onAction} />
    </div>
  );
}
