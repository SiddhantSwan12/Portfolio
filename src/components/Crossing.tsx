"use client";

import { useEffect, useRef } from "react";

const STRIPES = 9;
const RISE = 260;
/** How long the screen stays covered, so the scene underneath can settle before it is shown. */
const HOLD = 160;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Links to a far part of the page go through a zebra crossing: the stripes rise in the colour of the
 * scene ahead, the page moves while it is covered, and they clear. Near ones just scroll.
 */
export function Crossing() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bars = ref.current;
    if (!bars) return;
    let bound: { hash: string; target: HTMLElement } | null = null;
    let crossing = false;

    const sweep = (from: string, to: string, origin: string) =>
      Promise.all(
        [...bars.children].map((bar, i) => {
          (bar as HTMLElement).style.transformOrigin = origin;
          return bar.animate([{ transform: from }, { transform: to }], {
            duration: RISE,
            delay: i * 14 + (i % 2 ? 110 : 0),
            easing: "cubic-bezier(0.5, 0, 0.2, 1)",
            fill: "both",
          }).finished;
        }),
      );

    /** The browser's own jump, so history and keyboard focus follow the link as usual. */
    const jump = () => {
      if (!bound) return;
      const { hash, target } = bound;
      bound = null;
      // The browser may scroll a moment later, so smooth scrolling stays off until the crossing ends.
      document.documentElement.style.scrollBehavior = "auto";
      if (location.hash === hash) target.scrollIntoView();
      else location.hash = hash;
    };

    const cross = async () => {
      crossing = true;
      try {
        // A link pressed on the way across changes where it comes out.
        while (bound) {
          bars.style.setProperty("--bg", getComputedStyle(bound.target).getPropertyValue("--bg") || "var(--color-night)");
          bars.style.visibility = "visible";
          await sweep("scaleY(0)", "scaleY(1)", "50% 100%");
          jump();
          await wait(HOLD);
          await sweep("scaleY(1)", "scaleY(0)", "50% 0%");
        }
      } finally {
        jump();
        document.documentElement.style.scrollBehavior = "";
        bars.style.visibility = "";
        crossing = false;
      }
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (!crossing && Math.abs(target.getBoundingClientRect().top) < window.innerHeight * 1.5) return;
      e.preventDefault();
      bound = { hash: link.hash, target };
      if (!crossing) cross();
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <div ref={ref} className="crossing" aria-hidden>
      {Array.from({ length: STRIPES }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}
