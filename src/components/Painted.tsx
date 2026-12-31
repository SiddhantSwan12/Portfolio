import { lettering, type Word } from "@/lib/lettering";

/** Road lettering. It fills whatever box it is given, the way paint is stretched along a road. */
export function Painted({ word, className = "" }: { word: Word; className?: string }) {
  const { w, h, d } = lettering[word];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className={`block w-full ${className}`}>
      <path d={d} fill="currentColor" />
    </svg>
  );
}
