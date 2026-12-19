import { useRef } from "react";
import { ArrowRight, X } from "lucide-react";
import { NAV } from "@/components/layout/nav-config";
import { chapters, navigation } from "./choreography";

export type Navigation = { chapter: number; go: (chapter: number) => void; stop: () => void; night: boolean };

export function Header({ chapter, go, stop, night }: Navigation) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <header className="hp-header" data-night={night}>
      <button className="hp-brand" onClick={() => go(0)} aria-label="Happiness Projects home">
        <img src="/brand/logo-mark-256.png" alt="" width={256} height={236} />
        <span>
          HAPPINESS PROJECTS<small>EVENTS &amp; TOUR PLANNERS</small>
        </span>
      </button>
      <nav aria-label="Story chapters">
        {navigation.map((name, i) => (
          <button key={name} aria-current={chapter === i ? "step" : undefined} onClick={() => go(i)}>
            {name}
          </button>
        ))}
      </nav>
      <div className="hp-utilities">
        <button
          aria-label="Open menu"
          className="hp-circle"
          onClick={() => {
            stop();
            dialog.current?.showModal();
          }}
        >
          <svg viewBox="0 0 26 20" width="25" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M1 5h24M1 15h24" />
          </svg>
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label="Site menu"
        className="hp-menu"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div>
          <button className="hp-circle" aria-label="Close menu" onClick={() => dialog.current?.close()}>
            <X />
          </button>
          <span className="hp-kicker">Happiness Projects</span>
          {chapters.map((title, i) => (
            <button
              key={title}
              onClick={() => {
                dialog.current?.close();
                go(i + 1);
              }}
            >
              <small>0{i + 1}</small> {title} <ArrowRight />
            </button>
          ))}
          <div>
            {[
              ...NAV,
              { label: "Trip estimator", href: "/#estimator" },
              { label: "Wishlist", href: "/wishlist" },
            ].map((n) => (
              <a key={n.href} href={n.href} onClick={() => dialog.current?.close()}>
                {n.label}
              </a>
            ))}
          </div>
        </div>
      </dialog>
    </header>
  );
}
