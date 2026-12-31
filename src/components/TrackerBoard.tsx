"use client";

import { useRef, useState } from "react";
import { benchmark } from "@/lib/benchmark";
import { useScene } from "@/lib/scroll";
import { Zebra } from "./Poster";

const ROWS = [
  { key: "crossing", label: "Crossing paths" },
  { key: "occlusion", label: "Occlusion" },
  { key: "queue", label: "Queue" },
  { key: "moving", label: "Moving camera" },
  { key: "clutter", label: "Clutter" },
] as const;

// The bars run over this range, which the caption states.
const MIN = 0.5;
const MAX = 0.9;
const share = (v: number) => (v - MIN) / (MAX - MIN);

const WHOLE = {
  key: "none",
  label: "Nothing",
  switches: benchmark.full.switches,
  scenes: benchmark.full.scenes,
  finding: "The full tracker. Take a part out and see which road it closes.",
};
const OPTIONS = [WHOLE, ...benchmark.variants];

/** The tracker's own ablation study (docs/benchmark.json in its repository) as a highway board. */
export function TrackerBoard() {
  const ref = useRef<HTMLElement>(null);
  const [picked, setPicked] = useState<(typeof OPTIONS)[number]>(WHOLE);
  useScene(ref);

  return (
    <section ref={ref} aria-labelledby="bench-title" className="scene tone-board h-[150svh] max-lg:h-auto">
      <Zebra />
      <div className="sticky top-0 min-h-svh overflow-clip p-2 sm:p-4">
        <div className="board">
          <div className="flex items-start justify-between gap-6">
            <div>
              <h3 id="bench-title" className="shout lg:text-[min(7.4vw,12svh)]">
                Take a part out
              </h3>
              <p className="mt-3 max-w-[44rem] font-semibold leading-snug lg:text-xl lg:leading-snug">
                The footage has no hand-labelled truth, so I scored the tracker on synthetic drone scenes, each built to break one thing.
              </p>
            </div>
            {/* A national highway shield. */}
            <div className="relative w-[clamp(6.5rem,min(13vw,22svh),12.5rem)] shrink-0 text-tar" aria-live="polite">
              <svg viewBox="0 0 200 210" aria-hidden className="w-full">
                <path d="M100 4c26 20 60 22 88 14 8 60 10 140-88 188C2 158 4 78 12 18c28 8 62 6 88-14z" fill="#f5f3eb" />
                <path d="M100 18c25 16 54 18 78 12 5 54 4 120-78 162C18 150 17 84 22 30c24 6 53 4 78-12z" fill="none" stroke="#131418" strokeWidth="4" />
              </svg>
              <p className="absolute inset-0 flex flex-col items-center justify-center pb-[4%] text-center">
                <span className="text-[clamp(2rem,min(4.4vw,7.6svh),4.2rem)] font-black leading-[0.95] tracking-[-0.06em] tabular-nums">{picked.switches.toFixed(1)}</span>
                <span className="text-[clamp(0.75rem,1vw,0.95rem)] font-extrabold leading-[1.05]">
                  identity
                  <br />
                  switches
                  <br />
                  per clip
                </span>
              </p>
            </div>
          </div>

          <table className="board-rows">
            <caption className="sr-only">
              Tracking accuracy (HOTA) by scene, {picked.key === "none" ? "full tracker" : `without ${picked.label.toLowerCase()}`}
            </caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Scene</th>
                <th scope="col">Change from the full tracker</th>
                <th scope="col">HOTA</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ key, label }) => {
                const full = benchmark.full.scenes[key];
                const now = picked.scenes[key];
                const lost = Math.round((full - now) * 1000) / 1000;
                return (
                  <tr key={key} style={{ "--full": share(full), "--now": share(now) } as React.CSSProperties}>
                    <th scope="row">{label}</th>
                    <td className="board-lost" data-lost={lost > 0.004}>
                      {lost > 0.0005 ? `−${lost.toFixed(3)}` : lost < -0.0005 ? `+${(-lost).toFixed(3)}` : ""}
                    </td>
                    <td className="tabular-nums">{now.toFixed(3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="grid items-end gap-x-12 gap-y-4 lg:grid-cols-[1fr_minmax(0,30rem)]">
            <fieldset>
              <legend className="mb-2.5 font-extrabold">Run it without</legend>
              <div className="flex flex-wrap gap-2">
                {OPTIONS.map((o) => (
                  <label
                    key={o.key}
                    className="btn border-3 border-paint has-checked:border-amber has-checked:bg-amber has-checked:text-tar has-focus-visible:outline-3 has-focus-visible:outline-offset-3 hover:not-has-checked:bg-paint hover:not-has-checked:text-board"
                  >
                    <input type="radio" name="variant" className="sr-only" checked={picked.key === o.key} onChange={() => setPicked(o)} />
                    {o.key === "all" ? "All four" : o.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <p className="min-h-[3.9em] text-lg font-bold leading-snug lg:text-xl lg:leading-snug">{picked.finding}</p>
              <p className="mt-2 text-[0.9375rem] leading-snug">
                HOTA, higher is better; bars run from {MIN.toFixed(1)} to {MAX.toFixed(1)}. It compares versions of this tracker and doesn&apos;t predict accuracy
                on real video.{" "}
                <a href={benchmark.source} target="_blank" rel="noopener noreferrer" className="link font-bold">
                  Method and code
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
