"use client";

import { useEffect, useRef, useState } from "react";
import { profile, sections } from "@/lib/content";
import { Crossing } from "./Crossing";
import { Menu } from "./Menu";

/** The lamp follows the road: each scene names the light it runs under. */
const LIGHTS: Record<string, "stop" | "amber" | "go"> = { "tone-toll": "amber", "tone-limit": "amber", "tone-silence": "stop", truck: "stop" };

/** Skills sits between two of these and stays in the menu. Contact has its own link. */
const NAV = sections.filter((s) => s.id !== "skills" && s.id !== "contact");

export function Header() {
  const menuRef = useRef<HTMLDialogElement>(null);
  const [light, setLight] = useState<"stop" | "amber" | "go">("go");
  const [here, setHere] = useState<string | null>(null);

  useEffect(() => {
    const scenes = [...document.querySelectorAll<HTMLElement>(".stage, .scene")];
    // Watches a line just under the header.
    const seen = new IntersectionObserver(
      (entries) => {
        const on = entries.find((e) => e.isIntersecting)?.target;
        if (!on) return;
        setLight(Object.entries(LIGHTS).find(([tone]) => on.classList.contains(tone))?.[1] ?? "go");
      },
      { rootMargin: "-40px 0px -96% 0px" },
    );
    scenes.forEach((s) => seen.observe(s));

    // The section you are in is the last one whose top has passed the middle of the screen.
    const marks = sections.map((s) => document.getElementById(s.id));
    let frame = 0;
    const locate = () => {
      frame = 0;
      const past = marks.filter((m) => m && m.getBoundingClientRect().top < window.innerHeight / 2);
      setHere(past.at(-1)?.id ?? null);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(locate);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      if (menuRef.current?.open) menuRef.current.close();
      else menuRef.current?.showModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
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
          <span className={`pt-0.5 ${here ? "" : "sr-only"}`}>{profile.name}</span>
        </a>
        <div className="housing">
          <nav aria-label="Sections" className="hidden xl:flex">
            {NAV.map((s) => (
              <a key={s.id} href={`#${s.id}`} aria-current={here === s.id ? "location" : undefined} className="housing-item">
                {s.label}
              </a>
            ))}
          </nav>
          <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="housing-item max-sm:hidden">
            Résumé
          </a>
          <a href="#contact" aria-current={here === "contact" ? "location" : undefined} className="housing-item max-sm:hidden">
            Contact
          </a>
          <button type="button" onClick={() => menuRef.current?.showModal()} aria-haspopup="dialog" className="housing-item">
            Menu
          </button>
        </div>
      </header>
      <Menu ref={menuRef} />
      <Crossing />
    </>
  );
}
