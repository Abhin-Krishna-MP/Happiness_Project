"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  MapPin,
  Pause,
  Play,
  Rotate3D,
  X,
} from "lucide-react";
import { motion, MotionConfig } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type Direction, places, smooth, services, stops as anchors } from "./choreography";
import { useSiteState } from "@/components/providers/site-state";
import { Header } from "./navigation";
import { Atelier } from "./atelier";
import "@fontsource-variable/inter-tight/wght.css";
import "./story.css";

const photos = [
  { src: "lagoon", caption: "Alleppey, Kerala", alt: "A lamp-lit houseboat on the backwaters at dusk" },
  {
    src: "hills",
    caption: "Munnar, Kerala",
    alt: "A woman in an ivory sari walking among tea gardens in the mist",
  },
  {
    src: "bend",
    caption: "Western Ghats, Kerala",
    alt: "A white minibus rounding a forest bend in morning light",
  },
  { src: "wedding", caption: "A Kerala wedding", alt: "A couple under jasmine garlands and hundreds of lights" },
  { src: "coast", caption: "Malabar Coast, Kerala", alt: "Two people strolling along the beach at sunset" },
];
const features = [
  {
    title: "Into the",
    accent: "hills.",
    label: "Discover",
    line: "Take the early road to Munnar. Walk between the tea bushes while the mist still hangs in the trees.",
    href: "/destinations",
    link: "Explore destinations",
  },
  {
    title: "Travel in",
    accent: "comfort.",
    label: "Private transport",
    line: "Room for the whole family, a window seat for the view and time to stop along the way.",
    href: "/fleet",
    link: "Explore vehicles",
  },
  {
    title: "Celebrate",
    accent: "beautifully.",
    label: "Events",
    line: "Jasmine overhead, a long table for your favourite people and music that carries into the night.",
    href: "/events",
    link: "Plan an event",
  },
];

