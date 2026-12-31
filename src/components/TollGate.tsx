"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useScene } from "@/lib/scroll";
import { Led } from "./Led";

// The scenario is finding SW-07 in the project: a balance of 100,000 paise and two transfers of
// 70,000. Outcomes follow apps/api/src/transfers.ts (locked) and lab/server.ts (unlocked).
const BALANCE = 1000;
const AMOUNT = 700;
const READ = 12; // ms after a request starts
const WRITE = 62;
const COMMIT = 76;
const START = -58;
const END = 150;

type Run = { delay: number; locked: boolean };
type Frame = Run & { t: number };

/** Everything on the stage follows from one clock, so it can be scrubbed by scroll or played. */
function stage({ t, delay, locked }: Frame) {
  const readB = delay + READ;
  const waits = locked && readB < COMMIT;
  const readsAt = waits ? COMMIT : readB;
  const sees = readsAt < WRITE ? BALANCE : BALANCE - AMOUNT;
  const pays = sees >= AMOUNT;
  const wroteA = t >= WRITE;
  const wroteB = pays && t >= delay + WRITE;
  // Position in units where 0 is the READ line and 1 is the WRITE line.
  const run = (start: number) => (t - start - READ) / (WRITE - READ);
  return {
    a: run(0),
    b: pays ? run(delay) : Math.min(-0.03, run(delay)),
    readA: t >= READ,
    readB: t >= readsAt,
    seesB: sees,
    waiting: waits && t >= readB && t < COMMIT,
    refused: !pays && t >= readsAt,
    barrier: locked && t >= READ && t < COMMIT,
    balance: BALANCE - (wroteA ? AMOUNT : 0) - (wroteB ? AMOUNT : 0),
    done: wroteA && (wroteB || (!pays && t >= readsAt)),
  };
}

const rupees = (v: number) => `${v < 0 ? "−" : ""}₹${Math.abs(v).toLocaleString("en-IN")}`;
const span = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

/** The story the scroll tells: the race without a lock, then the same race with one. */
const story = (p: number): Frame =>
  p < 0.5
    ? { delay: 18, locked: false, t: START + span(p, 0.02, 0.4) * (END - START) }
    : { delay: 18, locked: true, t: START + span(p, 0.52, 0.94) * (END - START) };

