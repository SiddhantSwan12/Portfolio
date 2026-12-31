"use client";

import { useRef } from "react";
import { contributions } from "@/lib/content";
import { useScene } from "@/lib/scroll";

/** The slip road's centre line. India drives on the left, so it joins from the driver's left. */
const SLIP = "M-160 64C250 64 480 283 830 283";
/** Where each pull request ends up in the lane, and how late it sets off. */
const MINE = [
  { stop: 1075, late: 0 },
  { stop: 760, late: 0.26 },
];
/** Traffic already on the main road, from where to where. It leaves the gap the merging cars need. */
const OTHERS = [
  { y: 283, from: 1180, to: 1450 },
  { y: 283, from: -60, to: 390 },
  { y: 377, from: 260, to: 1240 },
  { y: 377, from: -420, to: 560 },
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - (1 - v) ** 2;

export function MergeRoad() {
  const ref = useRef<SVGSVGElement>(null);
  const slip = useRef<SVGPathElement>(null);
  const mine = useRef<(SVGGElement | null)[]>([]);
  const others = useRef<(SVGGElement | null)[]>([]);

  useScene(ref as never, ({ entering }) => {
    const path = slip.current;
    if (!path) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const p = still ? 1 : clamp((entering - 0.16) / 0.56);
    const end = path.getTotalLength();
    MINE.forEach(({ stop, late }, i) => {
      const at = (end - (1700 - stop)) * ease(clamp((p - late) / (1 - late)));
      const here = path.getPointAtLength(at);
      const back = path.getPointAtLength(Math.max(0, at - 6));
      const next = path.getPointAtLength(at + 6);
      const turn = (Math.atan2(next.y - back.y, next.x - back.x) * 180) / Math.PI;
      mine.current[i]?.setAttribute("transform", `translate(${here.x.toFixed(1)} ${here.y.toFixed(1)}) rotate(${turn.toFixed(2)})`);
    });
    OTHERS.forEach(({ y, from, to }, i) => others.current[i]?.setAttribute("transform", `translate(${(from + (to - from) * p).toFixed(1)} ${y})`));
  });

  return (
    <svg
      ref={ref}
      viewBox="0 0 1600 460"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={`${contributions.length} cars, one for each pull request, join a main road from a slip road.`}
      className="merge-road"
    >
      {/* The main road, then the slip road over its edge line, then the main road's surface again. */}
      <rect y="227" width="1600" height="206" fill="#f5f3eb" />
      <rect y="233" width="1600" height="194" fill="#24262c" />
      <path d={SLIP} fill="none" stroke="#f5f3eb" strokeWidth="112" />
      <path ref={slip} d={`${SLIP}H1700`} fill="none" />
      <path d={SLIP} fill="none" stroke="#24262c" strokeWidth="100" />
      <rect y="233" width="1600" height="194" fill="#24262c" />
      <path d="M470 230H812" stroke="#f5f3eb" strokeWidth="6" strokeDasharray="22 18" />
      <path d="M0 330H1600" stroke="#f5f3eb" strokeWidth="6" strokeDasharray="70 50" />
      <g fill="#f5f3eb">
        <text x="800" y="402" textAnchor="middle" fontSize="76" fontFamily="var(--font-road)" letterSpacing="8">
          MAIN
        </text>
        <path d="M948 369h96v-17l42 25-42 25v-17h-96z" />
      </g>

      {OTHERS.map((o, i) => (
        <g key={i} ref={(el) => void (others.current[i] = el)} transform={`translate(${o.to} ${o.y})`}>
          <Car paint={i % 2 ? "#6f727c" : "#8b8e98"} />
        </g>
      ))}
      {contributions.map((c, i) => (
        <g key={c.href} ref={(el) => void (mine.current[i] = el)} transform={`translate(${MINE[i % MINE.length].stop} 283)`}>
          <Car paint="#ffbe0b" name={`#${c.number}`} />
        </g>
      ))}
    </svg>
  );
}

/** A car from above, facing right. */
function Car({ paint, name }: { paint: string; name?: string }) {
  return (
    <>
      <path d="M78 -20l92 -20v80l-92 -20z" fill="#fff3c4" opacity="0.16" />
      <rect x="-82" y="-35" width="164" height="70" rx="20" fill={paint} />
      <path d="M36 -27c9 9 9 45 0 54l-17-5v-44z" fill="#131418" />
      <path d="M-62 -25c-6 10-6 40 0 50l13-4v-42z" fill="#131418" />
      <path d="M74 -27h7v12h-7zM74 15h7v12h-7z" fill="#fff3c4" />
      <path d="M-82 -26h6v13h-6zM-82 13h6v13h-6z" fill="#d91f17" />
      {name ? (
        <text x="-15" y="13" textAnchor="middle" fontSize="31" fontFamily="var(--font-road)" fill="#131418">
          {name}
        </text>
      ) : null}
    </>
  );
}
