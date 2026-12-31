// Turns raw detections into traffic that behaves: one solid per road user, no jitter, nobody
// driven through. Used by bake-junction.mjs.
//
// The tracker reports boxes, and boxes are allowed to overlap. Solids aren't. So each track is
//   1. given the shape its box measures, whatever it was labelled,
//   2. smoothed, and held still while it is only wandering on the spot,
//   3. left out of the replay if it is a second box on the same road user, or while it is off the road,
//   4. eased sideways or held back, by as little as possible, until every solid clears the others and
//      the divider.
// What still can't be separated is left out of the replay too. The long exposure keeps every track.
import { MOTORCYCLE as BIKE, PEDESTRIAN as PED, SHAPES } from "../src/lib/junction/shapes.ts";

/** How far each shape gives way when two meet. The lighter one does most of it. */
const GIVE = [1, 0.8, 0.45, 0.4, 0.35, 0.25, 0.2, 0.2];

/** Clearance ahead and to the side. People get the most room, and motorcycles squeeze through as they do. */
const room = (a, b) => (a.shape === PED && b.shape === PED ? [0.15, 0.15] : a.shape === PED ? [1.1, 0.5] : a.shape === BIKE && b.shape === BIKE ? [0.5, 0.34] : [0.6, 0.26]);

/** How much a correction is spread over the seconds around it. */
const EASE = 80;

// The road as the page draws it. Keep in step with ROAD_FS in src/lib/junction/shaders.ts.
const O = [0, 3.5];
const ALONG = [0.9363, -0.3511];
const ACROSS = [0.3511, 0.9363];
const capsule = (x, y, a, b, r) => {
  const bx = b[0] - a[0], by = b[1] - a[1];
  const h = Math.min(1, Math.max(0, ((x - a[0]) * bx + (y - a[1]) * by) / (bx * bx + by * by)));
  return Math.hypot(x - a[0] - bx * h, y - a[1] - by * h) - r;
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** Metres outside the kerb; negative on the carriageway. The pavement is 5 m wide. */
const kerb = (x, y) => {
  let d = Math.abs((x - O[0]) * ACROSS[0] + (y - O[1]) * ACROSS[1]) - 15.6;
  d = smin(d, capsule(x, y, [38, -2], [27, 130], 7.2), 11);
  return smin(d, capsule(x, y, [39, -8], [11, -130], 6), 11);
};

/** How far north of the divider a point is, or null where there is none. */
const divider = (x, y) => {
  const s = (x - O[0]) * ALONG[0] + (y - O[1]) * ALONG[1], t = (x - O[0]) * ACROSS[0] + (y - O[1]) * ACROSS[1];
  if (s < -113 || (s > -80 && s < -48)) return t - 2.1;
  return s > 57 ? t - Math.max(-0.4, 1.4 - 0.05 * (s - 60)) : null;
};
const DIVIDER = 0.45; // half its width

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/** The label is a guess from a few pixels. The size of the box on the ground is a measurement. */
function shapeOf(mode, size, speed) {
  if (mode === 0) return speed > 2.7 ? BIKE : PED;
  if (mode === 1) return BIKE;
  if (mode === 2) return size < 3 ? 2 : 3;
  if (mode === 6 && size > 6) return 7;
  if (size > 7) return 6;
  if (size > 5) return 5;
  if (size > 3.4) return mode === 6 ? 3 : 4;
  return 2;
}

/** Solves a symmetric system with diagonal a and bands b and c beside it, into every right-hand side given. */
function solve(a, b, c, ...sides) {
  const n = a.length;
  for (let k = 0; k < n; k++) {
    if (k + 1 < n) {
      const l = b[k] / a[k];
      a[k + 1] -= l * b[k];
      if (k + 2 < n) b[k + 1] -= l * c[k];
      for (const r of sides) r[k + 1] -= l * r[k];
    }
    if (k + 2 < n) {
      const l = c[k] / a[k];
      a[k + 2] -= l * c[k];
      for (const r of sides) r[k + 2] -= l * r[k];
    }
  }
  for (const r of sides) {
    for (let k = n - 1; k >= 0; k--) {
      r[k] = (r[k] - (k + 1 < n ? b[k] * r[k + 1] : 0) - (k + 2 < n ? c[k] * r[k + 2] : 0)) / a[k];
    }
  }
}

/** Least squares through the samples with a penalty on acceleration. Outliers lose their weight. */
function smooth(z, weight, stiff) {
  const n = z.length;
  if (n < 5) return Float64Array.from(z);
  let out = Float64Array.from(z);
  for (let pass = 0; pass < 3; pass++) {
    // Bands of W + stiff · DᵀD.
    const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), r = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      const miss = Math.abs(z[k] - out[k]);
      const w = weight[k] * (pass ? Math.min(1, 0.45 / (miss + 1e-9)) : 1);
      a[k] = w;
      r[k] = w * z[k];
    }
    for (let k = 1; k < n - 1; k++) {
      a[k - 1] += stiff; a[k] += 4 * stiff; a[k + 1] += stiff;
      b[k - 1] -= 2 * stiff; b[k] -= 2 * stiff;
      c[k - 1] += stiff;
    }
    solve(a, b, c, r);
    out = r;
  }
  return out;
}

