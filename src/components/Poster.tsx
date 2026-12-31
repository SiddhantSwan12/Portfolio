"use client";

import { useRef, type ReactNode } from "react";
import type { Word } from "@/lib/lettering";
import { useScene } from "@/lib/scroll";
import { columns, Painted } from "./Painted";
import { Sign } from "./Sign";

/** Bars that rise ahead of a scene and close into its colour, like walking onto a zebra crossing. */
export function Zebra() {
  return (
    <div className="zebra" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </div>
  );
}

/** Opens a project: its name lies flat on the road and stands up as you reach it. */
export function Poster({
  id,
  tone,
  title,
  words,
  sign,
  links,
  stack,
  children,
}: {
  id: string;
  tone: string;
  title: string;
  words: Word[];
  sign: "toll" | "height" | "silence";
  links: { label: string; href: string }[];
  stack: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return (
    <article ref={ref} id={id} className={`scene poster ${tone}`}>
      <Zebra />
      <h2 aria-label={title} className="poster-words bleed" data-count={words.length} style={{ "--cols": columns(...words).join(" ") } as React.CSSProperties}>
        {words.map((w, i) => (
          <span key={w} className="poster-word" style={{ "--i": i } as React.CSSProperties}>
            <Painted word={w} className="h-full" />
          </span>
        ))}
      </h2>
      <div className="bleed grid items-start gap-x-14 gap-y-6 pb-14 pt-7 sm:grid-cols-[auto_1fr] lg:pb-20 lg:pt-10">
        <Sign kind={sign} className="poster-sign size-28 sm:size-36 lg:size-[clamp(10rem,15vw,15rem)]" />
        <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div className="flex max-w-[46rem] flex-col gap-4 lead">{children}</div>
          <div className="flex flex-col gap-5">
            <p className="flex flex-wrap gap-2.5">
              {links.map((l, i) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`btn ${i ? "border-3 border-current" : "bg-[var(--fg)] text-[var(--bg)]"} hover:border-tar hover:bg-tar hover:text-paint`}
                >
                  {l.label}
                </a>
              ))}
            </p>
            <p className="font-normal leading-normal">{stack}</p>
          </div>
        </div>
      </div>
    </article>
  );
}
