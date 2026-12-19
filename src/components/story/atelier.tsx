"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type MutableRefObject, type ReactNode } from "react";

import { Direction } from "./choreography";

import { Silk } from "./silk";
const World = dynamic(() => import("./world"), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode; fallback: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fallback();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Atelier({
  direction,
  chapter,
  covered,
}: {
  direction: MutableRefObject<Direction>;
  chapter: number;
  covered: boolean;
}) {
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const loaded = useCallback(() => setReady(true), []);
  const fail = useCallback(() => setFailed(true), []);
  useEffect(() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) fail();
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    const visibility = () => setActive(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [fail]);
  return (
    <div className="hp-film" aria-hidden="true" data-step={chapter}>
      <div className="hp-studio" />
      {!failed && (
        <div className="hp-render" data-loaded={ready}>
          <SceneBoundary fallback={fail}>
            <World direction={direction} ready={loaded} failed={fail} active={active && !covered} />
          </SceneBoundary>
        </div>
      )}
      {(!ready || failed) && <Fallback chapter={chapter} direction={direction} />}
    </div>
  );
}

function Fallback({ chapter, direction }: { chapter: number; direction: MutableRefObject<Direction> }) {
  const { rotation, decorated } = direction.current;
  const angle = ((Math.round(rotation / (Math.PI / 2)) % 4) + 4) % 4;
  return (
    <>
      <Silk />
      {chapter > 0 && chapter < 6 && (
        <div className="hp-backup" data-mode={chapter === 5 ? 3 : 0}>
          {["resort", "drive", decorated ? "venue" : "empty", "water", "map"].map(
            (name, i) =>
              (chapter === 5 ? i < 4 : i === [-1, 0, 1, 2, 4][chapter]) && (
                <div key={i} data-island={i}>
                  <img src={"/story/" + name + ".webp"} alt="" />
                  {i === 1 &&
                    (chapter === 5 || angle % 2 === 0 ? (
                      <img
                        src="/story/side.webp"
                        style={{ transform: angle === 2 ? "scaleX(-1)" : "none" }}
                        alt=""
                      />
                    ) : (
                      <span className="hp-end-view" data-rear={angle === 3} />
                    ))}
                </div>
              ),
          )}
        </div>
      )}
    </>
  );
}
