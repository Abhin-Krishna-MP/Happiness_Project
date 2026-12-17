"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Expand, Heart, Minimize2, Pause, Play, RotateCcw, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import { DESTINATION_EDITORIAL } from "@/lib/content/editorial";
import type { Destination } from "@/lib/content/types";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { districtPaths, getMapPins, MAP_HEIGHT, MAP_TILT, MAP_WIDTH, type MapPin, type MapSlug, type OrbitKey } from "./kerala-map-data";
import styles from "./route-orb.module.css";

const WebGLMap = dynamic(() => import("./route-orb-scene").then((module) => module.WebGLMap), { ssr: false });
const ORBIT_KEYS = new Set<string>(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"]);

class MapErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function StaticMap({ pins, activeSlug }: { pins: MapPin[]; activeSlug: string }) {
  return (
    <>
      <svg className={styles.fallbackRings} viewBox="0 0 246 202" aria-hidden>
        <ellipse cx="123" cy="102" rx="102" ry="83" />
        <ellipse cx="123" cy="102" rx="106" ry="54" transform="rotate(-25 123 102)" />
      </svg>
      <svg className={styles.staticMap} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden>
        <g transform={`translate(${MAP_WIDTH / 2} ${MAP_HEIGHT / 2}) scale(1 -1) rotate(${(MAP_TILT * 180) / Math.PI})`}>
          {districtPaths.map(({ name, path }) => (
            <path key={name} d={path} />
          ))}
          {pins.map(({ slug, point: [x, y] }) => (
            <circle key={slug} cx={x} cy={y} r={activeSlug === slug ? 0.058 : 0.036} />
          ))}
        </g>
      </svg>
    </>
  );
}

export function RouteOrb({
  destinations,
  reduce,
  activeSlug,
  onSelect,
  showControls = true,
  allowPreviewCard = true,
  className,
}: {
  destinations: Destination[];
  reduce: boolean;
  activeSlug: string;
  onSelect: (slug: MapSlug) => void;
  showControls?: boolean;
  allowPreviewCard?: boolean;
  className?: string;
}) {
  const { isWishlisted, toggleWishlist } = useSiteState();
  const { t, destinationName, destinationSummary } = useI18n();

  const pins = useMemo(() => getMapPins(destinations), [destinations]);
  const frame = useRef<HTMLDivElement>(null);
  const lines = useRef<Partial<Record<MapSlug, SVGLineElement>>>({});
  const labels = useRef<Partial<Record<MapSlug, HTMLButtonElement>>>({});
  const hotspots = useRef<Partial<Record<MapSlug, HTMLButtonElement>>>({});
  const keyboardOrbit = useRef<((key: OrbitKey) => void) | null>(null);

  const [requested, setRequested] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null);
  const [previewSlug, setPreviewSlug] = useState<MapSlug | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const live = ready && !failed;
  const handleReady = useCallback(() => setReady(true), []);
  const handleFailure = useCallback(() => setFailed(true), []);

  // Show at most 4-5 non-overlapping labels simultaneously (unless fullscreen)
  const visibleLabelSlugs = useMemo(() => {
    const base = new Set<string>(pins.filter((p) => p.primary).map((p) => p.slug));
    base.add(activeSlug);
    return base;
  }, [pins, activeSlug]);

  useEffect(() => {
    const element = frame.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setRequested(true);
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setRequested(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (live) return;
    for (const { slug, anchor, fallbackAnchor: [x, y] } of pins) {
      lines.current[slug]?.setAttribute("x1", String(anchor[0]));
      lines.current[slug]?.setAttribute("x2", String(x));
      lines.current[slug]?.setAttribute("y2", String(y));
      labels.current[slug]?.style.setProperty("--pin-x", `${anchor[0]}%`);
      hotspots.current[slug]?.style.setProperty("--pin-x", `${x}%`);
      hotspots.current[slug]?.style.setProperty("--pin-y", `${y}%`);
    }
  }, [live, pins, fullscreen]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  const selectPin = (slug: MapSlug) => {
    onSelect(slug);
    if (allowPreviewCard) setPreviewSlug(slug);
  };

  const previewDest = previewSlug ? destinations.find((d) => d.slug === previewSlug) : null;
  const previewEditorial = previewSlug ? DESTINATION_EDITORIAL[previewSlug] : null;
  const saved = previewDest ? isWishlisted("destination", previewDest.slug) : false;

  const mapSurface = (isFull: boolean) => (
    <div
      ref={isFull ? undefined : frame}
      className={cn(styles.orb, isFull && "h-full w-full max-w-4xl")}
      data-map={live ? "webgl" : "static"}
      role="group"
      aria-label={live ? "Interactive 3D map of Kerala" : "Kerala destination map"}
      tabIndex={live ? 0 : undefined}
      onFocus={(event) => setFocused(event.target === event.currentTarget)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (!live || event.target !== event.currentTarget || !ORBIT_KEYS.has(event.key)) return;
        event.preventDefault();
        keyboardOrbit.current?.(event.key as OrbitKey);
      }}
    >
      {!live && <StaticMap pins={pins} activeSlug={activeSlug} />}
      {requested && !failed && (
        <MapErrorBoundary onError={handleFailure}>
          <WebGLMap
            pins={pins}
            activeSlug={activeSlug}
            hoveredDistrict={hoveredDistrict}
            onHoverDistrict={setHoveredDistrict}
            onReady={handleReady}
            onFailure={handleFailure}
            lines={lines}
            labels={labels}
            hotspots={hotspots}
            keyboardOrbit={keyboardOrbit}
            visible={isFull || visible}
            reduced={reduce}
            paused={paused || focused}
            fullscreen={isFull}
          />
        </MapErrorBoundary>
      )}

      <p className={styles.badge}>{live ? t.hero.mapBadge : t.hero.mapFallbackBadge}</p>

      {hoveredDistrict && (
        <span className="pointer-events-none absolute left-1/2 top-9 z-10 -translate-x-1/2 rounded-full bg-emerald-950/85 px-3 py-1 text-[11px] font-semibold text-gold ring-1 ring-gold/30 backdrop-blur-md">
          {hoveredDistrict} District
        </span>
      )}

      <svg className={styles.leaders} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {pins
          .filter((pin) => isFull || visibleLabelSlugs.has(pin.slug))
          .map(({ slug, anchor, fallbackAnchor }) => (
            <line
              key={slug}
              ref={(node) => {
                if (node) lines.current[slug] = node;
                else delete lines.current[slug];
              }}
              x1={anchor[0]}
              y1={anchor[1]}
              x2={fallbackAnchor[0]}
              y2={fallbackAnchor[1]}
              data-active={activeSlug === slug}
              vectorEffect="non-scaling-stroke"
            />
          ))}
      </svg>

      {pins.map(({ slug, shortLabel, fallbackAnchor: [x, y] }) => (
        <button
          key={`spot-${slug}`}
          type="button"
          aria-label={`Select ${shortLabel}`}
          className={styles.hotspot}
          data-hotspot={slug}
          data-active={activeSlug === slug}
          style={{ "--pin-x": `${x}%`, "--pin-y": `${y}%` } as CSSProperties}
          ref={(node) => {
            if (node) hotspots.current[slug] = node;
            else delete hotspots.current[slug];
          }}
          onClick={() => selectPin(slug)}
        />
      ))}

      {pins
        .filter((pin) => isFull || visibleLabelSlugs.has(pin.slug))
        .map(({ slug, label, shortLabel, anchor, side }) => (
          <button
            key={slug}
            type="button"
            className={styles.pin}
            ref={(node) => {
              if (node) labels.current[slug] = node;
              else delete labels.current[slug];
            }}
            style={{ "--pin-x": `${anchor[0]}%`, "--pin-y": `${anchor[1]}%` } as CSSProperties}
            data-side={side}
            aria-pressed={activeSlug === slug}
            onClick={() => selectPin(slug)}
          >
            {isFull ? label : shortLabel}
          </button>
        ))}

      {showControls && (
        <div className={styles.controls}>
          {live && !reduce && (
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => setPaused((v) => !v)}
              aria-label={paused ? t.hero.resumeOrbit : t.hero.dragOrbit}
              title={paused ? t.hero.resumeOrbit : "Pause orbit"}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? t.hero.resumeOrbit : t.hero.dragOrbit}</span>
            </button>
          )}
          {live && (
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => keyboardOrbit.current?.("Home")}
              aria-label={t.hero.resetView}
              title={t.hero.resetView}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            className={styles.controlBtn}
            onClick={() => setFullscreen((f) => !f)}
            aria-label={isFull ? t.hero.closeFullscreen : t.hero.fullscreen}
            title={isFull ? t.hero.closeFullscreen : t.hero.fullscreen}
          >
            {isFull ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className={cn(styles.frame, className)}>
      {!fullscreen && mapSurface(false)}

      {/* Compact destination preview card on marker click */}
      {allowPreviewCard && previewDest && !fullscreen && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-white/25 bg-emerald-950/90 p-3 text-ivory shadow-lift backdrop-blur-xl">
          <div className="flex items-start gap-3">
            <SmartImage image={previewDest.image} sizes="96px" className="h-20 w-20 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gold">
                    {previewEditorial?.category ?? previewDest.state}
                  </p>
                  <h3 className="font-display text-2xl font-medium leading-tight text-white">
                    {destinationName(previewDest.slug, previewDest.name)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewSlug(null)}
                  aria-label={t.common.close}
                  className="rounded-full p-1 text-ivory/60 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ivory/80">
                {destinationSummary(previewDest.slug, previewDest.summary)}
              </p>
              {previewEditorial && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {previewEditorial.experiences.slice(0, 3).map((exp) => (
                    <span key={exp} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-ivory/90">
                      {exp}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Link
                  href={`/destinations/${previewDest.slug}`}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-coral px-3.5 text-xs font-semibold text-white hover:bg-coral-600"
                >
                  {t.hero.exploreDest}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    toggleWishlist({
                      kind: "destination",
                      slug: previewDest.slug,
                      title: previewDest.name,
                      subtitle: previewDest.summary,
                      href: `/destinations/${previewDest.slug}`,
                      imageSrc: previewDest.image.src,
                    })
                  }
                  className={cn(
                    "inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition",
                    saved
                      ? "border-coral bg-coral/20 text-white"
                      : "border-white/25 bg-white/10 text-ivory hover:bg-white/20",
                  )}
                >
                  <Heart className={cn("h-3.5 w-3.5", saved && "fill-coral text-coral")} />
                  {saved ? t.hero.savedWishlist : t.hero.saveWishlist}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen 3D Kerala Exploration Modal */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen 3D Kerala Explorer"
          className="fixed inset-0 z-[95] flex flex-col bg-emerald-950/95 p-4 text-ivory backdrop-blur-xl sm:p-6"
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
            <div>
              <p className="eyebrow text-gold">Interactive 3D Map</p>
              <h2 className="font-display text-3xl text-white">Explore Kerala Destinations</h2>
            </div>
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              aria-label={t.hero.closeFullscreen}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mx-auto mt-4 grid w-full max-w-6xl flex-1 items-center gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="flex h-[52vh] items-center justify-center lg:h-[75vh]">{mapSurface(true)}</div>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {pins.map((pin) => (
                  <button
                    key={pin.slug}
                    type="button"
                    onClick={() => selectPin(pin.slug)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                      activeSlug === pin.slug ? "bg-coral text-white" : "bg-white/10 text-ivory hover:bg-white/20",
                    )}
                  >
                    {destinationName(pin.slug, pin.shortLabel)}
                  </button>
                ))}
              </div>
              {(() => {
                const activeDest = destinations.find((d) => d.slug === activeSlug) ?? destinations[0];
                const ed = DESTINATION_EDITORIAL[activeDest.slug];
                const activeSaved = isWishlisted("destination", activeDest.slug);
                return (
                  <div className="overflow-hidden rounded-3xl border border-white/15 bg-emerald/75 p-5 shadow-lift">
                    <SmartImage image={activeDest.image} sizes="400px" className="aspect-[16/9] rounded-2xl" />
                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-gold">
                      {ed?.category ?? activeDest.state} · {ed?.recommendedDuration ?? "2–3 Days"}
                    </p>
                    <h3 className="mt-1 font-display text-4xl text-white">
                      {destinationName(activeDest.slug, activeDest.name)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ivory/80">
                      {destinationSummary(activeDest.slug, activeDest.summary)}
                    </p>
                    {ed && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {ed.experiences.map((exp) => (
                          <span key={exp} className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-ivory/90">
                            {exp}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link
                        href={`/destinations/${activeDest.slug}`}
                        onClick={() => setFullscreen(false)}
                        className="btn-coral min-h-[42px] px-5 text-xs"
                      >
                        {t.hero.exploreDest} <ArrowRight className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          toggleWishlist({
                            kind: "destination",
                            slug: activeDest.slug,
                            title: activeDest.name,
                            subtitle: activeDest.summary,
                            href: `/destinations/${activeDest.slug}`,
                            imageSrc: activeDest.image.src,
                          })
                        }
                        className="btn-ghost-light min-h-[42px] px-4 text-xs"
                      >
                        <Heart className={cn("h-4 w-4", activeSaved && "fill-coral text-coral")} />
                        {activeSaved ? t.hero.savedWishlist : t.hero.saveWishlist}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      <a className={styles.credit} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
        © OpenStreetMap
      </a>
    </div>
  );
}
