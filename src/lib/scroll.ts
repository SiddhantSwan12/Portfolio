"use client";

import { useEffect, type RefObject } from "react";

type Reading = { through: number; entering: number };
type Scene = { el: HTMLElement; shown: Reading; onChange?: (r: Reading) => void };

const scenes = new Set<Scene>();
let raf = 0;
let last = 0;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function read(el: HTMLElement): Reading {
  const box = el.getBoundingClientRect();
  const view = window.innerHeight;
  return {
    entering: clamp((view - box.top) / view),
    through: clamp(-box.top / Math.max(1, box.height - view)),
  };
}

/** Eases every scene towards its scroll position, and sleeps once they have all arrived. */
function tick(ms: number) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = still ? 1 : 1 - Math.exp(-Math.min(0.05, (ms - last) / 1000) * 11);
  last = ms;
  let moving = false;
  for (const s of scenes) {
    const to = read(s.el);
    let changed = false;
    for (const key of ["through", "entering"] as const) {
      const gap = to[key] - s.shown[key];
      if (!gap) continue;
      s.shown[key] = Math.abs(gap) < 0.0004 ? to[key] : s.shown[key] + gap * ease;
      changed = true;
    }
    if (!changed) continue;
    moving = true;
    s.el.style.setProperty("--p", s.shown.through.toFixed(4));
    s.el.style.setProperty("--in", s.shown.entering.toFixed(4));
    s.onChange?.(s.shown);
  }
  raf = moving ? requestAnimationFrame(tick) : 0;
}

function wake() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

/**
 * Gives an element two CSS variables that follow the scroll: `--in` runs 0 to 1 as its top edge
 * crosses the screen, and `--p` runs 0 to 1 while it is pinned.
 */
export function useScene(ref: RefObject<HTMLElement | null>, onChange?: (r: Reading) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scene: Scene = { el, shown: { through: -1, entering: -1 }, onChange };
    scenes.add(scene);
    if (scenes.size === 1) {
      window.addEventListener("scroll", wake, { passive: true });
      window.addEventListener("resize", wake);
    }
    // Starts where the page already is, so a deep link doesn't replay every scene.
    scene.shown = { through: read(el).through + 1e-6, entering: read(el).entering + 1e-6 };
    wake();
    return () => {
      scenes.delete(scene);
      if (scenes.size) return;
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- callbacks only touch refs and setState
  }, [ref]);
}
