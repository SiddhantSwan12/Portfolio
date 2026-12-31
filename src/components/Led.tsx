// A 5 by 7 dot matrix, as on signal timers and toll booths.
const GLYPHS: Record<string, string> = {
  "0": "01110100011001110101110011000101110",
  "1": "00100011000010000100001000010001110",
  "2": "01110100010000100010001000100011111",
  "3": "11111000100010000010000011000101110",
  "4": "00010001100101010010111110001000010",
  "5": "11111100001111000001000011000101110",
  "6": "00110010001000011110100011000101110",
  "7": "11111000010001000100010000100001000",
  "8": "01110100011000101110100011000101110",
  "9": "01110100011000101111000010001001100",
  "₹": "11111000101111100010111000100000100",
  "−": "00000000000000011111000000000000000",
  G: "01110100011000010111100011000101111",
  O: "01110100011000110001100011000101110",
  " ": "0".repeat(35),
};

/** Unlit dots stay faintly visible, as they do on the real thing. */
export function Led({ text, className = "" }: { text: string; className?: string }) {
  const chars = [...text];
  return (
    <svg viewBox={`0 0 ${chars.length * 6 - 1} 7`} aria-hidden className={`block ${className}`}>
      {chars.flatMap((c, i) =>
        [...(GLYPHS[c] ?? GLYPHS[" "])].map((on, k) => (
          <circle key={`${i}-${k}`} cx={i * 6 + (k % 5) + 0.5} cy={Math.floor(k / 5) + 0.5} r={0.42} fill="currentColor" opacity={on === "1" ? 1 : 0.1} />
        )),
      )}
    </svg>
  );
}
