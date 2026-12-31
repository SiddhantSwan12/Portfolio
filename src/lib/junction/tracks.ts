// Reads public/data/junction.bin.gz, written by scripts/bake-junction.mjs.
import { SHAPES } from "./shapes";

export type Track = {
  id: number;
  /** The tracker's label. */
  mode: number;
  /** Index into SHAPES, from the size of the tracked box. */
  shape: number;
  parked: boolean;
  /** The samples in the replay, or null. Every track is in the long exposure, whole. */
  replay: [number, number] | null;
  /** Index of the first sample on the shared clock. */
  first: number;
  /** x, y pairs in metres east and north of the junction. */
  xy: Float32Array;
  /** Unit heading at each sample. */
  heading: Float32Array;
  /** Metres covered by each sample. */
  gone: Float32Array;
};

export type Capture = {
  tracks: Track[];
  /** Seconds between samples. */
  step: number;
  /** Seconds. */
  duration: number;
};

export async function loadCapture(url: string, signal?: AbortSignal): Promise<Capture> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`Capture failed to load: ${res.status}`);
  let bytes = await res.arrayBuffer();
  const magic = new Uint8Array(bytes, 0, 2);
  // Some hosts send the file with Content-Encoding: gzip, in which case it is already unpacked.
  if (magic[0] === 0x1f && magic[1] === 0x8b) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    bytes = await new Response(stream).arrayBuffer();
  }
  return decode(bytes);
}

export function decode(bytes: ArrayBuffer): Capture {
  const v = new DataView(bytes);
  const count = v.getUint16(0, true);
  const step = v.getUint16(2, true) / 10000;
  const units = v.getUint16(4, true);
  const tracks: Track[] = [];
  let o = 6;
  let end = 0;
  const change = () => {
    let z = 0;
    for (let shift = 0; ; shift += 7) {
      const b = v.getUint8(o++);
      z |= (b & 127) << shift;
      if (b < 128) return z & 1 ? -(z + 1) / 2 : z / 2;
    }
  };
  for (let i = 0; i < count; i++) {
    const id = v.getUint16(o, true);
    const mode = v.getUint8(o + 2);
    const kind = v.getUint8(o + 3);
    const first = v.getUint16(o + 4, true);
    const n = v.getUint16(o + 6, true);
    const from = v.getUint16(o + 8, true);
    const to = v.getUint16(o + 10, true);
    const turn = (v.getUint8(o + 12) / 128) * Math.PI;
    let x = v.getInt16(o + 13, true);
    let y = v.getInt16(o + 15, true);
    o += 17;
    const xy = new Float32Array(n * 2);
    xy[0] = x / units;
    xy[1] = y / units;
    for (let k = 1, dx = 0, dy = 0; k < n; k++) {
      dx += change();
      dy += change();
      x += dx;
      y += dy;
      xy[k * 2] = x / units;
      xy[k * 2 + 1] = y / units;
    }
    const gone = new Float32Array(n);
    for (let k = 1; k < n; k++) gone[k] = gone[k - 1] + Math.hypot(xy[k * 2] - xy[k * 2 - 2], xy[k * 2 + 1] - xy[k * 2 - 1]);
    const shape = kind & 63;
    const replay: Track["replay"] = kind < 128 ? [from, to] : null;
    tracks.push({ id, mode, shape, parked: !!(kind & 64), replay, first, xy, heading: headings(xy, n, replay ? from : 0, turn, SHAPES[shape].axle), gone });
    end = Math.max(end, first + n - 1);
  }
  return { tracks, step, duration: end * step };
}

/** A point on the smooth curve through the samples, `f` of the way from sample k to the next. */
function along(xy: Float32Array, n: number, k: number, f: number, axis: 0 | 1) {
  const b = xy[k * 2 + axis];
  const c = xy[k * 2 + 2 + axis];
  const a = k > 0 ? xy[k * 2 - 2 + axis] : 2 * b - c;
  const d = k + 2 < n ? xy[k * 2 + 4 + axis] : 2 * c - b;
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

/** The front pulls the rear wheels along, so a vehicle turns only as far as it rolls: it can't spin on the spot or flip. */
function headings(xy: Float32Array, n: number, from: number, turn: number, axle: number): Float32Array {
  const out = new Float32Array(n * 2);
  // Before the replay only the long exposure reads the heading, so the direction of travel will do.
  for (let k = 0; k < from; k++) {
    const dx = xy[k * 2 + 2] - xy[k * 2];
    const dy = xy[k * 2 + 3] - xy[k * 2 + 1];
    const l = Math.hypot(dx, dy) || 1;
    out[k * 2] = dx / l;
    out[k * 2 + 1] = dy / l;
  }
  let hx = Math.cos(turn);
  let hy = Math.sin(turn);
  let rx = xy[from * 2] - hx * axle;
  let ry = xy[from * 2 + 1] - hy * axle;
  out[from * 2] = hx;
  out[from * 2 + 1] = hy;
  for (let k = from; k + 1 < n; k++) {
    for (let part = 1; part <= 3; part++) {
      const x = along(xy, n, k, part / 3, 0);
      const y = along(xy, n, k, part / 3, 1);
      const l = Math.hypot(x - rx, y - ry);
      if (l > 1e-6) {
        hx = (x - rx) / l;
        hy = (y - ry) / l;
      }
      rx = x - hx * axle;
      ry = y - hy * axle;
    }
    out[k * 2 + 2] = hx;
    out[k * 2 + 3] = hy;
  }
  return out;
}

export type Place = { x: number; y: number; hx: number; hy: number; gone: number };

/** Where a track is `s` samples after its first, or null when it is not in the replay. */
export function place(t: Track, s: number): Place | null {
  const n = t.xy.length / 2;
  if (n < 2 || !t.replay || s < t.replay[0] || s > t.replay[1]) return null;
  const k = Math.min(n - 2, Math.floor(s));
  const f = s - k;
  const hx = t.heading[k * 2] * (1 - f) + t.heading[k * 2 + 2] * f;
  const hy = t.heading[k * 2 + 1] * (1 - f) + t.heading[k * 2 + 3] * f;
  const l = Math.hypot(hx, hy) || 1;
  return { x: along(t.xy, n, k, f, 0), y: along(t.xy, n, k, f, 1), hx: hx / l, hy: hy / l, gone: t.gone[k] * (1 - f) + t.gone[k + 1] * f };
}
