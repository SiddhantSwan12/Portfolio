"use client";

import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/content";
import { Menu } from "./Menu";

/** The lamp follows the road: each scene names the light it runs under. */
const LIGHTS: Record<string, "stop" | "amber" | "go"> = { "tone-toll": "amber", "tone-limit": "amber", "tone-silence": "stop", truck: "stop" };

export function Header() {
  const menuRef = useRef<HTMLDialogElement>(null);
  const [light, setLight] = useState<"stop" | "amber" | "go">("go");
  const [named, setNamed] = useState(false);

  useEffect(() => {
    const scenes = [...document.querySelectorAll<HTMLElement>(".stage, .scene")];
    // Watches a line just under the header.
    const seen = new IntersectionObserver(
      (entries) => {
        const on = entries.find((e) => e.isIntersecting)?.target;
        if (!on) return;
        setNamed(!on.classList.contains("stage"));
        setLight(Object.entries(LIGHTS).find(([tone]) => on.classList.contains(tone))?.[1] ?? "go");
      },
      { rootMargin: "-40px 0px -96% 0px" },
    );
    scenes.forEach((s) => seen.observe(s));
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      if (menuRef.current?.open) menuRef.current.close();
      else menuRef.current?.showModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      seen.disconnect();
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <a href="#traffic-intelligence" className="btn fixed left-4 top-3 z-50 -translate-y-24 bg-amber text-tar focus:translate-y-0">
        Skip to work
      </a>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between p-3 sm:p-4 lg:px-[2.6vw]">
        <a href="#top" className="housing gap-3 pl-3 pr-4" aria-label={`${profile.name}, back to the top`}>
          <span className="flex gap-1.5" aria-hidden>
            {(["stop", "amber", "go"] as const).map((l) => (
              <i key={l} className="lamp" data-lamp={l} data-on={l === light} />
            ))}
          </span>
          <span className={`pt-0.5 ${named ? "" : "sr-only"}`}>{profile.name}</span>
        </a>
        <div className="housing">
          <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="housing-item max-sm:hidden">
            Résumé
          </a>
          <a href="#contact" className="housing-item max-sm:hidden">
            Contact
          </a>
          <button type="button" onClick={() => menuRef.current?.showModal()} aria-haspopup="dialog" className="housing-item">
            Menu
          </button>
        </div>
      </header>
      <Menu ref={menuRef} />
    </>
  );
}
