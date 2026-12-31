"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { clean, markRemoved } from "@/lib/cleaner";
import { useScene } from "@/lib/scroll";

const SAMPLES = [
  { label: "A changed mind", text: "um so let's meet at 5, no wait, at 6 and uh we can we can review the the export" },
  { label: "Too many fillers", text: "The tests passed, uh, so merge it um now. You know, I think we are done for today uh." },
  { label: "Words that should stay", text: "I know that that works, but it was a long long time ago. Is it at 5? No, at 6." },
];
const SPOKEN = 0.5; // the point on the clock where the last word has been said
const CLEANED = 0.62;

/** OpenDictate's cleanup rules, run on speech you can edit. The noise falls out of the sentence. */
export function SilenceZone() {
  const ref = useRef<HTMLElement>(null);
  const raf = useRef(0);
  const held = useRef<number | null>(null);
  const at = useRef(0);
  const [text, setText] = useState(SAMPLES[0].text);
  const [clock, setClock] = useState(0);

  const { result, words } = useMemo(() => {
    const result = clean(text);
    return { result, words: markRemoved(text, result).filter((w) => w.text.trim()) };
  }, [text]);
  const removed = words.filter((w) => w.removed).length;

  useScene(ref, ({ through }) => {
    at.current = through;
    if (held.current !== null && Math.abs(through - held.current) < 0.12) return;
    held.current = null;
    cancelAnimationFrame(raf.current);
    setClock(Math.min(1, through / 0.72));
  });
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const play = (next: string) => {
    held.current = at.current;
    cancelAnimationFrame(raf.current);
    setText(next);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setClock(1);
      return;
    }
    let from = 0;
    const tick = (now: number) => {
      from ||= now;
      const t = Math.min(1, (now - from) / 3000);
      setClock(t);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const said = Math.ceil((clock / SPOKEN) * words.length);
  const cleaned = clock >= CLEANED;
  let fall = 0;

  return (
    <section ref={ref} aria-labelledby="silence-title" className="scene tone-silence h-[320svh]">
      <div className="silence">
        <div className="bleed flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pt-20 lg:pt-24">
          <h3 id="silence-title" className="text-[clamp(1.35rem,2.35vw,2.35rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">
            {cleaned ? `What gets typed, ${removed} ${removed === 1 ? "word" : "words"} quieter` : "What you said"}
          </h3>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                aria-pressed={text === s.text}
                onClick={() => play(s.text)}
                className="btn border-3 border-paint hover:bg-paint hover:text-stop aria-pressed:bg-paint aria-pressed:text-stop"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <p className="speech bleed" data-cleaned={cleaned} data-long={text.length > 120} aria-hidden>
          {words.map((w, i) => (
            <span
              key={`${i}-${w.text}`}
              className="speech-word"
              data-said={i < said}
              data-removed={w.removed}
              style={{ "--n": w.removed ? fall++ : 0, "--tip": `${((i * 47) % 50) - 25}deg` } as React.CSSProperties}
            >
              <span>
                <b>{w.text}</b>
              </span>
            </span>
          ))}
        </p>

        <div className="bleed grid items-end gap-x-12 gap-y-4 pb-6 lg:grid-cols-2 lg:pb-9">
          <label className="flex flex-col gap-2">
            <span className="font-extrabold">Say something else</span>
            <textarea
              value={text}
              maxLength={200}
              rows={2}
              onChange={(e) => {
                held.current = at.current;
                cancelAnimationFrame(raf.current);
                setText(e.target.value);
                setClock(1);
              }}
              className="w-full resize-none rounded-lg border-3 border-paint bg-transparent px-3.5 pb-1.5 pt-2.5 font-semibold leading-snug"
            />
          </label>
          <div aria-live="polite" className="font-semibold leading-snug">
            <span className="font-extrabold">Lands in your app as</span>
            <p className="mt-2 rounded-lg bg-paint px-4 pb-2 pt-3 text-lg font-bold leading-snug text-tar">{result || "Nothing left to type."}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
