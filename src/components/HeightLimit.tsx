"use client";

import { useRef, useState, type PointerEvent } from "react";
import { useScene } from "@/lib/scroll";

// Sizing and limits as in terminal/src/lib/discipline.js, with Quorum's default limits.
const ACCOUNT = 1_000_000;
const RISK_PER_TRADE = 0.01;
const MAX_POSITION = 0.2;
const ENTRY = 1000;
const STOP_MIN = 900;
const STOP_MAX = 985;

const inr = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

// Simulated closes: seeded, so everyone sees the same chart, and bent to finish at the entry.
const closes = (() => {
  let a = 11;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const walk = [0];
  for (let i = 1; i < 64; i++) walk.push(walk[i - 1] + (rand() - 0.5) * 21);
  const end = walk[63];
  return walk.map((v, i) => ENTRY - 34 * (1 - i / 63) + v - end * (i / 63));
})();

const W = 800;
const H = 440;
const TOP = 1036;
const BOTTOM = 888;
const y = (price: number) => Math.round(((TOP - price) / (TOP - BOTTOM)) * H * 100) / 100;
const x = (i: number) => Math.round((i / 63) * (W * 0.74) * 100) / 100;
const line = closes.map((c, i) => `${i ? "L" : "M"}${x(i)} ${y(c)}`).join("");

export function HeightLimit() {
  const ref = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const held = useRef(false);
  const [stop, setStop] = useState(906);

  // Scrolling tightens the stop until the load no longer fits. Touch it and it is yours.
  useScene(ref, ({ through }) => {
    if (held.current) return;
    setStop(Math.round(906 + Math.min(1, Math.max(0, (through - 0.06) / 0.7)) * 62));
  });
  const set = (v: number) => {
    held.current = true;
    setStop(Math.round(Math.min(STOP_MAX, Math.max(STOP_MIN, v))));
  };
  const move = (e: PointerEvent) => {
    const box = svgRef.current!.getBoundingClientRect();
    set(TOP - ((e.clientY - box.top) / box.height) * (TOP - BOTTOM));
  };

  const perShare = ENTRY - stop;
  const shares = Math.floor((ACCOUNT * RISK_PER_TRADE) / perShare);
  const cost = shares * ENTRY;
  const share = cost / ACCOUNT;
  const pass = share <= MAX_POSITION;

  return (
    <section ref={ref} aria-labelledby="height-title" className="scene tone-limit h-[280svh]">
      <div className="limit">
        <div className="bleed limit-head">
          <h3 id="height-title" className="shout">
            {pass ? "Set the stop and the size follows" : "Too tight. The load won’t fit"}
          </h3>
          <p className="max-w-[34rem] text-lg font-bold leading-snug lg:text-xl lg:leading-snug">
            Drag the red line. Quorum sizes a trade from what you can lose, then holds it to limits set in advance.{" "}
            <span className="limit-more">A tighter stop buys more shares, so it isn’t automatically safer.</span>
          </p>
        </div>

        <div className="limit-chart">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={`Simulated price chart. Entry at ₹1,000, stop at ₹${stop}.`}
            className="absolute inset-0 size-full cursor-ns-resize touch-pan-y select-none"
            onPointerDown={(e) => {
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              move(e);
            }}
            onPointerMove={(e) => dragging.current && move(e)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            <rect width={W} height={H} fill="transparent" />
            <rect x={0} width={W} y={y(ENTRY)} height={y(stop) - y(ENTRY)} fill="var(--color-stop)" opacity={0.16} />
            <path d={line} fill="none" stroke="currentColor" strokeWidth={7} strokeLinejoin="bevel" vectorEffect="non-scaling-stroke" />
            <path d={`M0 ${y(ENTRY)}H${W}`} stroke="currentColor" strokeWidth={3} strokeDasharray="4 9" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="limit-tag" style={{ top: `${(y(ENTRY) / H) * 100}%` }}>
            Entry ₹1,000
          </span>
          <div className="limit-stop" style={{ top: `${(y(stop) / H) * 100}%` }}>
            <span>Stop ₹{stop}</span>
          </div>
        </div>

        <div className="limit-gantry" data-hit={!pass} aria-hidden>
          <div className="gantry-post" />
          <div className="gantry-post" />
          <div className="gantry-bar">
            <span>Max 20% of the account</span>
          </div>
          <div className="gantry-load" style={{ "--load": Math.min(share, 0.44) / MAX_POSITION } as React.CSSProperties}>
            <span>{shares.toLocaleString("en-IN")}</span>
            <span>shares</span>
          </div>
          <svg viewBox="0 0 300 92" className="gantry-truck">
            <rect x="8" y="0" width="284" height="52" rx="4" fill="var(--color-info)" />
            <path d={Array.from({ length: 15 }, (_, i) => `M${15 + i * 18.2} 11l7 9-7 9-7-9z`).join("")} fill="var(--color-amber)" />
            <rect x="96" y="32" width="108" height="24" rx="3" fill="var(--color-amber)" stroke="var(--color-tar)" strokeWidth="2.5" />
            <text x="150" y="51" textAnchor="middle" fontSize="20" fontFamily="var(--font-road)" fill="var(--color-tar)">
              {pct(share)}
            </text>
            <circle cx="32" cy="42" r="9" fill="var(--color-stop)" />
            <circle cx="268" cy="42" r="9" fill="var(--color-stop)" />
            <rect x="22" y="52" width="256" height="9" fill="var(--color-tar)" />
            <rect x="30" y="56" width="46" height="36" rx="6" fill="var(--color-tar)" />
            <rect x="224" y="56" width="46" height="36" rx="6" fill="var(--color-tar)" />
          </svg>
        </div>

        <div className="bleed limit-foot">
          <label className="block">
            <span className="font-bold">Stop price</span>
            <input type="range" min={STOP_MIN} max={STOP_MAX} value={stop} onChange={(e) => set(Number(e.target.value))} aria-valuetext={`₹${stop}`} />
          </label>
          <dl className="grid grid-cols-[1fr_1fr_auto] gap-x-4 leading-tight sm:grid-cols-3 sm:gap-x-6">
            <Figure label="At risk, limit 1%" value={pct((shares * perShare) / ACCOUNT)} />
            <Figure label="Position, limit 20%" value={pct(share)} bad={!pass} />
            <Figure label="Cost" value={inr(cost)} />
          </dl>
          <p className="text-lg font-bold leading-snug" aria-live="polite">
            {pass ? "The order can go through." : "Order refused before it is sent."}
            <span className="block note font-normal">Prices here are simulated.</span>
          </p>
        </div>
      </div>
    </section>
  );
}

function Figure({ label, value, bad = false }: { label: string; value: string; bad?: boolean }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="note font-normal">{label}</dt>
      <dd className={`text-[clamp(1.35rem,2.6vw,2.4rem)] font-bold tracking-[-0.015em] tabular-nums ${bad ? "text-stop" : ""}`}>{value}</dd>
    </div>
  );
}
