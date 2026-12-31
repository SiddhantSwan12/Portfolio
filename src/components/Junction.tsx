"use client";

import { useCallback, useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { capture, profile } from "@/lib/content";
import { JunctionScene, type Frame } from "@/lib/junction/scene";
import { loadCapture } from "@/lib/junction/tracks";
import { columns, Painted } from "./Painted";
import { Signal } from "./Signal";

type Phase = "street" | "under" | "rising" | "counting" | "drone";
const phaseAt = (p: number): Phase => (p < 0.1 ? "street" : p < 0.45 ? "rising" : p < 0.78 ? "counting" : "drone");
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The climb is this many screens of scroll, at the end of the stage. */
const CLIMB = 3.3;

/** The opening. `children` is the sign the road passes under before the camera climbs. */
export function Junction({ children }: { children: ReactNode }) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const seenRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<JunctionScene | null>(null);
  const greenRef = useRef(false);
  const [phase, setPhase] = useState<Phase>("street");
  const [following, setFollowing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const abort = new AbortController();
    const cleanups: (() => void)[] = [];

    // The readouts change every frame, so they are written straight to the page.
    const onFrame = (f: Frame) => {
      if (clockRef.current) clockRef.current.textContent = clock(f.time);
      if (countRef.current) countRef.current.textContent = String(f.onScreen);
      if (seenRef.current) seenRef.current.textContent = String(f.seen);
      setFollowing(f.following);
      const tag = tagRef.current;
      if (!tag) return;
      canvas.style.cursor = f.target ? "pointer" : "";
      tag.style.opacity = f.target ? "1" : "0";
      if (!f.target) return;
      const flip = f.target.x > canvas.clientWidth - 260;
      tag.style.transform = `translate(${f.target.x + (flip ? -18 : 18)}px, ${f.target.y - 18}px) translate(${flip ? "-100%" : "0"}, -100%)`;
      tag.firstElementChild!.textContent = `${f.target.mode} ${f.target.id}`;
      tag.lastElementChild!.textContent = f.target.kmh < 2 ? "Stopped" : `${Math.round(f.target.kmh)} km/h`;
    };

    loadCapture("/data/junction.bin.gz", abort.signal)
      .then((data) => {
        if (abort.signal.aborted) return;
        const scene = new JunctionScene(canvas, data, still, onFrame);
        scene.paused = !greenRef.current;
        sceneRef.current = scene;

        const onScroll = () => {
          const view = window.innerHeight;
          const scrolled = -stage.getBoundingClientRect().top;
          const climb = view * CLIMB;
          const p = Math.min(1, Math.max(0, (scrolled - (stage.offsetHeight - view - climb)) / climb));
          const under = scrolled > view * 0.3;
          scene.setProgress(p);
          setPhase(under && p < 0.1 ? "under" : phaseAt(p));
          if (under) scene.release();
        };
        const visible = new IntersectionObserver(([entry]) => (entry.isIntersecting ? scene.start() : scene.stop()));
        const sized = new ResizeObserver(() => {
          scene.resize();
          onScroll();
        });
        const onKey = (e: KeyboardEvent) => {
          if (e.key === "Escape") scene.release();
        };
        visible.observe(stage);
        sized.observe(canvas);
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("keydown", onKey);
        cleanups.push(() => {
          visible.disconnect();
          sized.disconnect();
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("keydown", onKey);
          scene.destroy();
          sceneRef.current = null;
        });
        onScroll();
        setState("ready");
      })
      .catch((error) => {
        if (abort.signal.aborted) return;
        console.warn(error);
        setState("failed");
      });

    return () => {
      abort.abort();
      cleanups.forEach((fn) => fn());
    };
  }, []);

  const onGreen = useCallback(() => {
    greenRef.current = true;
    if (sceneRef.current) sceneRef.current.paused = false;
  }, []);

  const togglePause = () => {
    if (!sceneRef.current) return;
    sceneRef.current.paused = !paused;
    setPaused(!paused);
  };

  const aim = (e: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const box = e.currentTarget.getBoundingClientRect();
    sceneRef.current?.setPointer({ x: e.clientX - box.left, y: e.clientY - box.top });
  };

  // A caption reached by keyboard brings its own part of the scroll with it.
  const reveal = (to: Phase) => (event: FocusEvent) => {
    const stage = stageRef.current;
    if (!stage || phase === to || !(event.target as HTMLElement).matches(":focus-visible")) return;
    const end = stage.offsetHeight - window.innerHeight;
    window.scrollTo({ top: stage.offsetTop + (to === "drone" ? end - window.innerHeight * CLIMB * 0.05 : 0) });
  };

  return (
    <section ref={stageRef} id="top" data-phase={phase} aria-label="Introduction" className="stage relative bg-night text-paint">
      <Signal ready={state !== "loading"} onGreen={onGreen} />
      <div id="traffic-intelligence" className="absolute bottom-[112svh]" aria-hidden />
      <div className="sticky top-0 h-svh overflow-hidden">
        {state === "failed" ? (
          <picture>
            <source media="(max-aspect-ratio: 95/100)" srcSet="/junction-tall.jpg" />
            <img src="/junction-wide.jpg" alt="" className="absolute inset-0 size-full object-cover" />
          </picture>
        ) : null}
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="A road junction in Pune at night, with the name Siddhant Swan painted across it. Tracked vehicles drive over the letters while people wait and cross."
          className={`absolute inset-0 size-full transition-opacity duration-500 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
          onPointerMove={aim}
          onPointerLeave={() => sceneRef.current?.setPointer(null)}
          onClick={(e) => {
            aim(e);
            sceneRef.current?.toggleFollow();
          }}
        />
        <div aria-hidden className="stage-shade pointer-events-none absolute inset-0" />

        <div ref={tagRef} aria-hidden className="plate pointer-events-none absolute left-0 top-0 flex gap-3 text-base opacity-0">
          <span />
          <span />
        </div>

        <div className="caption caption-street" onFocus={reveal("street")}>
          <h1 className="sr-only">{profile.name}</h1>
          <div className="bleed grid items-end gap-x-12 gap-y-5 pb-6 lg:grid-cols-[minmax(0,46rem)_1fr] lg:pb-9">
            <p className="subtitle">
              {profile.role}{" "}
              <span className="text-amber">
                The traffic on my name is real: {capture.roadUsers} road users my own system tracked at a junction in Pune.
              </span>
            </p>
            <div className="flex flex-col gap-4 lg:items-end">
              <div className="flex flex-wrap gap-2.5">
                {state === "failed" ? null : (
                  <button
                    type="button"
                    onClick={() => (following ? sceneRef.current?.release() : sceneRef.current?.followAny())}
                    className="btn bg-amber text-tar hover:bg-paint motion-reduce:hidden"
                  >
                    {following ? "Get out" : "Ride with one"}
                  </button>
                )}
                <a href="#contact" className="btn bg-paint text-tar hover:bg-amber">
                  Get in touch
                </a>
                <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="btn border-3 border-paint hover:bg-paint hover:text-tar">
                  Résumé
                </a>
              </div>
              {state === "failed" ? null : (
                <p className="note tabular-nums text-paint/75">
                  <button type="button" onClick={togglePause} className="link relative mr-3 text-paint after:absolute after:-inset-3 motion-reduce:hidden">
                    {paused ? "Play" : "Pause"}
                  </button>
                  <span ref={clockRef} className="inline-block min-w-[3.2ch] text-right">0:00</span> of {clock(capture.seconds)}, <span ref={countRef} className="inline-block min-w-[2.1ch] text-right">0</span> on the road
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="caption caption-counting" aria-hidden>
          <div className="bleed pb-6 lg:pb-9">
            <span ref={seenRef} className="tally">
              0
            </span>
            <span className="mt-3 block subtitle">
              road users, one exposure
            </span>
          </div>
        </div>

        <div className="caption caption-drone" onFocus={reveal("drone")}>
          <div className="bleed pb-6 lg:pb-9">
            <div className="mb-6 grid items-end gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,46rem)_1fr]">
              <p className="font-normal leading-snug lg:text-xl lg:leading-snug">
                The whole recording at once: {capture.length} of a busy junction, with {capture.motorcycles} motorcycles, {capture.cars} cars and{" "}
                {capture.people} people on foot. Each keeps one identity through occlusion, crossings and long stops. Built for the FlytBase
                Visual Hackathon.
              </p>
              <div className="flex flex-wrap gap-2.5 lg:justify-end">
                <a href={capture.live} target="_blank" rel="noopener noreferrer" className="btn bg-amber text-tar hover:bg-paint">
                  Open the live dashboard
                </a>
                <a href={capture.repo} target="_blank" rel="noopener noreferrer" className="btn border-3 border-paint hover:bg-paint hover:text-tar">
                  Source
                </a>
              </div>
            </div>
            <h2
              aria-label="Traffic Intelligence"
              className="grid gap-x-[2.6vw] gap-y-2 md:grid-cols-(--cols)"
              style={{ "--cols": columns("TRAFFIC", "INTELLIGENCE").join(" ") } as React.CSSProperties}
            >
              <Painted word="TRAFFIC" className="h-[11svh] md:h-[24svh]" />
              <Painted word="INTELLIGENCE" className="h-[11svh] md:h-[24svh]" />
            </h2>
          </div>
        </div>
      </div>

      {children}
      <div className="h-[370svh]" aria-hidden />
    </section>
  );
}