/** A box around something stationary wanders. Holds the track still wherever it stays within a pace for two seconds. */
function rest(t, dt, stiff) {
  const n = t.x.length;
  const pace = t.shape === PED ? 0.45 : 0.75;
  let held = false;
  for (let k = 0; k < n; ) {
    let x = t.x[k], y = t.y[k], j = k + 1;
    while (j < n && Math.hypot(t.x[j] - x, t.y[j] - y) < pace) {
      x += (t.x[j] - x) / (j - k + 1);
      y += (t.y[j] - y) / (j - k + 1);
      j++;
    }
    if ((j - k) * dt < 2) { k++; continue; }
    t.x.fill(x, k, j);
    t.y.fill(y, k, j);
    held = true;
    k = j;
  }
  if (!held) return;
  const ones = new Float64Array(n).fill(1);
  t.x = smooth(t.x, ones, stiff);
  t.y = smooth(t.y, ones, stiff);
}

/** Heading as a towed axle would hold it: it turns only as far as the vehicle rolls, so it can't spin or flip. */
function steer(t) {
  const { x, y, hx, hy } = t;
  const n = x.length;
  const reach = SHAPES[t.shape].axle;
  let ux = t.start[0], uy = t.start[1];
  let rx = x[0] - ux * reach, ry = y[0] - uy * reach;
  for (let k = 0; k < n; k++) {
    const dx = x[k] - rx, dy = y[k] - ry;
    const l = Math.hypot(dx, dy);
    if (l > 1e-6) { ux = dx / l; uy = dy / l; }
    rx = x[k] - ux * reach;
    ry = y[k] - uy * reach;
    hx[k] = ux;
    hy[k] = uy;
  }
}

/** Which way a track is first going: the direction of its first few metres, or the road's if it never moves. */
function opening(t) {
  const n = t.x.length;
  for (const far of [4, 2, 1]) {
    for (let k = 1; k < n; k++) {
      const dx = t.x[k] - t.x[0], dy = t.y[k] - t.y[0], l = Math.hypot(dx, dy);
      if (l > far) return [dx / l, dy / l];
    }
  }
  return t.shape === PED ? ACROSS : (t.y[0] - O[1]) * ACROSS[1] + t.x[0] * ACROSS[0] > 0 ? ALONG : [-ALONG[0], -ALONG[1]];
}

const extent = (t) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let k = 0; k < t.x.length; k++) {
    x0 = Math.min(x0, t.x[k]); x1 = Math.max(x1, t.x[k]);
    y0 = Math.min(y0, t.y[k]); y1 = Math.max(y1, t.y[k]);
  }
  return Math.hypot(x1 - x0, y1 - y0);
};

/** Puts a track on the curve the page will draw: through every `keep`-th sample of the shared clock. */
function knots(t, keep) {
  const from = (keep - (t.first % keep)) % keep;
  const last = from + Math.floor((t.x.length - 1 - from) / keep) * keep;
  for (const p of [t.x, t.y]) {
    for (let i = from; i < last; i += keep) {
      const b = p[i], c = p[i + keep];
      const a = i > from ? p[i - keep] : 2 * b - c, d = i + 2 * keep <= last ? p[i + 2 * keep] : 2 * c - b;
      for (let k = 1; k < keep; k++) {
        const f = k / keep;
        p[i + k] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
      }
    }
  }
  steer(t);
}