export function TollGate() {
  const ref = useRef<HTMLElement>(null);
  const raf = useRef(0);
  const held = useRef<number | null>(null); // where the scroll was when a visitor took over
  const at = useRef(0);
  const [frame, setFrame] = useState<Frame>(story(0));

  useScene(ref, ({ through }) => {
    at.current = through;
    if (held.current !== null && Math.abs(through - held.current) < 0.07) return;
    if (held.current !== null) {
      held.current = null;
      cancelAnimationFrame(raf.current);
    }
    setFrame(story(through));
  });
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const play = useCallback((run: Run) => {
    held.current = at.current;
    cancelAnimationFrame(raf.current);
    const end = run.delay + (run.locked ? 100 : 120);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFrame({ ...run, t: end });
      return;
    }
    let from = 0;
    const tick = (now: number) => {
      from ||= now;
      const t = START + (now - from) / 13;
      setFrame({ ...run, t: Math.min(t, end) });
      if (t < end) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  const s = stage(frame);
  const broken = s.balance < 0;
  const verdict = !s.done
    ? frame.locked
      ? "With the row locked, the second request has to wait at the gate."
      : "It holds ₹1,000. Two requests each try to take ₹700."
    : broken
      ? "Yes. Both read ₹1,000 before either one wrote."
      : frame.locked
        ? "No. The second one waited, read ₹300 and was refused."
        : "Not this time. The second one arrived late enough to read ₹300. That was luck.";

  return (
    <section ref={ref} aria-labelledby="toll-title" className="scene tone-toll h-[460svh]" data-broken={broken}>
      <div className="toll">
        <div className="bleed toll-head">
          <div>
            <h3 id="toll-title" className="shout">
              Can you overspend this wallet?
            </h3>
            <p className="mt-3 toll-verdict min-h-[2.6em] max-w-[36rem] text-lg font-bold leading-snug lg:text-[1.6rem] lg:leading-[1.2] lg:tracking-[-0.02em]" aria-live="polite">
              {verdict}
            </p>
          </div>
          <div className="toll-display">
            <span className="block font-extrabold leading-none">Wallet balance</span>
            <Led text={(s.balance < 0 ? `−₹${-s.balance}` : `₹${s.balance}`).padStart(5, " ")} className="mt-3 h-auto w-full" />
            <span className="sr-only">{rupees(s.balance)}</span>
          </div>
        </div>

        <div className="toll-road" aria-hidden>
          <div className="toll-line toll-read">
            <span>Read</span>
          </div>
          <div className="toll-line toll-write">
            <span>Write</span>
          </div>
          <Lorry at={s.a} lane={0} tone="var(--color-paint)" ink="var(--color-tar)" note={s.readA ? `Reads ${rupees(BALANCE)}` : "First request"} />
          <Lorry
            at={s.b}
            lane={1}
            tone={s.refused ? "#6d6e74" : "var(--color-stop)"}
            ink="var(--color-paint)"
            note={s.refused ? `Reads ${rupees(s.seesB)}. Refused, 409` : s.waiting ? "Waits for the lock" : s.readB ? `Reads ${rupees(s.seesB)}` : "Second request"}
          />
          <div className="toll-barrier" data-down={s.barrier} data-armed={frame.locked}>
            <i />
          </div>
        </div>

        <div className="bleed toll-controls">
          <label className="block">
            <span className="flex justify-between gap-4 font-extrabold">
              <span>Second request arrives</span>
              <span className="whitespace-nowrap tabular-nums">{frame.delay === 0 ? "at the same moment" : `${frame.delay} ms later`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={96}
              step={2}
              value={frame.delay}
              onChange={(e) => play({ delay: Number(e.target.value), locked: frame.locked })}
              aria-valuetext={`${frame.delay} milliseconds later`}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="btn border-3 border-current has-checked:bg-tar has-checked:text-paint has-focus-visible:outline-3 has-focus-visible:outline-offset-3">
              <input
                type="checkbox"
                role="switch"
                className="sr-only"
                checked={frame.locked}
                onChange={(e) => play({ delay: frame.delay, locked: e.target.checked })}
              />
              {frame.locked ? "Row lock is on" : "Turn the row lock on"}
            </label>
            <button type="button" onClick={() => play({ delay: frame.delay, locked: frame.locked })} className="btn bg-tar text-paint hover:bg-paint hover:text-tar">
              Send both again
            </button>
          </div>
          <p className="toll-source text-[0.9375rem] font-semibold leading-snug">
            <code className="font-mono font-bold">SELECT … FOR UPDATE</code> is the gate. Timings are illustrative; the outcomes match{" "}
            <a
              href="https://github.com/SiddhantSwan12/AppSec/blob/main/docs/FINDINGS.md"
              target="_blank"
              rel="noopener noreferrer"
              className="link font-extrabold"
            >
              finding SW-07
            </a>{" "}
            and a test against real PostgreSQL locks.
          </p>
        </div>
      </div>
    </section>
  );
}

function Lorry({ at, lane, tone, ink, note }: { at: number; lane: 0 | 1; tone: string; ink: string; note: string }) {
  return (
    <div className="lorry" data-lane={lane} style={{ "--at": at.toFixed(4), "--tone": tone, "--ink": ink } as React.CSSProperties}>
      <span className="lorry-note">{note}</span>
      <svg viewBox="0 0 440 150" className="block w-full overflow-visible">
        <rect x="0" y="0" width="318" height="112" rx="4" fill="var(--tone)" />
        {/* The painted border every lorry on this road wears. */}
        <path
          d={Array.from({ length: 21 }, (_, i) => `M${4 + i * 15} 108l7.5-13 7.5 13z`).join("")}
          fill="var(--color-amber)"
        />
        <rect x="0" y="108" width="318" height="5" fill="var(--color-info)" />
        <text x="159" y="91" textAnchor="middle" fontSize="76" fontWeight="900" letterSpacing="-4" fill="var(--ink)">
          ₹700
        </text>
        <path d="M326 20h62c14 0 24 8 30 22l16 38v33H326z" fill="var(--color-info)" />
        <path d="M348 32h36c9 0 16 5 20 14l10 24h-66z" fill="#bfe0ee" />
        <rect x="326" y="96" width="110" height="8" fill="var(--color-amber)" />
        <rect x="428" y="84" width="10" height="13" rx="2" fill="#fff3c4" />
        <rect x="8" y="113" width="426" height="8" fill="#08090c" />
        {[52, 112, 268, 384].map((x) => (
          <g key={x}>
            <circle cx={x} cy="124" r="25" fill="#08090c" />
            <circle cx={x} cy="124" r="11" fill="#8b8d95" />
          </g>
        ))}
      </svg>
    </div>
  );
}
