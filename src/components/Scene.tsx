"use client";

import { useRef, type ReactNode } from "react";
import { useScene } from "@/lib/scroll";

/** Lets server-rendered content follow the scroll through `--in` and `--p`. */
export function Scene({ as: Tag = "section", id, label, className, children }: { as?: "section" | "div" | "li"; id?: string; label?: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref);
  return (
    <Tag ref={ref as never} id={id} aria-labelledby={label} className={className}>
      {children}
    </Tag>
  );
}