/** The hardest a track speeds up, brakes or swerves, in m/s², over half a second. */
function strain(t, dt) {
  const g = Math.round(0.33 / dt);
  let most = 0;
  for (let k = g; k + g < t.x.length; k++) {
    most = Math.max(most, Math.hypot(t.x[k + g] - 2 * t.x[k] + t.x[k - g], t.y[k + g] - 2 * t.y[k] + t.y[k - g]) / (g * dt) ** 2);
  }
  return most;
}

/**
 * raw: [{ id, mode, size, first, x, y, w }] sampled every `dt` seconds on a shared clock, of which every `keep`-th is written out.
 * Returns them in the same order with x and y moved, plus shape, shown, parked, replay (its first and
 * last sample on the shared clock) and hx, hy (the headings from the first of those on).
 */
export function settle(raw, dt, keep, log = () => {}) {
  const tracks = raw.map((t) => {
    const lag = Math.round(1 / dt);
    const v = [];
    for (let k = lag; k < t.x.length; k += 3) v.push(Math.hypot(t.x[k] - t.x[k - lag], t.y[k] - t.y[k - lag]) / (lag * dt));
    const moving = v.filter((q) => q > 0.6);
    const shape = shapeOf(t.mode, t.size, moving.length > 2 ? median(moving) : 0);
    // About a second of give: enough to take the shiver out without cutting corners.
    const stiff = (shape === PED ? 1.3 : 1) * Math.pow(1.05 / dt, 4);
    const x = smooth(t.x, t.w, stiff), y = smooth(t.y, t.w, stiff);
    return { id: t.id, mode: t.mode, shape, first: t.first, x, y, shown: true, parked: false };
  });
  const end = (t) => t.first + t.x.length - 1;
  const count = {};
  const note = (why) => (count[why] = (count[why] ?? 0) + 1);

  // A second box on the same road user: a rider boxed as a person, a bike boxed twice.
  const live = () => tracks.filter((t) => t.shown);
  for (const a of live()) {
    for (const b of tracks) {
      if (b === a || !a.shown || !b.shown) continue;
      const from = Math.max(a.first, b.first), to = Math.min(end(a), end(b));
      const shared = to - from + 1;
      if (shared < 2 / dt || shared < 0.6 * a.x.length || (a.x.length > b.x.length && a.shape >= b.shape)) continue;
      const gaps = [];
      for (let k = from; k <= to; k += 2) gaps.push(Math.hypot(a.x[k - a.first] - b.x[k - b.first], a.y[k - a.first] - b.y[k - b.first]));
      const limit = b.shape > BIKE ? (a.shape > BIKE ? 1.6 : 1.3) : a.shape === PED && b.shape === BIKE ? 1.4 : a.shape === PED ? 0.45 : 0.9;
      gaps.sort((p, q) => p - q);
      if (gaps[gaps.length >> 1] < limit && gaps[Math.floor(gaps.length * 0.8)] < limit * 1.6) {
        a.shown = false;
        note("second box on one road user");
      }
    }
  }

  // The replay has people on the road and the pavement, and vehicles on the road. The rest of a track
  // (a forecourt, a parking bay) is kept for the long exposure.
  for (const t of tracks) {
    const n = t.x.length;
    t.whole = { first: t.first, x: t.x, y: t.y };
    t.from = 0;
    if (!t.shown) continue;
    const limit = t.shape === PED ? 4.4 : 0.5;
    let best = [0, -1], run = null;
    for (let k = 0; k < n; k++) {
      if (kerb(t.x[k], t.y[k]) > limit) continue;
      if (run && k - run[1] <= 2 / dt) run[1] = k;
      else run = [k, k];
      if (run[1] - run[0] > best[1] - best[0]) best = [...run];
    }
    if ((best[1] - best[0]) * dt < 3) {
      t.shown = false;
      note("on the road for under 3 s");
      continue;
    }
    t.from = best[0];
    t.first += best[0];
    t.x = t.x.slice(best[0], best[1] + 1);
    t.y = t.y.slice(best[0], best[1] + 1);
    if (t.shape !== PED && extent(t) < 3) {
      t.parked = true;
      t.x.fill(median(t.x));
      t.y.fill(median(t.y));
    }
  }

  for (const t of tracks) {
    if (t.shown && !t.parked) rest(t, dt, Math.pow(0.75 / dt, 4));
    const n = t.x.length;
    t.hx = new Float64Array(n);
    t.hy = new Float64Array(n);
    t.start = opening(t);
    steer(t);
    t.bx = Float64Array.from(t.x);
    t.by = Float64Array.from(t.y);
    // Parked things stand still for as long as they are there, so they move as one or not at all.
    t.tie = new Float64Array(n);
    for (let k = 0; k + 1 < n; k++) {
      const s = Math.hypot(t.bx[k + 1] - t.bx[k], t.by[k + 1] - t.by[k]);
      t.tie[k] = t.parked ? 1e4 : Math.min(400, Math.pow(0.55 / (0.012 + s), 2));
    }
  }

  const cast = live();
  log(`${cast.length} tracks in the replay before separating`, count);
  const memory = new Map();
  for (let round = 0; round < 70; round++) separate(cast, dt, memory, 0.7);
  // Ease whoever only got clear by being thrown about, separate again, and leave out the few that are
  // boxed in on every side.
  for (let round = 0; round < 60; round++) {
    const still = live();
    for (const t of still) knots(t, keep);
    const touching = contacts(still, false).filter((c) => c.depth > 0.02);
    const thrown = still.filter((t) => strain(t, dt) > 6);
    if (round % 5 === 0 || !(touching.length + thrown.length)) log(`${still.length} in the replay, ${touching.length} overlaps left, ${thrown.length} thrown about`);
    if (!touching.length && !thrown.length) break;
    for (const t of thrown) {
      const ones = new Float64Array(t.x.length).fill(1);
      t.x = smooth(t.x, ones, Math.pow(0.55 / dt, 4));
      t.y = smooth(t.y, ones, Math.pow(0.55 / dt, 4));
      steer(t);
    }
    if (round > 11 && round % 3 === 0) {
      const score = new Map();
      for (const { a, b, depth } of touching) {
        for (const t of [a, b]) score.set(t, (score.get(t) ?? 0) + depth);
      }
      for (const t of thrown) score.set(t, (score.get(t) ?? 0) + strain(t, dt) / 6);
      const cost = (t) => score.get(t) / Math.sqrt(t.x.length) / (t.shape > BIKE ? 3 : 1);
      const worst = [...score.keys()].sort((p, q) => cost(q) - cost(p));
      const gone = new Set();
      for (const t of worst.slice(0, 4)) {
        // Only one of a pair has to go.
        if (touching.some((c) => (c.a === t && gone.has(c.b)) || (c.b === t && gone.has(c.a)))) continue;
        gone.add(t);
        t.shown = false;
        note("could not get clear");
      }
    }
    const rest = live();
    for (let k = 0; k < 3; k++) separate(rest, dt, memory, 0.8);
  }
  const moved = live().flatMap((t) => Array.from(t.x, (x, k) => Math.hypot(x - t.bx[k], t.y[k] - t.by[k]))).sort((a, b) => a - b);
  const share = (p) => moved[Math.floor(p * (moved.length - 1))].toFixed(2);
  log(`${live().length} in the replay, moved ${share(0.5)} m from the recording at the median and ${share(0.95)} m at the 95th percentile`, count);

  // Put the two ends of each track back, bent to meet the part that moved.
  for (const t of tracks) {
    const { first, x, y } = t.whole;
    const n = t.x.length, m = x.length;
    if (t.shown) {
      for (const [p, q] of [[x, t.x], [y, t.y]]) {
        const before = q[0] - p[t.from], after = q[n - 1] - p[t.from + n - 1];
        for (let k = 0; k < t.from; k++) p[k] += before * Math.exp(((k - t.from) * dt) / 1.2);
        for (let k = t.from + n; k < m; k++) p[k] += after * Math.exp(((t.from + n - 1 - k) * dt) / 1.2);
        p.set(q, t.from);
      }
    }
    t.replay = [t.first, t.first + n - 1];
    t.first = first;
    t.x = x;
    t.y = y;
  }
  return { tracks, count };
}

