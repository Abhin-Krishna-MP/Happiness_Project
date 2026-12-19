"use client";

import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight, MapPin, Pause, Play } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { Logo } from "@/components/ui/logo";
import { ServicePanel, type PanelRequest } from "./service-panel";
import { chapters, clamp, copy, ease, segment, fallbacks, type Chapter } from "./timeline";
import type { Rig } from "./flight";
import dynamic from "next/dynamic";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "@fontsource-variable/cormorant-garamond/wght.css";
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
  const { catalog, enquiryOpen, whatsappModal } = useSiteState();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sync = useRef<() => void>(() => {});
  const opener = useRef<HTMLElement | null>(null);
  const locked = useRef(false);
  const progress = useRef(0);
  const active = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const success = useCallback(() => setReady(true), []);
  const failure = useCallback(() => setFailed(true), []);
  const [panel, setPanel] = useState<PanelRequest | null>(null);
  const ribbonFrame = useRef<Rig>({ progress: 0, paused: false, x: 0, y: 0, turn: 0 });
  const drag = useRef({ x: 0, turn: 0 });
  const go = useCallback(
    (id: Chapter, behavior?: ScrollBehavior) => {
      const node = track.current;
      if (!node || locked.current) return;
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
      const idx = segment(p);
      if (idx !== active.current) {
        active.current = idx;
        setChapter(idx);
      }
      const still = minimal();
      const light = 1 - ease(0.145, 0.215, p);
      host.style.setProperty("--gj-light", still ? (idx === 0 ? "1" : "0") : String(light));
      host.dataset.light = String(still ? idx === 0 : p < 0.173);
      host.style.setProperty("--gj-progress", String(p));
      const start = [0, 0.165, 0.427, 0.695, 0.95][idx];
      const end = [0.17, 0.43, 0.7, 0.955, 1][idx];
      const reveal = idx === 0 ? 1 : ease(start, start + (idx === 4 ? 0.035 : 0.06), p);
      const conceal = idx === 4 ? 1 : 1 - ease(end - 0.044, end, p);
      host.style.setProperty("--gj-copy", still ? "1" : String(reveal * conceal));
      host.style.setProperty("--gj-lift", still ? "0px" : `${(1 - reveal) * 22 - (1 - conceal) * 13}px`);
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
    };
    const resetPointer = () => {
      ribbonFrame.current.x = 0;
      ribbonFrame.current.y = 0;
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
  const destinations = ["munnar", "alleppey", "kochi"]
    .map((slug) => catalog.destinations.find((place) => place.slug === slug))
    .filter((place) => place !== undefined);
  const request = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (scene.id === "opening") go("tours");
    else open({ type: scene.id === "closing" ? "contact" : scene.id }, event.currentTarget);
  };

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
        <header className="gj-header">
          <button
            className="gj-brand"
            type="button"
            onClick={() => go("opening")}
            aria-label="Happiness Projects, opening"
          >
            <Logo />
          </button>
          <nav className="gj-top-nav" aria-label="Services">
            {chapters.slice(1, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={scene.id === item.id ? "true" : undefined}
                onClick={() => go(item.id)}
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
            Enquire <ArrowRight aria-hidden="true" />
          </button>
        </header>

        <section className="gj-copy" aria-labelledby="gj-heading" key={scene.id}>
          <p className="gj-kicker">{scene.label}</p>
          <h1 id="gj-heading">
            {scene.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
          {scene.description && <p className="gj-description">{scene.description}</p>}
          <div className="gj-actions">
            <button className="gj-button" type="button" onClick={request}>
              {scene.action} {chapter === 0 ? <ArrowDown aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
            </button>
            {scene.id === "vehicles" && (
              <button
                className="gj-text-button"
                type="button"
                onClick={(event) => open({ type: "estimator" }, event.currentTarget)}
              >
                Estimate fare
              </button>
            )}
          </div>
          {scene.id === "closing" && (
            <div className="gj-contact-inline">
              <a href={`tel:${catalog.settings.phoneE164}`}>{catalog.settings.phoneDisplay}</a>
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

        {scene.id === "tours" && destinations.length > 0 && (
          <div className="gj-hotspots" aria-label="Featured destinations">
            {destinations.map((place) => (
              <button
                key={place.slug}
                type="button"
                className="gj-hotspot"
                onClick={(event) => open({ type: "tours", destination: place.slug }, event.currentTarget)}
              >
                <MapPin size={14} aria-hidden="true" /> {place.name}
              </button>
            ))}
          </div>
        )}

        <div className="gj-bottom">
          <button
            className="gj-motion"
            type="button"
            aria-label={
              reduced ? "Reduced motion enabled by system preference" : paused ? "Resume motion" : "Pause motion"
            }
            title={reduced ? "Reduced motion enabled" : paused ? "Resume motion" : "Pause motion"}
            aria-pressed={paused || reduced}
            aria-disabled={reduced || undefined}
            onClick={() => {
              if (!reduced) setPaused((value) => !value);
            }}
          >
            {paused || reduced ? <Play aria-hidden="true" size={15} /> : <Pause aria-hidden="true" size={15} />}
          </button>
          <nav className="gj-rail" aria-label="Journey chapters">
            <span className="gj-rail-line" aria-hidden="true" />
            {chapters.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-current={scene.id === item.id ? "step" : undefined}
                onClick={() => go(item.id)}
              >
                <span className="gj-rail-dot" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
      {panel && <ServicePanel request={panel} onClose={close} estimator={estimator} />}
    </div>
  );
}
