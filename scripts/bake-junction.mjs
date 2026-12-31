// Turns the published output of the Traffic Intelligence tracker into public/data/junction.bin.gz,
// the file the hero replays.
//
//   node scripts/bake-junction.mjs [folder with chunk0.json … chunk39.json]
//
// Without a folder the chunks are read from the live dashboard (about 60 MB).
//
// Image to ground: HOMOGRAPHY maps box centres in the 1920 × 1080 frame to metres east and north
// of the junction. It was fitted to the end points of the 922 georeferenced tracks the dashboard
// publishes (1,841 of 1,844 points agree; median error 0.26 m).
//
// traffic.mjs then turns the detections into traffic that behaves. Needs Node 22.18 or later, which
// reads the shared TypeScript directly.
import { readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { settle } from "./traffic.mjs";

const SOURCE = "https://traffic-analysis-agent.vercel.app/api/chunk/";
const CHUNKS = 40;
const FPS = 29.97;
const FINE = 5; // frames per sample while working
const KEEP = 3; // one in this many is written, so two samples a second
const HALF_WINDOW = 3; // frames averaged either side of a working sample
const UNIT = 0.02; // metres per step of a stored position
const HOMOGRAPHY = [[-0.07207391, 0.13247404, 38.666953], [0.097836789, 0.075300515, -145.03554], [2.5624822e-06, 0.00078867416, 1.0]];

const folder = process.argv[2];
const load = async (i) =>
  folder ? JSON.parse(await readFile(`${folder}/chunk${i}.json`, "utf8")) : (await fetch(SOURCE + i)).json();

const ground = (x, y) => {
  const [a, b, c] = HOMOGRAPHY;
  const w = c[0] * x + c[1] * y + c[2];
  return [(a[0] * x + a[1] * y + a[2]) / w, (b[0] * x + b[1] * y + b[2]) / w];
};

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

// id -> { mode, points: [frame, x, y][], sizes }
const found = new Map();
for (let i = 0; i < CHUNKS; i++) {
  for (const [frame, rows] of Object.entries(await load(i))) {
    for (const [id, mode, x1, y1, x2, y2] of rows) {
      if (!found.has(id)) found.set(id, { mode, points: [], sizes: [] });
      const t = found.get(id);
      t.points.push([Number(frame), ...ground((x1 + x2) / 2, (y1 + y2) / 2)]);
      // The box on the ground, as the side of a square of the same area.
      const a = ground(x1, y1), b = ground(x2, y1), c = ground(x1, y2);
      t.sizes.push(Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]) * Math.hypot(a[0] - c[0], a[1] - c[1])));
    }
  }
}

const raw = [...found].sort((a, b) => a[0] - b[0]).map(([id, { mode, points, sizes }]) => {
  points.sort((a, b) => a[0] - b[0]);
  const first = Math.ceil(points[0][0] / FINE);
  const last = Math.max(first, Math.floor(points.at(-1)[0] / FINE));
  const x = [], y = [], w = [];
  for (let s = first, lo = 0; s <= last; s++) {
    const f = s * FINE;
    while (lo < points.length && points[lo][0] < f - HALF_WINDOW) lo++;
    let n = 0, sx = 0, sy = 0;
    for (let k = lo; k < points.length && points[k][0] <= f + HALF_WINDOW; k++) { n++; sx += points[k][1]; sy += points[k][2]; }
    if (n) {
      x.push(sx / n); y.push(sy / n); w.push(1);
      continue;
    }
    // A gap in detections: a straight line to the next one, trusted very little.
    const next = points.findIndex((p) => p[0] >= f);
    const a = points[Math.max(0, next - 1)], b = points[next];
    const u = b[0] === a[0] ? 0 : (f - a[0]) / (b[0] - a[0]);
    x.push(a[1] + (b[1] - a[1]) * u); y.push(a[2] + (b[2] - a[2]) * u); w.push(0.03);
  }
  return { id, mode, size: median(sizes), first, x, y, w };
});

const { tracks, count } = settle(raw, FINE / FPS, KEEP, (...line) => console.log(...line));

// Header: u16 tracks, u16 seconds per sample × 10⁴, u16 units per metre.
// Per track: u16 id, u8 mode, u8 shape (+64 if parked, +128 if only in the long exposure), u16 first
// sample, u16 samples, u16 first and u16 last sample in the replay, u8 heading at the first of those
// (256ths of a turn, anticlockwise from east), i16 x, i16 y, then for every later sample how much the
// step in x and the step in y changed, as zigzag varints.
const bytes = [];
const u16 = (v) => bytes.push(v & 255, (v >> 8) & 255);
const varint = (v) => {
  let z = v < 0 ? -2 * v - 1 : 2 * v;
  while (z > 127) { bytes.push((z & 127) | 128); z >>= 7; }
  bytes.push(z);
};
u16(tracks.length);
u16(Math.round(((FINE * KEEP) / FPS) * 10000));
u16(1 / UNIT);
let samples = 0;
for (const t of tracks) {
  const last = t.first + t.x.length - 1;
  let from = Math.ceil(t.first / KEEP);
  const to = Math.max(from, Math.floor(last / KEEP));
  if (from * KEEP > last) from = to; // too short to reach a written sample
  const at = (s) => Math.min(t.x.length - 1, Math.max(0, s * KEEP - t.first));
  const qx = [], qy = [];
  for (let s = from; s <= to; s++) { qx.push(Math.round(t.x[at(s)] / UNIT)); qy.push(Math.round(t.y[at(s)] / UNIT)); }
  const start = Math.ceil(t.replay[0] / KEEP), stop = Math.floor(t.replay[1] / KEEP);
  const h = Math.min(t.hx.length - 1, start * KEEP - t.replay[0]);
  const turn = Math.atan2(t.hy[h], t.hx[h]) / (2 * Math.PI);
  u16(t.id);
  bytes.push(t.mode, t.shape + (t.parked ? 64 : 0) + (t.shown ? 0 : 128));
  u16(from);
  u16(qx.length);
  u16(start - from);
  u16(Math.max(start, stop) - from);
  bytes.push(Math.round(turn * 256) & 255);
  u16(qx[0]);
  u16(qy[0]);
  for (let k = 1, vx = 0, vy = 0; k < qx.length; k++) {
    const dx = qx[k] - qx[k - 1], dy = qy[k] - qy[k - 1];
    varint(dx - vx);
    varint(dy - vy);
    vx = dx; vy = dy;
  }
  samples += qx.length;
}

const out = Buffer.from(bytes);
const packed = gzipSync(out, { level: 9 });
await writeFile(new URL("../public/data/junction.bin.gz", import.meta.url), packed);
console.log(`${tracks.length} tracks, ${tracks.filter((t) => t.shown).length} in the replay, ${samples} samples, ${out.length} bytes, ${packed.length} gzipped`, count);