/** Every pair of solids that touch at each sample or, with `roomy`, that stand closer than their clearance. */
function contacts(cast, roomy) {
  const out = [];
  let end = 0;
  for (const t of cast) end = Math.max(end, t.first + t.x.length);
  const CELL = 6.5; // no two of the smaller shapes reach further than this
  const order = [...cast].sort((a, b) => a.first - b.first);
  let next = 0;
  let here = [];
  const meet = (t, u, s) => {
    const c = touch(t, s - t.first, u, s - u.first, roomy);
    if (c) { c.s = s; out.push(c); }
  };
  for (let s = 0; s < end; s++) {
    while (next < order.length && order[next].first <= s) here.push(order[next++]);
    here = here.filter((t) => s < t.first + t.x.length);
    const cells = new Map();
    const big = [];
    for (const t of here) {
      for (const u of big) meet(t, u, s);
      if (t.shape > 4) {
        for (const list of cells.values()) for (const u of list) meet(t, u, s);
        big.push(t);
        continue;
      }
      const cx = Math.floor(t.x[s - t.first] / CELL), cy = Math.floor(t.y[s - t.first] / CELL);
      for (let i = cx - 1; i <= cx + 1; i++) {
        for (let j = cy - 1; j <= cy + 1; j++) {
          const list = cells.get(i * 4096 + j);
          if (list) for (const u of list) meet(t, u, s);
        }
      }
      const key = cx * 4096 + cy;
      if (cells.has(key)) cells.get(key).push(t);
      else cells.set(key, [t]);
    }
  }
  return out;
}

