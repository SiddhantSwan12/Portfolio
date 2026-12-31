"use client";

import { useRef } from "react";
import { skillGroups } from "@/lib/content";
import { useScene } from "@/lib/scroll";
import { Zebra } from "./Poster";

/** Six lanes of skills. Alternate lanes run against each other, each just far enough to show its last word. */
export function Lanes() {
  const ref = useRef<HTMLElement>(null);
  const lanes = useRef<(HTMLUListElement | null)[]>([]);
  useScene(ref, ({ through }) => {
    lanes.current.forEach((lane, i) => {
      if (!lane) return;
      const spare = Math.max(0, lane.scrollWidth - lane.parentElement!.clientWidth);
      const p = Math.min(1, Math.max(0, (through - 0.04) / 0.92));
      lane.style.transform = `translate3d(${-(i % 2 ? 1 - p : p) * spare}px, 0, 0)`;
    });
  });

  return (
    <section ref={ref} id="skills" aria-labelledby="skills-title" className="scene tone-toll lanes">
      <Zebra />
      <div className="lanes-pin">
        <h2 id="skills-title" className="sr-only">
          Skills
        </h2>
        {skillGroups.map((g, i) => (
          <div key={g.label} className="lane">
            <h3>{g.label}</h3>
            <div className="lane-window">
              <ul ref={(el) => void (lanes.current[i] = el)}>
                {g.items.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
