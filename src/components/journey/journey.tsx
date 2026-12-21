"use client";

import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { Logo } from "@/components/ui/logo";
import { AssistantWidget } from "@/components/layout/assistant-widget";
import { waMessages } from "@/lib/whatsapp";
import { ServicePanel, type PanelRequest } from "./service-panel";
import { chapters, clamp, copy, ease, segment, fallbacks, type Chapter } from "./timeline";
import type { Rig } from "./flight";
import dynamic from "next/dynamic";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/manrope/wght.css";
import "./journey.css";

const World = dynamic(() => import("./world"), { ssr: false });
class StageBoundary extends Component<{ children: ReactNode; failed: () => void }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.failed();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

const aliases: Record<string, Chapter> = {
  home: "opening",
  discover: "tours",
  travel: "vehicles",
  celebrate: "events",
  kerala: "tours",
  create: "closing",
  remember: "closing",
};

export function Journey({ estimator }: { estimator: ReactNode }) {
  const { catalog, enquiryOpen, whatsappModal, openWhatsappPreview, assistantOpen, setAssistantOpen } = useSiteState();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sync = useRef<() => void>(() => {});
  const opener = useRef<HTMLElement | null>(null);
  const locked = useRef(false);
  const looping = useRef(false);
  const progress = useRef(0);
  const active = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const success = useCallback(() => setReady(true), []);
  const failure = useCallback(() => setFailed(true), []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroDone(true);
      return;
    }
    const timer = window.setTimeout(() => setIntroDone(true), 3100);
    return () => window.clearTimeout(timer);
  }, []);
  const [panel, setPanel] = useState<PanelRequest | null>(null);
  const ribbonFrame = useRef<Rig>({ progress: 0, paused: false, x: 0, y: 0, turn: 0 });
  const drag = useRef({ x: 0, turn: 0 });
  const go = useCallback(
    (id: Chapter, behavior?: ScrollBehavior) => {
      const node = track.current;
      if (!node || locked.current) return;
      setAutoPlay(false);
      const stop = chapters.find((item) => item.id === id)?.stop ?? 0;
      const top = window.scrollY + node.getBoundingClientRect().top;
      window.scrollTo({
        top: top + (node.offsetHeight - (stage.current?.offsetHeight ?? window.innerHeight)) * stop,
        behavior:
          behavior ?? (matchMedia("(prefers-reduced-motion: reduce)").matches || paused ? "instant" : "smooth"),
      });
    },
    [paused],
  );

  const open = useCallback((request: PanelRequest, trigger?: HTMLElement) => {
    setAutoPlay(false);
    window.scrollTo({ top: window.scrollY, behavior: "instant" });
    opener.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    locked.current = true;
    ribbonFrame.current.paused = true;
    ribbonFrame.current.invalidate?.();
    setPanel(request);
  }, []);

  const close = useCallback(() => {
    locked.current = false;
    setPanel(null);
    requestAnimationFrame(() => {
      if (opener.current?.isConnected && opener.current.getClientRects().length)
        opener.current.focus({ preventScroll: true });
      else stage.current?.querySelector<HTMLElement>(".gj-enquire")?.focus({ preventScroll: true });
      sync.current();
    });
  }, []);

  useEffect(() => {
    if (panel?.type === "estimator" && (enquiryOpen || whatsappModal.open)) close();
  }, [close, enquiryOpen, panel, whatsappModal.open]);

  useEffect(() => {
    if (!autoPlay || paused || reduced || panel) return;
    const node = track.current;
    const host = stage.current;
    if (!node || !host) return;
    const maxScroll = Math.max(1, node.offsetHeight - host.offsetHeight);
    const loopScroll = maxScroll * 0.955;
    if (window.scrollY >= loopScroll - 2) window.scrollTo({ top: 0, behavior: "instant" });

    let raf = 0;
    let last = performance.now();
    const speed = loopScroll / 24000; // ~24s full cinematic loop

    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const next = window.scrollY + dt * speed;
      if (next >= loopScroll) {
        window.scrollTo({ top: 0, behavior: "instant" });
      } else {
        window.scrollTo({ top: next, behavior: "instant" });
      }
      raf = requestAnimationFrame(step);
    };
    const cancel = () => setAutoPlay(false);
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) cancel();
    };
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", onKey);
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", onKey);
    };
  }, [autoPlay, paused, reduced, panel]);

  useEffect(() => {
    const host = stage.current;
    const rail = track.current;
    if (!host || !rail) return;
    let raf = 0;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const minimal = () => motion.matches || paused;

    function paint() {
      raf = 0;
      if (!host || !rail) return;
      if (!locked.current) {
        progress.current = clamp(
          -rail.getBoundingClientRect().top / Math.max(1, rail.offsetHeight - host.offsetHeight),
        );
      }
      const p = progress.current;
      if (!locked.current && !looping.current && p >= 0.955) {
        looping.current = true;
        window.scrollTo({ top: 0, behavior: "instant" });
        progress.current = 0;
        requestAnimationFrame(() => {
          looping.current = false;
        });
      }
      const pClamped = progress.current;
      const idx = segment(pClamped);
      if (idx !== active.current) {
        active.current = idx;
        setChapter(idx);
      }
      const still = minimal();
      const light = 1 - ease(0.145, 0.215, p);
      const decor = 1 - ease(0.005, 0.065, p);
      host.style.setProperty("--gj-light", still ? (idx === 0 ? "1" : "0") : String(light));
      host.style.setProperty("--gj-decor", still ? (idx === 0 ? "1" : "0") : String(decor));
      host.dataset.light = String(still ? idx === 0 : p < 0.173);
      host.style.setProperty("--gj-progress", String(p));
      const start = [0, 0.165, 0.427, 0.695, 0.95][idx];
      const end = [0.17, 0.43, 0.7, 0.955, 1][idx];
      const reveal = idx === 0 ? 1 : ease(start, start + (idx === 4 ? 0.035 : 0.06), p);
      const conceal = idx === 0 ? 1 - ease(0.015, 0.135, p) : idx === 4 ? 1 : 1 - ease(end - 0.055, end, p);
      host.style.setProperty("--gj-copy", still ? "1" : String(reveal * conceal));
      host.style.setProperty("--gj-lift", still ? "0px" : `${(1 - reveal) * 22 - (1 - conceal) * 18}px`);
      host.style.setProperty("--gj-clip", still ? "0%" : `${(1 - reveal) * 27 + (1 - conceal) * 29}%`);

      ribbonFrame.current.progress = still ? chapters[idx].stop : p;
      ribbonFrame.current.paused = still || locked.current;
      ribbonFrame.current.invalidate?.();
    }

    function invalidate() {
      if (!raf) raf = requestAnimationFrame(paint);
    }
    const onMotion = () => {
      setReduced(motion.matches);
      invalidate();
    };
    const pointer = (event: PointerEvent) => {
      if (minimal() || locked.current || event.pointerType !== "mouse") return;
      const x = event.clientX / host.clientWidth - 0.5;
      const y = event.clientY / host.clientHeight - 0.5;
      ribbonFrame.current.x = x;
      ribbonFrame.current.y = y;
      host.style.setProperty("--gj-px", x.toFixed(4));
      host.style.setProperty("--gj-py", y.toFixed(4));
    };
    const resetPointer = () => {
      ribbonFrame.current.x = 0;
      ribbonFrame.current.y = 0;
      host.style.setProperty("--gj-px", "0");
      host.style.setProperty("--gj-py", "0");
    };

    sync.current = invalidate;
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      trigger: rail,
      start: "top top",
      end: "bottom bottom",
      onUpdate: invalidate,
      onRefresh: invalidate,
    });
    window.addEventListener("resize", invalidate);
    motion.addEventListener("change", onMotion);
    host.addEventListener("pointermove", pointer);
    host.addEventListener("pointerleave", resetPointer);
    const visibility = () => {
      host.dataset.hidden = String(document.hidden);
    };
    document.addEventListener("visibilitychange", visibility);
    resetPointer();
    visibility();
    onMotion();
    paint();
    host.dataset.ready = "true";
    return () => {
      cancelAnimationFrame(raf);
      trigger.kill();
      window.removeEventListener("resize", invalidate);
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", visibility);
      host.removeEventListener("pointermove", pointer);
      host.removeEventListener("pointerleave", resetPointer);
    };
  }, [paused]);

  const initialGo = useRef(go);
  useEffect(() => {
    const followHash = () => {
      const hash = location.hash.slice(1);
      if (hash === "estimator" || hash === "plan") {
        open({ type: "estimator" });
        return;
      }
      const id = chapters.find((item) => item.id === hash)?.id ?? aliases[hash];
      if (id) initialGo.current(id, "instant");
    };
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [open]);

  const scene = copy[chapter];
  const request = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (scene.id === "opening") open({ type: "tours" }, event.currentTarget);
    else open({ type: scene.id === "closing" ? "contact" : scene.id }, event.currentTarget);
  };
  const topNavItems: { label: string; target?: Chapter; active: boolean; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void }[] = [
    { label: "Home", target: "opening", active: scene.id === "opening", onClick: () => go("opening") },
    { label: "Fleet", target: "vehicles", active: scene.id === "vehicles", onClick: () => go("vehicles") },
    { label: "Services", target: "tours", active: scene.id === "tours" || scene.id === "events", onClick: () => go("tours") },
    { label: "Contact", active: panel?.type === "contact", onClick: (e) => open({ type: "contact" }, e.currentTarget) },
  ];
  const serviceRail = [
    { num: "01", id: "tours" as Chapter, label: "TOURS", aria: "Tours", start: 0, span: 0.43 },
    { num: "02", id: "vehicles" as Chapter, label: "VEHICLES", aria: "Vehicles", start: 0.43, span: 0.27 },
    { num: "03", id: "events" as Chapter, label: "EVENTS", aria: "Events", start: 0.7, span: 0.255 },
  ];

  function rotate(node: HTMLElement, angle: number) {
    const r = ribbonFrame.current;
    r.turn = Math.max(-0.698, Math.min(0.698, angle));
    node.setAttribute("aria-valuenow", String(Math.round((r.turn * 180) / Math.PI)));
    r.invalidate?.();
  }
  const fallback = fallbacks[scene.id];
  return (
    <div className="gj" ref={track}>
      <div
        className="gj-stage"
        ref={stage}
        data-light="true"
        data-paused={paused || reduced}
        data-entered={(ready || failed) && introDone}
        data-chapter={scene.id}
        data-renderer={failed ? "fallback" : ready ? "webgl" : "loading"}
      >
        {(!ready || failed) && (
          <picture key={"fallback-" + scene.id} className="gj-fallback" aria-hidden="true">
            {failed && (
              <source media="(max-aspect-ratio:3/4)" srcSet={"/journey/" + scene.id + "-portrait.webp"} />
            )}
            <img
              alt=""
              src={failed ? "/journey/" + scene.id + ".webp" : "/story/studio.webp"}
              fetchPriority="high"
              onError={(event) => {
                const node = event.currentTarget;
                node.parentElement?.querySelector("source")?.removeAttribute("srcset");
                if (!node.src.endsWith(fallback)) node.src = fallback;
              }}
            />
          </picture>
        )}
        {!failed && (
          <div className="gj-world" aria-hidden="true">
            <StageBoundary failed={failure}>
              <World rig={ribbonFrame} loaded={success} failed={failure} still={paused || reduced || !!panel} />
            </StageBoundary>
          </div>
        )}
        {scene.id === "vehicles" && !failed && (
          <div
            className="gj-orbit"
            role="slider"
            tabIndex={0}
            aria-label="Rotate vehicle"
            aria-valuemin={-40}
            aria-valuemax={40}
            aria-valuenow={Math.round((ribbonFrame.current.turn * 180) / Math.PI)}
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, turn: ribbonFrame.current.turn };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                rotate(e.currentTarget, drag.current.turn + (e.clientX - drag.current.x) * 0.008);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                rotate(e.currentTarget, ribbonFrame.current.turn + (e.key === "ArrowLeft" ? -0.12 : 0.12));
              }
            }}
          />
        )}
        <div className="gj-atmosphere" aria-hidden="true" />
        <div className="gj-grade" aria-hidden="true" />
        {/* Opening-only exact extracted corner foliage & etched heritage skyline */}
        <div className="gj-opening-decor" aria-hidden="true">
          <img src="/journey/ui/leaf-tl.webp" alt="" className="gj-leaf-tl" />
          <img src="/journey/ui/leaf-tr.webp" alt="" className="gj-leaf-tr" />
          <img src="/journey/ui/heritage-skyline.webp" alt="" className="gj-skyline" />
          <img src="/journey/ui/leaf-bl.webp" alt="" className="gj-leaf-bl" />
        </div>
        <header className="gj-header">
          <button
            className="gj-brand"
            type="button"
            onClick={() => go("opening")}
            aria-label="Happiness Project, opening"
          >
            <Logo variant="lockup" />
          </button>
          <nav className="gj-top-nav" aria-label="Primary navigation">
            {topNavItems.map((item) => (
              <button
                key={item.label}
                type="button"
                aria-current={item.active ? "page" : undefined}
                onClick={item.onClick}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <button
            className="gj-button gj-enquire"
            type="button"
            onClick={(event) =>
              open(
                { type: scene.id === "opening" || scene.id === "closing" ? "contact" : scene.id },
                event.currentTarget,
              )
            }
          >
            <span>Enquire</span>
            <svg width="24" height="14" viewBox="0 0 24 14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 7h21M16 1l6 6-6 6" />
            </svg>
          </button>
        </header>

        <section className={scene.id === "opening" ? "gj-copy gj-copy-opening" : "gj-copy"} aria-labelledby="gj-heading" key={scene.id}>
          {scene.label && <p className="gj-kicker">{scene.label}</p>}
          <h1 id="gj-heading">
            {scene.lines.map((line, i) => (
              <span key={line} className={scene.id === "opening" ? `gj-line-${i}` : `gj-sline-${i}`}>
                {line}
              </span>
            ))}
          </h1>
          {scene.id === "opening" && (
            <svg className="gj-gold-swoosh" viewBox="0 0 260 28" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="gj-swoosh-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#c78312" />
                  <stop offset="50%" stopColor="#eab035" />
                  <stop offset="100%" stopColor="#cf8b18" />
                </linearGradient>
              </defs>
              <path d="M4 22 C74 10, 168 4, 254 5 C170 9, 76 16, 4 22 Z" fill="url(#gj-swoosh-grad)" />
            </svg>
          )}
          {(scene.id === "tours" || scene.id === "vehicles" || scene.id === "events") && (
            <svg className="gj-tours-swoosh" viewBox="0 0 300 48" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="gj-tours-swoosh-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#b8831f" />
                  <stop offset="38%" stopColor="#f8df8c" />
                  <stop offset="68%" stopColor="#fff3c4" />
                  <stop offset="100%" stopColor="#d9a434" stopOpacity="0.65" />
                </linearGradient>
                <radialGradient id="gj-star-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="40%" stopColor="#ffe590" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#e5b340" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path
                d="M4 34 C72 16, 152 38, 256 14 C156 44, 74 23, 4 34 Z"
                fill="url(#gj-tours-swoosh-grad)"
              />
              {scene.id === "tours" ? (
                <g className="gj-swoosh-plane" transform="translate(256, 3) rotate(-16) scale(1.15)">
                  <path
                    d="M20 7.5 L12.5 9.2 L7.2 1.8 L5.2 2.2 L8.3 9.8 L3.2 10.6 L1.5 8.2 L0 8.5 L1.8 12.2 L0.8 15.8 L2.3 15.9 L3.8 13.3 L8.8 13.4 L6.4 20.5 L8.4 20.6 L13.1 12.8 L20.4 10.8 C21.8 10.4 22.3 9.3 22 8.5 C21.7 7.8 21 7.3 20 7.5 Z"
                    fill="#ffe484"
                  />
                </g>
              ) : (
                <>
                  <g className="gj-swoosh-star gj-swoosh-star-a" transform="translate(196, 24)">
                    <circle r="11" fill="url(#gj-star-glow)" />
                    <path d="M0 -8 L1.4 -1.4 L8 0 L1.4 1.4 L0 8 L-1.4 1.4 L-8 0 L-1.4 -1.4 Z" fill="#fffdf2" />
                  </g>
                  <g className="gj-swoosh-star gj-swoosh-star-b" transform="translate(112, 27)">
                    <circle r="7.5" fill="url(#gj-star-glow)" />
                    <path d="M0 -5.5 L1 -1 L5.5 0 L1 1 L0 5.5 L-1 1 L-5.5 0 L-1 -1 Z" fill="#fffdf2" />
                  </g>
                </>
              )}
            </svg>
          )}
          {scene.id === "tours" && (
            <p className="gj-tours-pillars" aria-label="Travel, Explore, Unwind">
              <span>Travel</span>
              <span className="gj-pillar-dot" aria-hidden="true">•</span>
              <span>Explore</span>
              <span className="gj-pillar-dot" aria-hidden="true">•</span>
              <span>Unwind</span>
            </p>
          )}
          {scene.description && (
            <p className="gj-description">
              {scene.description.split("\n").map((part, idx, arr) => (
                <span key={part}>
                  {part}
                  {idx < arr.length - 1 && <br />}
                </span>
              ))}
            </p>
          )}
          <div className="gj-actions">
            {scene.id === "opening" ? (
              <button className="gj-book-btn" type="button" onClick={request}>
                <span className="gj-book-label">{scene.action}</span>
                <span className="gj-book-arrow" aria-hidden="true">
                  <svg width="22" height="14" viewBox="0 0 24 14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 7h21M16 1l6 6-6 6" />
                  </svg>
                </span>
              </button>
            ) : (
              <button className="gj-button" type="button" onClick={request}>
                {scene.action} <ArrowRight aria-hidden="true" />
              </button>
            )}
          </div>
          {scene.id === "closing" && (
            <div className="gj-contact-inline">
              <a href={`tel:${catalog.settings.phoneE164}`}>{catalog.settings.phoneDisplay}</a>
              <a href="/journey/kerala/credits.txt" target="_blank" rel="noreferrer">3D credits</a>
              {Object.entries(catalog.settings.social)
                .filter(([, url]) => Boolean(url))
                .map(([name, url]) => (
                  <a key={name} href={url}>
                    {name}
                  </a>
                ))}
            </div>
          )}
        </section>

        <div className="gj-float-stack" aria-label="Quick contact">
          <button
            type="button"
            className="gj-float-btn"
            aria-label="Chat on WhatsApp"
            title="WhatsApp"
            onClick={() => openWhatsappPreview(waMessages.general(), "General Enquiry")}
          >
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 25l1.8-6A11 11 0 1 1 9 23.2z" />
              <path d="M10 9c-1 2 0 5 3 8s6 4 8 3c.5-1 .3-1.7-.3-2l-2-1c-.6-.2-1 .3-1.4.8-1.5-.6-3.2-2.3-3.8-3.8.5-.4 1-.8.8-1.4l-1-2c-.3-.6-1-.8-2.3-.6z" fill="currentColor" stroke="none" />
            </svg>
          </button>
          <a
            href={`tel:${catalog.settings.phoneE164}`}
            className="gj-float-btn"
            aria-label={`Call ${catalog.settings.phoneDisplay}`}
            title="Call"
          >
            <svg width="23" height="23" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true">
              <path d="M6 2l4 1 1 5-3 2c1.6 3.4 4.6 6.4 8 8l2-3 5 1 1 4c0 2-2 4-4 4C10 24 2 16 2 6c0-2 2-4 4-4z" />
            </svg>
          </a>
          <button
            type="button"
            className="gj-float-btn"
            aria-label={assistantOpen ? "Close Travel Concierge" : "Open Travel Concierge"}
            aria-expanded={assistantOpen}
            title="Travel Concierge"
            onClick={() => setAssistantOpen(!assistantOpen)}
          >
            <svg width="25" height="25" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">
              <defs>
                <mask id="gj-bot-mask">
                  <rect width="28" height="28" fill="#fff" />
                  <circle cx="10" cy="15" r="2.2" fill="#000" />
                  <circle cx="18" cy="15" r="2.2" fill="#000" />
                </mask>
              </defs>
              <g mask="url(#gj-bot-mask)">
                <rect x="4" y="8" width="20" height="15" rx="5" />
                <rect x="13" y="3" width="2" height="5" />
                <circle cx="14" cy="3" r="2" />
                <rect x="1" y="13" width="3" height="5" rx="1.5" />
                <rect x="24" y="13" width="3" height="5" rx="1.5" />
              </g>
            </svg>
          </button>
        </div>

        <div className="gj-bottom">
          <div className="gj-bottom-pill">
            <button
              className="gj-motion"
              type="button"
              aria-label={
                reduced
                  ? "Reduced motion enabled by system preference"
                  : autoPlay
                    ? "Pause auto-scroll"
                    : "Play journey"
              }
              title={reduced ? "Reduced motion enabled" : autoPlay ? "Pause auto-scroll" : "Play journey"}
              aria-pressed={autoPlay}
              aria-disabled={reduced || undefined}
              onClick={() => {
                if (reduced) return;
                setPaused(false);
                setAutoPlay((value) => !value);
              }}
            >
              {autoPlay && !reduced ? (
                <svg width="18" height="20" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
                  <rect x="3" y="2" width="5" height="18" rx="1" />
                  <rect x="12" y="2" width="5" height="18" rx="1" />
                </svg>
              ) : (
                <svg width="18" height="20" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
                  <path d="M5 2l12 9-12 9z" />
                </svg>
              )}
            </button>
            <nav className="gj-rail" aria-label="Journey chapters">
              {serviceRail.map((item) => (
                <div key={item.id} className="gj-rail-seg">
                  <button
                    type="button"
                    aria-label={item.aria}
                    aria-current={scene.id === item.id ? "step" : undefined}
                    onClick={() => go(item.id)}
                  >
                    <span className="gj-rail-num" aria-hidden="true">{item.num}</span>
                    <span className="gj-rail-label">{item.label}</span>
                  </button>
                  <span className="gj-rail-track" aria-hidden="true">
                    <b
                      style={{
                        width: `calc(clamp(0, (var(--gj-progress, 0) - ${item.start}) / ${item.span}, 1) * 100%)`,
                      }}
                    />
                  </span>
                  <span className="gj-rail-sep" aria-hidden="true" />
                </div>
              ))}
            </nav>
          </div>
        </div>
        <div className="gj-preloader" data-done={(ready || failed) && introDone} aria-hidden="true">
          <div className="gj-preloader-inner">
            <div className="gj-preloader-halo" />
            <div className="gj-preloader-orbit" />
            <div className="gj-preloader-logo">
              <img src="/brand/logo-lockup-nobird.png" alt="" width={800} height={413} />
              <img src="/brand/logo-bird-layer.png" alt="" width={800} height={413} className="gj-preloader-bird-perch" />
              <span className="gj-preloader-sparkle" aria-hidden="true" />
              <svg className="gj-preloader-bird-flyer" viewBox="0 0 93 98" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="gj-bird-body-grad" x1="8" y1="96" x2="78" y2="28" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#0e6487" />
                    <stop offset="32%" stopColor="#0d8290" />
                    <stop offset="68%" stopColor="#1ca08c" />
                    <stop offset="100%" stopColor="#58ba8d" />
                  </linearGradient>
                  <linearGradient id="gj-bird-wing-front-grad" x1="2" y1="12" x2="46" y2="54" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#0c858b" />
                    <stop offset="50%" stopColor="#11988e" />
                    <stop offset="100%" stopColor="#26aa89" />
                  </linearGradient>
                  <linearGradient id="gj-bird-wing-back-grad" x1="33" y1="1" x2="48" y2="38" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#7ec997" />
                    <stop offset="50%" stopColor="#3ca882" />
                    <stop offset="100%" stopColor="#1a928a" />
                  </linearGradient>
                  <linearGradient id="gj-bird-feather-edge" x1="0" y1="12" x2="36" y2="44" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#075469" />
                    <stop offset="100%" stopColor="#108882" />
                  </linearGradient>
                  <linearGradient id="gj-bird-throat-sheen" x1="56" y1="30" x2="66" y2="54" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#9ce0ad" stopOpacity="0.72" />
                    <stop offset="55%" stopColor="#2fb58e" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0c6f82" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <g className="gj-bird-rig">
                  <g className="gj-wing gj-wing-back">
                    <path
                      d="M47 36 C45 24, 39.5 10.5, 33 1 C27.5 8.5, 25 17, 26.5 25.5 C33.5 27.5, 41 30.5, 47 36 Z"
                      fill="url(#gj-bird-wing-back-grad)"
                    />
                    <g className="gj-wing-back-tips gj-bird-flight-detail">
                      <path
                        d="M33 1 C30.5 7, 29 14, 29.5 21 C31.5 18, 33.5 10, 33 1 Z"
                        fill="#b8e8bf"
                        opacity="0.38"
                      />
                      <path
                        d="M28.5 11.5 C26.5 15.5, 26 20, 27 25 M32.5 8 C31.5 13, 31.5 19, 32.5 24 M36.5 10 C36.5 15, 37 21, 38.5 26"
                        stroke="#197870"
                        strokeWidth="0.9"
                        strokeLinecap="round"
                        opacity="0.42"
                      />
                    </g>
                  </g>
                  <g className="gj-tail-fan gj-bird-flight-detail">
                    <path
                      d="M27 66 C17 73, 9 82, 2.5 92.5 C10 86, 17 79, 25 74 Z"
                      fill="#0b627f"
                      opacity="0.78"
                    />
                  </g>
                  <g className="gj-bird-feet gj-bird-flight-detail" stroke="#0d4a58" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M47 64 L45 70 M45 70 L42 71 M45 70 L46 72" />
                    <path d="M51 62 L50 68 M50 68 L47 69 M50 68 L51 70" />
                  </g>
                  <path
                    className="gj-bird-body"
                    d="M7 97 C10.5 81, 16.5 68.5, 27.5 58 C34 52, 41 44, 47 36 C50 32, 54 30, 58 28 C62 26, 66 27, 70 30 C76 31, 83 30.5, 91 31.3 C84 32.8, 77 33.4, 71 35 C67 37, 65 41, 63 47 C61 55, 57 62, 49 67 C41 72, 31 73, 22 79 C15 84, 10 90, 7 97 Z"
                    fill="url(#gj-bird-body-grad)"
                  />
                  <path
                    className="gj-bird-flight-detail"
                    d="M66 31 C68 35, 65 44, 60 52 C56 58, 51 62, 46 65 C51 60, 56 53, 59 44 C61 38, 62 33, 66 31 Z"
                    fill="url(#gj-bird-throat-sheen)"
                  />
                  <path
                    className="gj-bird-flight-detail"
                    d="M71 31.5 C78 30.9, 85 30.8, 91.5 31.3 C85 32.3, 78 32.8, 71.5 33.4 Z"
                    fill="#144955"
                    opacity="0.72"
                  />
                  <g className="gj-bird-flight-detail">
                    <circle cx="64.2" cy="31.2" r="1.7" fill="#0d2a33" />
                    <circle cx="64.8" cy="30.6" r="0.6" fill="#f7fffb" />
                  </g>
                  <g className="gj-wing gj-wing-front">
                    <path
                      d="M46 39 C40 31, 30 25.5, 19 21.5 C10.5 18.5, 4.5 14.5, 1 11 C1.8 23.5, 4.8 35.5, 11.5 44.5 C18 52.5, 25.5 55.8, 31 56 C37 51, 42 45, 46 39 Z"
                      fill="url(#gj-bird-wing-front-grad)"
                    />
                    <g className="gj-wing-front-tips gj-bird-flight-detail">
                      <path
                        d="M1 11 C8.5 18.5, 19 24.5, 34 30.5 C23.5 26.5, 12 22.5, 2.5 16.5 Z"
                        fill="url(#gj-bird-feather-edge)"
                        opacity="0.52"
                      />
                      <path
                        d="M4.5 24.5 C12 31.5, 21 36, 33 40 M6.5 33.5 C13.5 39, 21.5 43.5, 30.5 46.5 M10.5 42 C16.5 46.5, 23 50, 29.5 52.5"
                        stroke="#0a5a68"
                        strokeWidth="0.95"
                        strokeLinecap="round"
                        opacity="0.44"
                      />
                      <path
                        d="M1.2 11.2 C2.8 17.5, 6 22.5, 11 26.5 C6.5 21, 4.2 16, 3.2 11.8 Z"
                        fill="#78d4aa"
                        opacity="0.34"
                      />
                    </g>
                  </g>
                </g>
              </svg>
            </div>
            <div className="gj-preloader-bar">
              <span />
            </div>
          </div>
        </div>
      </div>
      <AssistantWidget hideTrigger />
      {panel && <ServicePanel request={panel} onClose={close} estimator={estimator} />}
    </div>
  );
}