/** Separating axes for two boxes. The answer is in the frame of the larger one, b. */
function touch(p, i, q, j, roomy) {
  const [a, ka, b, kb] = p.shape > q.shape || (p.shape === q.shape && p.id > q.id) ? [q, j, p, i] : [p, i, q, j];
  const A = SHAPES[a.shape], B = SHAPES[b.shape];
  const [ahead, beside] = roomy ? room(a, b) : [0, 0];
  const dx = a.x[ka] - b.x[kb], dy = a.y[ka] - b.y[kb];
  const reach = A.long + B.long + ahead + 0.6;
  if (dx * dx + dy * dy > reach * reach) return null;
  const ux = b.hx[kb], uy = b.hy[kb];
  const cos = a.hx[ka] * ux + a.hy[ka] * uy, sin = a.hy[ka] * ux - a.hx[ka] * uy;
  const c = Math.abs(cos), s = Math.abs(sin);
  const u = dx * ux + dy * uy, v = dy * ux - dx * uy;
  const U = B.long + A.long * c + A.wide * s + ahead, V = B.wide + A.long * s + A.wide * c + beside;
  const du = U - Math.abs(u), dv = V - Math.abs(v);
  if (du <= 0 || dv <= 0) return null;
  // And the smaller one's own axes.
  const m = dx * a.hx[ka] + dy * a.hy[ka], w = dy * a.hx[ka] - dx * a.hy[ka];
  const dm = A.long + B.long * c + B.wide * s + ahead - Math.abs(m);
  const dw = A.wide + B.long * s + B.wide * c + beside - Math.abs(w);
  if (dm <= 0 || dw <= 0) return null;
  return { a, b, ka, kb, u, v, U, V, depth: Math.min(du, dv, dm, dw), s: 0 };
}

/**
 * One round of easing apart. A meeting lasts many samples and gets one answer for all of them (pass
 * in front, behind, or to one side), whichever moves the pair least. The shift is then spread along
 * each track in proportion to how far it is rolling, so a stopped vehicle never slides.
 */