function Photo({ index, priority = false }: { index: number; priority?: boolean }) {
  const image = photos[index];
  return (
    <div className="hp-photo" data-photo={image.src}>
      <picture>
        {index === 0 && <source media="(max-aspect-ratio: 4/5)" srcSet="/story/portrait.webp" />}
        <img
          src={"/story/" + image.src + ".webp"}
          alt={image.alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      </picture>
    </div>
  );
}

function Album({ index, setIndex }: { index: number; setIndex: (index: number) => void }) {
  return (
    <div className="hp-album">
      <button
        className="hp-circle"
        aria-label="Previous photograph"
        onClick={() => setIndex((index + photos.length - 1) % photos.length)}
      >
        <ArrowLeft />
      </button>
      <span aria-live="polite">
        0{index + 1}
        <i />0{photos.length}
      </span>
      <button
        className="hp-circle"
        aria-label="Next photograph"
        onClick={() => setIndex((index + 1) % photos.length)}
      >
        <ArrowRight />
      </button>
    </div>
  );
}

function Gallery({ initial }: { initial: number }) {
  const [index, setIndex] = useState(initial);
  return (
    <>
      <Photo key={index} index={index} priority={initial === 0} />
      <div className="hp-caption">
        <MapPin size={16} />
        {photos[index].caption}
      </div>
      <Album index={index} setIndex={setIndex} />
    </>
  );
}

export function Story({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const estimate = useRef<HTMLDialogElement>(null);
  const animation = useRef<gsap.core.Tween | null>(null);
  const [chapter, setChapter] = useState(0);
  const [galleryVisible, showGallery] = useState(false);
  const direction = useRef<Direction>({
    progress: 0,
    x: 0,
    y: 0,
    rotation: 0,
    place: 1,
    service: 0,
    decorated: true,
    reduced: false,
  });
  const [place, selectPlace] = useState(1);
  const [decorated, decorate] = useState(true);
  const [rotation, turn] = useState(0);
  const drag = useRef({ x: 0, start: 0 });
  const rotate = (value: number) => {
    direction.current.rotation = value;
    turn(value);
  };
  const [choice, setChoice] = useState(0);
  const [playback, setPlayback] = useState<"off" | "playing" | "paused">("off");
  const { enquiryOpen, whatsappModal } = useSiteState();
  useEffect(() => {
    if (enquiryOpen || whatsappModal.open) estimate.current?.close();
  }, [enquiryOpen, whatsappModal.open]);

  const stop = useCallback(() => {
    animation.current?.kill();
    animation.current = null;
    setPlayback("off");
  }, []);
  const go = useCallback(
    (index: number) => {
      stop();
      document.getElementById(anchors[index])?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    },
    [stop],
  );
  const play = () => {
    if (playback === "playing") {
      animation.current?.pause();
      setPlayback("paused");
      return;
    }
    if (animation.current) animation.current.resume();
    else {
      const pos = { step: direction.current.progress };
      const screen = document.getElementById("home")!.offsetHeight;
      animation.current = gsap.to(pos, {
        step: 6,
        duration: Math.max(1, (6 - pos.step) * 6),
        ease: "none",
        onUpdate: () => {
          const base = Math.floor(pos.step);
          window.scrollTo({ top: screen * (base + smooth(pos.step - base)), behavior: "instant" });
        },
        onComplete: stop,
      });
    }
    setPlayback("playing");
  };

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const host = root.current!;
    const sections = anchors.map((id) => document.getElementById(id)!);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const d = direction.current;
    const preference = () => {
      d.reduced = motion.matches;
      d.x = d.y = 0;
    };
    preference();
    motion.addEventListener("change", preference);
    const pointer = (e: PointerEvent) => {
      if (d.reduced || e.pointerType !== "mouse") return;
      d.x = e.clientX / innerWidth - 0.5;
      d.y = e.clientY / innerHeight - 0.5;
    };
    host.addEventListener("pointermove", pointer);
    // One viewport of document scroll moves the camera one viewport through the scene.
    const sync = ({ progress }: { progress: number }) => {
      d.progress = progress * (anchors.length - 1);
      setChapter(Math.round(d.progress));
      showGallery(d.progress > 5.92);
      sections.forEach((section, i) => {
        if (i === 6) return;
        const distance = Math.abs(d.progress - i);
        section.style.opacity = String(1 - smooth((distance - 0.16) / 0.35));
        if (distance < 1) section.style.setProperty("--offset", 100 * (d.progress - i) + "svh");
      });
    };
    const tracker = ScrollTrigger.create({
      trigger: host,
      start: "top top",
      end: "bottom bottom",
      onUpdate: sync,
      onRefresh: sync,
    });
    sync(tracker);
    const hash = () => {
      if (["#estimator", "#plan"].includes(location.hash)) {
        stop();
        estimate.current?.showModal();
      }
    };
    hash();
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("button,a") && e.key === " ") return;
      if (["Escape", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) stop();
    };
    window.addEventListener("hashchange", hash);
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    document.addEventListener("visibilitychange", stop);
    window.addEventListener("orientationchange", stop);
    return () => {
      tracker.kill();
      motion.removeEventListener("change", preference);
      host.removeEventListener("pointermove", pointer);
      animation.current?.kill();
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      document.removeEventListener("visibilitychange", stop);
      window.removeEventListener("orientationchange", stop);
    };
  }, [stop]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="hp-story" ref={root}>
        <Atelier direction={direction} chapter={chapter} covered={galleryVisible} />
        <Header chapter={chapter} go={go} stop={stop} night={galleryVisible} />
        <section id="home" className="hp-scene">
          <div className="hp-frame">
            <div className="hp-intro">
              <div className="hp-kicker">
                Travel <b /> Transport <b /> Celebrations
              </div>
              <h1>Beyond the Journey.</h1>
              <p>Journeys, private transport and celebrations in Kerala, thoughtfully brought together.</p>
              <div className="hp-actions">
                <button className="hp-cta" onClick={() => go(1)}>
                  Explore the Experience <ArrowDown />
                </button>
                <button className="hp-watch" onClick={play}>
                  <Play fill="currentColor" /> Watch the Story
                </button>
              </div>
            </div>
            <button className="hp-scroll" onClick={() => go(1)}>
              <ArrowDown /> Scroll to explore
            </button>
          </div>
        </section>
        {features.map((feature, i) => (
          <section key={feature.label} id={anchors[i + 1]} className="hp-scene">
            <div className="hp-frame">
              <div className="hp-editorial">
                <div className="hp-kicker">
                  0{i + 1} <i /> {feature.label}
                </div>
                <h2>
                  {feature.title} <em>{feature.accent}</em>
                </h2>
                <p>{feature.line}</p>
                <div className="hp-actions">
                  <a className="hp-cta" href={feature.href}>
                    {feature.link}
                    <ArrowUpRight />
                  </a>
                  {i === 1 && (
                    <button className="hp-watch" onClick={() => rotate(rotation + Math.PI / 2)}>
                      <Rotate3D />
                      Rotate vehicle
                    </button>
                  )}
                  {i === 2 && (
                    <button
                      className="hp-watch"
                      onClick={() => {
                        direction.current.decorated = !decorated;
                        decorate(!decorated);
                      }}
                    >
                      {decorated ? "View empty venue" : "Add decorations"}
                    </button>
                  )}
                </div>
              </div>
              {i === 1 && (
                <div
                  className="hp-turn"
                  aria-hidden="true"
                  onPointerDown={(e) => {
                    stop();
                    drag.current = { x: e.clientX, start: rotation };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      rotate(drag.current.start + (e.clientX - drag.current.x) * 0.014);
                  }}
                />
              )}
            </div>
          </section>
        ))}
        <section id="kerala" className="hp-scene">
          <div className="hp-frame">
            <div className="hp-editorial">
              <div className="hp-kicker">
                04 <i /> Explore Kerala
              </div>
              <h2>
                Find your <em>Kerala.</em>
              </h2>
              <p aria-live="polite">{places[place].line}</p>
              <a className="hp-cta" href={"/destinations/" + places[place].slug}>
                Explore {places[place].name} <ArrowUpRight />
              </a>
            </div>
            <div className="hp-pins">
              {places.map((p, i) => (
                <button
                  key={p.name}
                  aria-pressed={place === i}
                  style={{ left: 50 + p.x * 100 + "%", top: 50 - p.y * 100 + "%" }}
                  onClick={() => {
                    direction.current.place = i;
                    selectPlace(i);
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </section>
        <section id="create" className="hp-scene">
          <div className="hp-frame">
            <div className="hp-editorial">
              <div className="hp-kicker">
                05 <i /> Planning
              </div>
              <h2>
                Create your <em>experience.</em>
              </h2>
              <div className="hp-choices">
                {services.map((s, i) => (
                  <button
                    key={s.name}
                    aria-pressed={choice === i}
                    onClick={() => {
                      direction.current.service = i;
                      setChoice(i);
                    }}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <motion.p key={choice} aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {services[choice].line}
              </motion.p>
              <a className="hp-cta" href={services[choice].href}>
                {services[choice].action}
                <ArrowUpRight />
              </a>
            </div>
          </div>
        </section>
        <section id="remember" className="hp-page hp-finale">
          <Gallery initial={4} />
          <div className="hp-editorial">
            <div className="hp-kicker">
              06 <i /> Remember
            </div>
            <h2>
              Make room for <em>beautiful moments.</em>
            </h2>
            <div className="hp-final-links">
              {services.map((s) => (
                <a href={s.href} key={s.name}>
                  {s.action}
                  <ArrowUpRight />
                </a>
              ))}
            </div>
          </div>
          <button className="hp-scroll" onClick={() => go(0)}>
            <ArrowUp />
            Back to top
          </button>
        </section>
        {playback !== "off" && (
          <button className="hp-controller" onClick={play}>
            {playback === "playing" ? (
              <>
                <Pause />
                Pause story
              </>
            ) : (
              <>
                <Play />
                Resume story
              </>
            )}
          </button>
        )}
        <dialog
          className="hp-estimate"
          ref={estimate}
          onClose={() => history.replaceState(null, "", location.pathname + location.search)}
        >
          <button className="hp-circle" aria-label="Close estimator" onClick={() => estimate.current?.close()}>
            <X />
          </button>
          {children}
        </dialog>
      </div>
    </MotionConfig>
  );
}
