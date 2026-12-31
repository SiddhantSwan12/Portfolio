"use client";

import { useEffect, useState } from "react";
import { capture } from "@/lib/content";
import { Led } from "./Led";

const BEAT = 520;

/**
 * The red light at the start. It counts down once per visit while the tracks load, holds at one if
 * they are late, and any scroll, key or tap goes straight through it.
 *
 * The page shows without it until the inline script in the layout sets `data-signal`, so nobody
 * without scripts, with reduced motion, or on a second page view is ever stopped here.
 */
export function Signal({ ready, onGreen }: { ready: boolean; onGreen: () => void }) {
  const [count, setCount] = useState(3);
  const [state, setState] = useState<"red" | "green" | "gone">("red");

  useEffect(() => {
    if (document.documentElement.dataset.signal !== "on") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the document knows whether the signal is on
      setState("gone");
      onGreen();
      return;
    }
    const go = () => setCount(0);
    const events = ["wheel", "touchmove", "keydown", "pointerdown"] as const;
    events.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
    return () => events.forEach((e) => window.removeEventListener(e, go));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once
  }, []);

  useEffect(() => {
    if (state !== "red") return;
    if (count === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the last beat turns the light
      setState("green");
      onGreen();
      return;
    }
    if (count === 1 && !ready) {
      // Never hold anyone up for a slow connection.
      const late = setTimeout(() => setCount(0), 2500);
      return () => clearTimeout(late);
    }
    const t = setTimeout(() => setCount(count - 1), BEAT);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onGreen is stable enough for one call
  }, [count, ready, state]);

  useEffect(() => {
    if (state !== "green") return;
    try {
      sessionStorage.setItem("signal", "passed");
    } catch {
      // Without storage the light simply shows again next time.
    }
    const t = setTimeout(() => {
      delete document.documentElement.dataset.signal;
      setState("gone");
    }, 1000);
    return () => clearTimeout(t);
  }, [state]);

  if (state === "gone") return null;
  return (
    <div className="signal" data-state={state} aria-hidden>
      <div className="signal-lens" />
      <div className="signal-face">
        <Led text={state === "green" ? "GO" : String(count || 1)} className="h-[min(56svh,78vw)] w-auto" />
        <p className="signal-line">
          {capture.roadUsers} road users
          <br />
          are waiting
        </p>
      </div>
    </div>
  );
}