function separate(cast, dt, memory, firm) {
  const meetings = new Map();
  for (const c of contacts(cast, true)) {
    const key = c.a.id * 65536 + c.b.id;
    const list = meetings.get(key) ?? [];
    const last = list.at(-1);
    if (last && c.s - last.at(-1).s < 1.2 / dt) last.push(c);
    else list.push([c]);
    meetings.set(key, list);
  }
  for (const t of cast) {
    t.px = new Float64Array(t.x.length);
    t.py = new Float64Array(t.x.length);
    t.hits = new Float64Array(t.x.length);
  }
  for (const [key, list] of meetings) {
    const before = memory.get(key) ?? [];
    const answers = [];
    for (const m of list) {
      const { a, b } = m[0];
      const need = [0, 0, 0, 0];
      for (const c of m) {
        need[0] = Math.max(need[0], c.U - c.u);
        need[1] = Math.max(need[1], c.U + c.u);
        need[2] = Math.max(need[2], c.V - c.v);
        need[3] = Math.max(need[3], c.V + c.v);
      }
      // Stay with the last round's answer unless another is clearly better, or the pair dithers.
      const from = m[0].s, to = m.at(-1).s;
      const last = before.find((q) => q.from <= to && q.to >= from);
      if (last) need[last.way] -= 0.6;
      const way = need.indexOf(Math.min(...need));
      answers.push({ from, to, way });
      const share = GIVE[a.shape] / (GIVE[a.shape] + GIVE[b.shape]);
      for (const c of m) {
        const push = Math.max(0, [c.U - c.u, c.U + c.u, c.V - c.v, c.V + c.v][way]) * firm;
        const ux = b.hx[c.kb], uy = b.hy[c.kb];
        const nx = [ux, -ux, -uy, uy][way], ny = [uy, -uy, ux, -ux][way];
        a.px[c.ka] += nx * push * share; a.py[c.ka] += ny * push * share; a.hits[c.ka]++;
        b.px[c.kb] -= nx * push * (1 - share); b.py[c.kb] -= ny * push * (1 - share); b.hits[c.kb]++;
      }
    }
    memory.set(key, answers);
  }
  // Vehicles keep to the side of the divider they came from. One that really crosses is left to.
  for (const t of cast) {
    if (t.shape === PED || t.parked) continue;
    const { long, wide } = SHAPES[t.shape];
    let side = 0;
    let run = [];
    for (let k = 0; k <= t.x.length; k++) {
      const off = k < t.x.length ? divider(t.x[k], t.y[k]) : null;
      const e = k < t.x.length ? Math.abs(t.hx[k] * ALONG[0] + t.hy[k] * ALONG[1]) : 1;
      const need = DIVIDER + 0.2 + wide * e + long * Math.sqrt(Math.max(0, 1 - e * e));
      if (off !== null && Math.abs(off) < need) {
        run.push([k, off, need]);
        continue;
      }
      if (run.length) {
        const from = side || Math.sign(run[0][1]), to = off === null ? Math.sign(run.at(-1)[1]) : Math.sign(off);
        if (from === to) {
          for (const [j, at, room] of run) {
            const push = (from * room - at) * firm;
            t.px[j] += ACROSS[0] * push; t.py[j] += ACROSS[1] * push; t.hits[j]++;
          }
        }
        run = [];
      }
      side = off === null ? 0 : Math.sign(off);
    }
  }
  for (const t of cast) {
    if (!t.hits.some(Boolean)) continue;
    const n = t.x.length;
    const main = new Float64Array(n), gx = new Float64Array(n), gy = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      const h = t.hits[k];
      // Free samples drift back towards the recording; the rest take their share of the push.
      const w = h ? 1 : 0.02;
      const home = h ? 0 : 0.02;
      main[k] = w;
      gx[k] = w * (h ? t.px[k] / Math.sqrt(h) : home * (t.bx[k] - t.x[k]));
      gy[k] = w * (h ? t.py[k] / Math.sqrt(h) : home * (t.by[k] - t.y[k]));
    }
    const near = new Float64Array(n), far = new Float64Array(n);
    for (let k = 0; k + 1 < n; k++) {
      main[k] += t.tie[k];
      main[k + 1] += t.tie[k];
      near[k] -= t.tie[k];
    }
    // A driver eases round things: no sudden change of speed or line.
    for (let k = 1; k < n - 1; k++) {
      main[k - 1] += EASE; main[k] += 4 * EASE; main[k + 1] += EASE;
      near[k - 1] -= 2 * EASE; near[k] -= 2 * EASE;
      far[k - 1] += EASE;
    }
    solve(main, near, far, gx, gy);
    for (let k = 0; k < n; k++) {
      t.x[k] += gx[k];
      t.y[k] += gy[k];
    }
    steer(t);
  }
}
