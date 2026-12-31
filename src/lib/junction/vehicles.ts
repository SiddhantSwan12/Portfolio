import { MOTORCYCLE, PEDESTRIAN, SHAPES } from "./shapes";
import type { Track } from "./tracks";

/** x, y, heading x, heading y, offset (ahead, left, up), half size (long, wide, tall), rgb, presence (+2 if it glows) */
export const FLOATS = 14;

type Rgb = readonly [number, number, number];
type Box = readonly [ahead: number, left: number, up: number, long: number, wide: number, tall: number, colour: Rgb, glow?: number];

const LAMP: Rgb = [1, 0.93, 0.75];
const TAIL: Rgb = [1, 0.1, 0.05];
const GLASS: Rgb = [0.05, 0.07, 0.09];
const RUBBER: Rgb = [0.05, 0.05, 0.055];
const SKIN: Rgb = [0.42, 0.27, 0.19];

// The footage gives position, size and time. Paint colours are mine.
const PAINT: Rgb[] = [
  [0.92, 0.92, 0.9], [0.95, 0.95, 0.93], [0.72, 0.74, 0.76], [0.98, 0.74, 0.02], [0.8, 0.1, 0.07],
  [0.05, 0.27, 0.62], [0.9, 0.9, 0.88], [0.16, 0.17, 0.19], [0.02, 0.42, 0.28], [0.95, 0.42, 0.05],
];
const SHIRT: Rgb[] = [
  [0.95, 0.95, 0.92], [0.98, 0.7, 0.05], [0.85, 0.13, 0.1], [0.08, 0.35, 0.75], [0.05, 0.5, 0.33], [0.93, 0.45, 0.12], [0.55, 0.2, 0.5], [0.25, 0.27, 0.3],
];

const pair = (ahead: number, left: number, up: number, colour: Rgb, wide = 0.2): Box[] => [
  [ahead, left, up, 0.07, wide, 0.12, colour, 1],
  [ahead, -left, up, 0.07, wide, 0.12, colour, 1],
];

const cache = new Map<number, Box[]>();

/** The solids that make up one road user, in its own frame. */
export function boxesFor(t: Track): Box[] {
  const known = cache.get(t.id);
  if (known) return known;
  const pick = (list: Rgb[], salt: number) => list[(t.id * 7 + salt * 13 + (t.id >> 3)) % list.length];
  const { long, wide } = SHAPES[t.shape];
  let boxes: Box[];
  if (t.shape === PEDESTRIAN) {
    const trousers = pick(PAINT, 3);
    // The legs come first: the scene swings them.
    boxes = [
      [0, 0.09, 0.4, 0.09, 0.075, 0.4, trousers],
      [0, -0.09, 0.4, 0.09, 0.075, 0.4, trousers],
      [0, 0, 1.08, 0.14, 0.24, 0.32, pick(SHIRT, 1)],
      [0, 0, 1.56, 0.12, 0.12, 0.14, SKIN],
    ];
  } else if (t.shape === MOTORCYCLE) {
    boxes = [
      [0, 0, 0.33, long, 0.09, 0.33, RUBBER],
      [0.05, 0, 0.72, 0.62, 0.2, 0.17, pick(PAINT, 5)],
      [-0.2, 0, 1.2, 0.2, 0.27, 0.36, pick(SHIRT, 2)],
      [-0.14, 0, 1.72, 0.17, 0.16, 0.17, pick(PAINT, 2)],
      [0.72, 0, 0.92, 0.06, 0.15, 0.12, LAMP, 1],
      [-0.94, 0, 0.75, 0.05, 0.12, 0.07, TAIL, 1],
    ];
  } else if (SHAPES[t.shape].name === "Car") {
    const c = pick(PAINT, 0);
    boxes = [
      [0, 0, 0.24, long * 0.84, wide - 0.02, 0.24, RUBBER],
      [0, 0, 0.62, long, wide, 0.26, c],
      [-0.12 * long, 0, 1.08, long * 0.58, wide - 0.11, 0.24, GLASS],
      [-0.14 * long, 0, 1.36, long * 0.48, wide - 0.13, 0.06, c],
      ...pair(long, wide - 0.26, 0.66, LAMP),
      ...pair(-long, wide - 0.22, 0.7, TAIL, 0.17),
    ];
  } else {
    const c = pick(PAINT, 0);
    const bus = SHAPES[t.shape].name === "Bus";
    const van = SHAPES[t.shape].name === "Van";
    const cab = bus ? 0 : van ? 0.6 : 0.95;
    const roof = van ? 0.75 : 1.15;
    boxes = [
      [0, 0, 0.42, long - 0.2, wide - 0.15, 0.4, RUBBER],
      [-cab, 0, 0.8 + roof, long - cab, wide, roof, bus ? ([0.82, 0.1, 0.07] as const) : c],
      ...(bus
        ? ([[0, 0, 2.2, long + 0.02, wide + 0.02, 0.42, GLASS]] as Box[])
        : ([
            [long - cab, 0, van ? 1.05 : 1.35, cab, wide - 0.08, van ? 0.32 : 0.62, van ? c : pick(PAINT, 4)],
            [long - cab - 0.1, 0, van ? 1.6 : 1.75, cab, wide - 0.14, 0.28, GLASS],
          ] as Box[])),
      ...pair(long + 0.02, wide - 0.35, 0.85, LAMP),
      ...pair(-long, wide - 0.3, 0.95, TAIL, 0.18),
    ];
  }
  cache.set(t.id, boxes);
  return boxes;
}
