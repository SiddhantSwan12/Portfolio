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

/** Grid columns that give each word a share of the line that suits its length. */
export const columns = (...words: Word[]) => words.map((w) => `${lettering[w].w}fr`);
