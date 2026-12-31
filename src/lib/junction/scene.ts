import { lettering, type Word } from "@/lib/lettering";
import { MOTORCYCLE, PEDESTRIAN, SHAPES } from "./shapes";
import { place, type Capture, type Place, type Track } from "./tracks";
import { ROAD_VS, ROAD_FS, SOLID_FS, SOLID_VS, LIGHT_FS, LIGHT_VS, TRAIL_FS, TRAIL_VS, LAMP_FS, LAMP_VS, DEVELOP_FS, DEVELOP_VS } from "./shaders";
import { boxesFor, FLOATS } from "./vehicles";

/**
 * Replays the tracked junction in three layers:
 *
 * 1. A road, drawn from a few measurements of where the tracks run, with a name painted on it.
 * 2. Every road user in the replay as a small solid of its measured size, at its place and time. Headlights are
 *    first drawn from above into a light map, which the road and the paint then read, so a passing
 *    car really does light up the letters.
 * 3. The long exposure: every trail segment is uploaded once with the time it was driven, and the
 *    shader decides what the shutter has seen.
 */

export type Reading = { id: number; mode: string; kmh: number; x: number; y: number };

/** `seen` counts the road users the open shutter has let in so far. */
export type Frame = { time: number; duration: number; onScreen: number; target: Reading | null; following: boolean; seen: number };

type Vec2 = [number, number];
type Vec3 = [number, number, number];
/** `rise` shifts the picture up the frame, like the shift on a view camera, to clear the caption. */
type Pose = { x: number; y: number; distance: number; tilt: number; turn: number; rise: number };

const rad = Math.PI / 180;
const FOV = 38 * rad;
const TAN = Math.tan(FOV / 2);
const TAIL = 5;
/** Metres of ground the light map covers, centred on the junction. */
const LIT = 240;
const LIT_PX = 1024;

/** The main road, fitted to the tracks: a point on its centre line, along it, and across it. */
const O: Vec2 = [0, 3.5];
const ALONG: Vec2 = [0.9363, -0.3511];
const ACROSS: Vec2 = [0.3511, 0.9363];
const bearing = (v: Vec2) => Math.atan2(v[0], v[1]) / rad;

const WARM: Vec3 = [1, 0.8, 0.5];
const RED: Vec3 = [1, 0.16, 0.08];
const WALK: Vec3 = [0.35, 0.75, 0.6];

type Row = { word: Word; u: number; v: number; w: number; h: number };
/**
 * Wide screens look across the road and read the name along it, a word to each carriageway.
 * Tall ones look up the road, so the name runs in three rows and the traffic runs through it.
 */
type Layout = { right: Vec2; up: Vec2; rows: Row[]; rect: [number, number, number, number]; pose: (aspect: number, short: number) => Pose };

const at2 = (right: Vec2, up: Vec2, u: number, v: number): Vec2 => [O[0] + right[0] * u + up[0] * v, O[1] + right[1] * u + up[1] * v];

const WIDE: Layout = (() => {
  const right = ALONG;
  const up = ACROSS;
  const u = -43;
  const long = 56;
  const scale = long / lettering.SIDDHANT.w;
  const rows: Row[] = [
    { word: "SIDDHANT", u, v: 1.5, w: long, h: 12.6 },
    { word: "SWAN", u: u + 4.5, v: -14.1, w: lettering.SWAN.w * scale, h: 12.6 },
  ];
  return {
    right,
    up,
    rows,
    rect: [-46, -15.5, 24, 15.5],
    pose: (aspect, short) => {
      const c = at2(right, up, -11.6, 0);
      return { x: c[0], y: c[1], distance: Math.max(49, 36 / (TAN * aspect)) * (1 + short * 0.2), tilt: 47, turn: bearing(up), rise: 0.2 + short * 0.1 };
    },
  };
})();

const TALL: Layout = (() => {
  const right: Vec2 = [-ACROSS[0], -ACROSS[1]];
  const up = ALONG;
  const rows: Row[] = (["SIDD", "HANT", "SWAN"] as const).map((word, i) => ({ word, u: -13.4, v: 5 - i * 17.4, w: 26.8, h: 16 }));
  return {
    right,
    up,
    rows,
    rect: [-15.5, -31.5, 15.5, 22.5],
    pose: (aspect, short) => {
      const c = at2(right, up, 0, -4);
      return { x: c[0], y: c[1], distance: Math.max(96, 17.4 / (TAN * aspect)) * (1 + short * 0.24), tilt: 55, turn: bearing(up), rise: 0.4 + short * 0.07 };
    },
  };
})();

/** Straight up, where the drone was. */
const DRONE: Pose = { x: 4, y: 0, distance: 232, tilt: 72, turn: -4, rise: 0.34 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** The short way round from one bearing to another. */
const swing = (a: number, b: number, t: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;

const INSTANCES = 1400;
const LIGHTS = 700;

export class JunctionScene {
  private gl: WebGL2RenderingContext;
  private programs: Record<"road" | "light" | "solid" | "trail" | "lamp" | "develop", WebGLProgram>;
  private vaos: Record<"road" | "light" | "solid" | "trail" | "lamp" | "develop", WebGLVertexArrayObject>;
  private uniforms = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private noise: WebGLTexture;
  private name: WebGLTexture;
  private lightMap: WebGLTexture;
  private lightBuffer: WebGLFramebuffer;
  private film: WebGLTexture;
  private filmBuffer: WebGLFramebuffer;
  private solid: WebGLTexture;
  private solidBuffer: WebGLFramebuffer;
  private solidDepth: WebGLRenderbuffer;
  private smoothBuffer: WebGLFramebuffer;
  private smoothColour: WebGLRenderbuffer;
  private smoothDepth: WebGLRenderbuffer;
  private samples: number;
  private float: boolean;
  private solidData = new Float32Array(FLOATS * INSTANCES);
  private lightData = new Float32Array(8 * LIGHTS);
  private lampData = new Float32Array(5 * 1024);
  private buffers: { solid: WebGLBuffer; light: WebGLBuffer; lamp: WebGLBuffer };
  private layout: Layout | null = null;
  private segments = 0;
  private arrivals: number[] = [];
  private raf = 0;
  private last = 0;
  private time = 102;
  private progress = 0;
  private shown = 0;
  private pointer: { x: number; y: number } | null = null;
  private sway = { x: 0, y: 0 };
  private followed: Track | null = null;
  private followMix = 0;
  private chase = { x: 0, y: 0, turn: 0 };
  private vp = new Float32Array(16);
  private size = { w: 1, h: 1, dpr: 1 };
  private quality = 1;
  private pace: number[] = [];
  private running = false;
  /** Freezes the traffic. Scrolling, hovering and following still work. */
  paused = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private capture: Capture,
    private still: boolean,
    private onFrame: (frame: Frame) => void,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is unavailable");
    this.gl = gl;
    this.float = !!gl.getExtension("EXT_color_buffer_float");
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    this.programs = {
      road: this.program(ROAD_VS, ROAD_FS),
      light: this.program(LIGHT_VS, LIGHT_FS),
      solid: this.program(SOLID_VS, SOLID_FS),
      trail: this.program(TRAIL_VS, TRAIL_FS),
      lamp: this.program(LAMP_VS, LAMP_FS),
      develop: this.program(DEVELOP_VS, DEVELOP_FS),
    };

    const upload = (data: Float32Array | number, usage: number) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      else gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return b;
    };
    const quad = upload(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const cube = upload(cubeMesh(), gl.STATIC_DRAW);
    const trails = upload(this.buildTrails(), gl.STATIC_DRAW);
    this.buffers = {
      solid: upload(this.solidData.byteLength, gl.DYNAMIC_DRAW),
      light: upload(this.lightData.byteLength, gl.DYNAMIC_DRAW),
      lamp: upload(this.lampData.byteLength, gl.DYNAMIC_DRAW),
    };
    const { programs: p, buffers: b } = this;
    this.vaos = {
      road: this.vao(p.road, [["corner", quad, 2, 8, 0, 0]]),
      develop: this.vao(p.develop, [["corner", quad, 2, 8, 0, 0]]),
      light: this.vao(p.light, [
        ["corner", quad, 2, 8, 0, 0],
        ["at", b.light, 4, 32, 0, 1],
        ["shape", b.light, 4, 32, 16, 1],
      ]),
      solid: this.vao(p.solid, [
        ["corner", cube, 3, 24, 0, 0],
        ["normal", cube, 3, 24, 12, 0],
        ["at", b.solid, 4, FLOATS * 4, 0, 1],
        ["offset", b.solid, 3, FLOATS * 4, 16, 1],
        ["half_", b.solid, 3, FLOATS * 4, 28, 1],
        ["tint", b.solid, 4, FLOATS * 4, 40, 1],
      ]),
      trail: this.vao(p.trail, [
        ["corner", quad, 2, 8, 0, 0],
        ["seg", trails, 4, 24, 0, 1],
        ["meta", trails, 2, 24, 16, 1],
      ]),
      lamp: this.vao(p.lamp, [
        ["corner", quad, 2, 8, 0, 0],
        ["at", b.lamp, 3, 20, 0, 1],
        ["meta", b.lamp, 2, 20, 12, 1],
      ]),
    };

    this.noise = this.texture(gl.REPEAT, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 512, 512, 0, gl.RED, gl.UNSIGNED_BYTE, noisePixels(512));
    gl.generateMipmap(gl.TEXTURE_2D);
    this.name = this.texture(gl.CLAMP_TO_EDGE, true);

    this.lightMap = this.texture(gl.CLAMP_TO_EDGE, false);
    this.storage(LIT_PX, LIT_PX, this.float);
    this.lightBuffer = this.target(this.lightMap);
    this.film = this.texture(gl.CLAMP_TO_EDGE, false);
    this.filmBuffer = gl.createFramebuffer()!;
    this.solid = this.texture(gl.CLAMP_TO_EDGE, false);
    this.solidBuffer = gl.createFramebuffer()!;
    this.solidDepth = gl.createRenderbuffer()!;
    this.smoothBuffer = gl.createFramebuffer()!;
    this.smoothColour = gl.createRenderbuffer()!;
    this.smoothDepth = gl.createRenderbuffer()!;

    this.arrivals = capture.tracks.map((t) => t.first * capture.step).sort((a, b) => a - b);
    if (still) this.time = 200;
    this.resize();
  }

  // --- WebGL plumbing -------------------------------------------------------------------------

  private vao(p: WebGLProgram, attributes: [string, WebGLBuffer, number, number, number, number][]) {
    const gl = this.gl;
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    for (const [name, buffer, size, stride, offset, divisor] of attributes) {
      const loc = gl.getAttribLocation(p, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(loc, divisor);
    }
    gl.bindVertexArray(null);
    return v;
  }

  private program(vs: string, fs: string) {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "Shader failed");
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "Program failed");
    this.uniforms.set(p, new Map());
    return p;
  }

  private u(p: WebGLProgram, name: string) {
    const known = this.uniforms.get(p)!;
    if (!known.has(name)) known.set(name, this.gl.getUniformLocation(p, name));
    return known.get(name)!;
  }

  private texture(wrap: number, mips: boolean) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    const sharp = mips && gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }

  /** Gives the bound texture its storage. */
  private storage(w: number, h: number, float: boolean) {
    const gl = this.gl;
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }

  private target(t: WebGLTexture, buffer = this.gl.createFramebuffer()!) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return buffer;
  }

  // --- Data -----------------------------------------------------------------------------------

  /** Motorcycles and people leave one line. Anything on four wheels leaves two, a lamp's width apart. */
  private buildTrails() {
    const { tracks, step } = this.capture;
    const rows: number[] = [];
    for (const t of tracks) {
      const n = t.xy.length / 2;
      const lanes = t.shape > MOTORCYCLE ? [-0.75, 0.75] : [0];
      const kind = t.shape === PEDESTRIAN ? 0 : 1;
      for (const lane of lanes) {
        let from = 0;
        for (let k = 1; k < n; k++) {
          const dx = t.xy[k * 2] - t.xy[from * 2];
          const dy = t.xy[k * 2 + 1] - t.xy[from * 2 + 1];
          // Skip the shuffle of a stopped vehicle, or every queue burns a hole in the exposure.
          if (Math.hypot(dx, dy) < 0.6) {
            if (k - from > 4) from = k;
            continue;
          }
          const a = this.lateral(t, from, lane);
          const b = this.lateral(t, k, lane);
          const driven = t.replay && from >= t.replay[0] && k <= t.replay[1];
          rows.push(a[0], a[1], b[0], b[1], (t.first + k - 1) * step, kind + (driven ? 0 : 2));
          from = k;
        }
      }
    }
    this.segments = rows.length / 6;
    return new Float32Array(rows);
  }

  private lateral(t: Track, k: number, lane: number): Vec2 {
    return [t.xy[k * 2] - t.heading[k * 2 + 1] * lane, t.xy[k * 2 + 1] + t.heading[k * 2] * lane];
  }

  /** Paints the name for the current layout, one texture for the whole block. */
  private paintName(layout: Layout) {
    const gl = this.gl;
    const [u0, v0, u1, v1] = layout.rect;
    const scale = Math.min(2048 / (u1 - u0), 2048 / (v1 - v0));
    const c = document.createElement("canvas");
    c.width = Math.round((u1 - u0) * scale);
    c.height = Math.round((v1 - v0) * scale);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fff";
    for (const r of layout.rows) {
      const { w, h, d } = lettering[r.word];
      ctx.setTransform((r.w * scale) / w, 0, 0, (r.h * scale) / h, (r.u - u0) * scale, (v1 - r.v - r.h) * scale);
      ctx.fill(new Path2D(d));
    }
    gl.bindTexture(gl.TEXTURE_2D, this.name);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  // --- Controls -------------------------------------------------------------------------------

  /** 0 at street level, 1 overhead with the shutter open for the whole capture. */
  setProgress(p: number) {
    this.progress = p;
    this.poke();
  }

  setPointer(p: { x: number; y: number } | null) {
    this.pointer = p;
  }

  /** Ride along with whatever is under the pointer, or let go. */
  toggleFollow() {
    if (this.followed) {
      this.followed = null;
      return;
    }
    const hit = this.pick();
    if (hit) this.followed = hit.track;
  }

  /** Ride along with the car, truck or bus nearest the middle of the picture. */
  followAny() {
    let best = Infinity;
    for (const t of this.capture.tracks) {
      const p = t.shape > MOTORCYCLE && this.at(t);
      if (!p || p.kmh < 12) continue;
      const left = (t.first + (t.replay?.[1] ?? 0)) * this.capture.step - this.time;
      const d = Math.hypot(p.x + 10, p.y - 7) + (left < 6 ? 200 : 0);
      if (d < best) {
        best = d;
        this.followed = t;
      }
    }
  }

  release() {
    this.followed = null;
  }

  resize() {
    const gl = this.gl;
    const box = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, box.width < 700 ? 2 : 1.75) * this.quality;
    this.size = { w: Math.max(1, box.width), h: Math.max(1, box.height), dpr };
    const w = (this.canvas.width = Math.round(this.size.w * dpr));
    const h = (this.canvas.height = Math.round(this.size.h * dpr));

    gl.bindTexture(gl.TEXTURE_2D, this.film);
    this.storage(w, h, this.float);
    this.target(this.film, this.filmBuffer);
    gl.bindTexture(gl.TEXTURE_2D, this.solid);
    this.storage(w, h, false);
    this.target(this.solid, this.solidBuffer);

    gl.bindRenderbuffer(gl.RENDERBUFFER, this.smoothColour);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA8, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.smoothDepth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smoothBuffer);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.smoothColour);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.smoothDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const layout = this.size.w / this.size.h < 0.95 ? TALL : WIDE;
    if (layout !== this.layout) {
      this.layout = layout;
      this.paintName(layout);
    }
    this.poke();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.stop();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  /** A still scene redraws only when something changes. */
  private poke() {
    if (!this.still) return;
    this.shown = this.progress;
    this.draw(0);
  }

  private tick = (ms: number) => {
    if (!this.running || this.still) return;
    const raw = this.last ? (ms - this.last) / 1000 : 0.016;
    const dt = Math.min(0.05, raw);
    this.last = ms;
    this.keepPace(raw);
    // Real time on the street, faster once the camera climbs.
    if (!this.paused) this.time += dt * (this.followed ? 1 : lerp(1, 3.2, smooth(0.08, 0.4, this.shown)));
    if (this.time > this.capture.duration) {
      this.time = 0;
      this.followed = null;
    }
    this.shown += (this.progress - this.shown) * (1 - Math.exp(-dt * 7));
    this.draw(dt);
    this.raf = requestAnimationFrame(this.tick);
  };

  /** Drops resolution on a machine that can't hold about 45 frames a second. */
  private keepPace(seconds: number) {
    if (seconds > 0.25) return;
    this.pace.push(seconds);
    if (this.pace.length < 45) return;
    const typical = this.pace.sort((a, b) => a - b)[22];
    this.pace = [];
    if (typical > 0.022 && this.quality > 0.5) {
      this.quality = Math.max(0.5, this.quality * 0.8);
      this.resize();
    }
  }

  // --- Reading the capture --------------------------------------------------------------------

  /** Where a track is now, or null when it is out of frame. */
  private at(t: Track): (Place & { kmh: number; edge: number }) | null {
    const s = this.time / this.capture.step - t.first;
    const p = place(t, s);
    if (!p || !t.replay) return null;
    const n = t.xy.length / 2;
    // Speed is read over about two seconds.
    const a = Math.max(0, Math.floor(s) - 2);
    const b = Math.min(n - 1, a + 5);
    const metres = Math.hypot(t.xy[b * 2] - t.xy[a * 2], t.xy[b * 2 + 1] - t.xy[a * 2 + 1]);
    return {
      ...p,
      kmh: (metres / ((b - a) * this.capture.step)) * 3.6,
      edge: Math.min(1, (s - t.replay[0]) / 2, (t.replay[1] - s) / 2),
    };
  }

  private project(x: number, y: number, z = 0.8): { x: number; y: number; w: number } {
    const m = this.vp;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return {
      x: (((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * 0.5 + 0.5) * this.size.w,
      y: (0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5) * this.size.h,
      w,
    };
  }

  private pick(): { track: Track; reading: Reading } | null {
    if (!this.pointer) return null;
    let best: { track: Track; reading: Reading } | null = null;
    let reach = 44;
    for (const t of this.capture.tracks) {
      const p = this.at(t);
      if (!p) continue;
      const s = this.project(p.x, p.y);
      if (s.w < 2) continue;
      const d = Math.hypot(s.x - this.pointer.x, s.y - this.pointer.y);
      if (d < reach) {
        reach = d;
        best = { track: t, reading: { id: t.id, mode: SHAPES[t.shape].name, kmh: p.kmh, x: s.x, y: s.y } };
      }
    }
    return best;
  }

  // --- Drawing --------------------------------------------------------------------------------

  private camera(dt: number) {
    const p = smooth(0.06, 0.6, this.shown);
    const aspect = this.size.w / this.size.h;
    const tall = this.layout === TALL;
    const ease = 1 - Math.exp(-dt * 3);
    const aim = this.pointer && !this.still ? this.pointer : { x: this.size.w / 2, y: this.size.h / 2 };
    this.sway.x += ((aim.x / this.size.w - 0.5) * 2 - this.sway.x) * ease;
    this.sway.y += ((aim.y / this.size.h - 0.5) * 2 - this.sway.y) * ease;

    // On short screens the caption takes a bigger share, so the camera backs off to keep the whole name above it.
    const short = Math.min(1, Math.max(0, (740 - this.size.h) / 120));
    const street = this.layout!.pose(aspect, short);
    const drone = { ...DRONE, distance: DRONE.distance * Math.max(1, 1.55 / aspect) * (tall ? 0.72 : 1), turn: tall ? 82 : DRONE.turn };
    const pose: Pose = {
      x: lerp(street.x, drone.x, p),
      y: lerp(street.y, drone.y, p),
      // Pushes in a little before it climbs.
      distance: lerp(street.distance * (1 - 0.1 * smooth(0, 0.1, this.shown)), drone.distance, p * p * (1.6 - 0.6 * p)),
      tilt: lerp(street.tilt, drone.tilt, p) - this.sway.y * 3 * (1 - p),
      turn: swing(street.turn, drone.turn, p) + this.sway.x * 6 * (1 - p * 0.75),
      rise: lerp(street.rise, tall ? 0.42 : drone.rise, p),
    };

    const at = this.followed && this.at(this.followed);
    if (this.followed && !at) this.followed = null;
    if (at) {
      const facing = bearing([at.hx, at.hy]);
      if (this.followMix < 0.01) this.chase = { x: at.x, y: at.y, turn: facing };
      const k = 1 - Math.exp(-dt * 6);
      this.chase.x += (at.x - this.chase.x) * k;
      this.chase.y += (at.y - this.chase.y) * k;
      this.chase.turn = swing(this.chase.turn, facing, 1 - Math.exp(-dt * 1.8));
    }
    this.followMix += ((at ? 1 : 0) - this.followMix) * (1 - Math.exp(-dt * 2.2));
    if (this.followMix > 0.001) {
      const f = smooth(0, 1, this.followMix);
      pose.x = lerp(pose.x, this.chase.x, f);
      pose.y = lerp(pose.y, this.chase.y, f);
      pose.distance = lerp(pose.distance, tall ? 34 : 24, f);
      pose.tilt = lerp(pose.tilt, 17 - this.sway.y * 6, f);
      pose.turn = swing(pose.turn, this.chase.turn + this.sway.x * 40, f);
      pose.rise = lerp(pose.rise, 0.1, f);
    }

    const tilt = pose.tilt * rad;
    const turn = pose.turn * rad;
    // `turn` is a compass bearing: the way the camera looks.
    const look: Vec2 = [Math.sin(turn), Math.cos(turn)];
    const eye: Vec3 = [
      pose.x - look[0] * Math.cos(tilt) * pose.distance,
      pose.y - look[1] * Math.cos(tilt) * pose.distance,
      Math.sin(tilt) * pose.distance,
    ];
    this.vp = viewProjection(eye, [pose.x, pose.y, 0], FOV, aspect, pose.rise);
  }

  private draw(dt: number) {
    const { gl, programs, vaos, buffers } = this;
    const { width, height } = this.canvas;
    this.camera(dt);
    const open = smooth(0.42, 0.62, this.shown);
    const seen = this.capture.duration * smooth(0.46, 0.8, this.shown) * 1.02;
    const following = smooth(0, 1, this.followMix);

    let solids = 0;
    let lights = 0;
    let lamps = 0;
    let onScreen = 0;
    const light = (x: number, y: number, hx: number, hy: number, long: number, wide: number, kind: number, strength: number) => {
      if (lights < LIGHTS) this.lightData.set([x, y, hx, hy, long, wide, kind, strength], lights++ * 8);
    };
    const lamp = (x: number, y: number, z: number, kind: number, strength: number) => {
      if (lamps < 1024) this.lampData.set([x, y, z, kind, strength], lamps++ * 5);
    };
    for (const t of this.capture.tracks) {
      const p = this.at(t);
      if (!p) continue;
      onScreen++;
      const walking = t.shape === PEDESTRIAN;
      // A step is about 0.7 m, so the legs keep time with the ground covered.
      const stride = walking ? Math.sin((p.gone / 0.7) * Math.PI) * 0.24 * Math.min(1, p.kmh / 3) : 0;
      const boxes = boxesFor(t);
      for (let i = 0; i < boxes.length && solids < INSTANCES; i++) {
        const [ahead, left, up, long, wide, tall, c, glow] = boxes[i];
        const swing = walking && i < 2 ? (i ? -stride : stride) : 0;
        this.solidData.set([p.x, p.y, p.hx, p.hy, ahead + swing, left, up, long, wide, tall, c[0], c[1], c[2], p.edge + (glow && !t.parked ? 2 : 0)], solids++ * FLOATS);
      }
      const half = SHAPES[t.shape].long;
      const broad = SHAPES[t.shape].wide + 0.12;
      light(p.x - p.hx * (half + 0.5), p.y - p.hy * (half + 0.5), p.hx, p.hy, half * 2 + 1, broad + 0.5, 2, 0.95 * p.edge);
      if (walking || t.parked) continue;
      const four = t.shape > MOTORCYCLE;
      light(p.x + p.hx * half, p.y + p.hy * half, p.hx, p.hy, four ? 17 : 12, four ? 6.5 : 4, 0, (four ? 1 : 0.62) * p.edge);
      light(p.x - p.hx * (half + 3.4), p.y - p.hy * (half + 3.4), p.hx, p.hy, 5, 2, 1, (four ? 1 : 0.7) * p.edge);
      for (const lane of four ? [-0.58, 0.58] : [0]) {
        const sx = -p.hy * lane;
        const sy = p.hx * lane;
        lamp(p.x + p.hx * half + sx, p.y + p.hy * half + sy, four ? 0.7 : 0.95, 0, p.edge);
        lamp(p.x - p.hx * half + sx, p.y - p.hy * half + sy, 0.75, 1, p.edge);
      }
    }
    const send = (buffer: WebGLBuffer, data: Float32Array, floats: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, floats);
    };
    send(buffers.solid, this.solidData, solids * FLOATS);
    send(buffers.light, this.lightData, lights * 8);
    send(buffers.lamp, this.lampData, lamps * 5);

    // Headlights, seen from above.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lightBuffer);
    gl.viewport(0, 0, LIT_PX, LIT_PX);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(programs.light);
    gl.uniform1f(this.u(programs.light, "lit"), LIT);
    gl.bindVertexArray(vaos.light);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lights);
    gl.disable(gl.BLEND);

    // The road and what is on it.
    const bind = (unit: number, t: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smoothBuffer);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0.004, 0.005, 0.008, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    bind(0, this.noise);
    bind(1, this.lightMap);
    bind(2, this.name);
    const road = programs.road;
    const layout = this.layout!;
    gl.useProgram(road);
    gl.uniformMatrix4fv(this.u(road, "vp"), false, this.vp);
    gl.uniform1i(this.u(road, "noise"), 0);
    gl.uniform1i(this.u(road, "light"), 1);
    gl.uniform1i(this.u(road, "name"), 2);
    gl.uniform2fv(this.u(road, "origin"), O);
    gl.uniform2fv(this.u(road, "along"), ALONG);
    gl.uniform2fv(this.u(road, "across"), ACROSS);
    gl.uniform2fv(this.u(road, "right"), layout.right);
    gl.uniform2fv(this.u(road, "up"), layout.up);
    gl.uniform4fv(this.u(road, "rect"), layout.rect);
    gl.uniform1f(this.u(road, "wide"), layout === WIDE ? 1 : 0);
    gl.uniform1f(this.u(road, "lit"), LIT);
    gl.uniform1f(this.u(road, "paint_"), 1);
    gl.bindVertexArray(vaos.road);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (solids) {
      gl.useProgram(programs.solid);
      gl.uniformMatrix4fv(this.u(programs.solid, "vp"), false, this.vp);
      gl.uniform1i(this.u(programs.solid, "light"), 1);
      gl.uniform1f(this.u(programs.solid, "lit"), LIT);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.bindVertexArray(vaos.solid);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, solids);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    const common = (p: WebGLProgram, gain: number) => {
      gl.useProgram(p);
      gl.uniformMatrix4fv(this.u(p, "vp"), false, this.vp);
      gl.uniform2f(this.u(p, "res"), width, height);
      gl.uniform1f(this.u(p, "lineScale"), 1 / (2 * TAN));
      gl.uniform1f(this.u(p, "gain"), gain);
      gl.uniform3fv(this.u(p, "warm"), WARM);
      gl.uniform3fv(this.u(p, "red"), RED);
    };
    if (lamps) {
      // Tested against depth, so a body hides the lamps on its far side.
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      common(programs.lamp, lerp(1, 1.6, open));
      gl.bindVertexArray(vaos.lamp);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lamps);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.smoothBuffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.solidBuffer);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);

    // Light on film.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.filmBuffer);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    const trail = programs.trail;
    common(trail, lerp(lerp(0.32, 0.16, following), 1, open));
    gl.uniform3fv(this.u(trail, "walk"), WALK);
    gl.uniform2fv(this.u(trail, "along"), ALONG);
    gl.uniform1f(this.u(trail, "now"), this.time);
    gl.uniform1f(this.u(trail, "tail"), TAIL);
    gl.uniform1f(this.u(trail, "open"), open);
    gl.uniform1f(this.u(trail, "seen"), this.still ? this.capture.duration * 1.05 : seen);
    gl.uniform1f(this.u(trail, "step_"), this.capture.step);
    gl.bindVertexArray(vaos.trail);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.segments);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    const develop = programs.develop;
    gl.useProgram(develop);
    bind(0, this.solid);
    bind(1, this.film);
    gl.uniform1i(this.u(develop, "scene"), 0);
    gl.uniform1i(this.u(develop, "film"), 1);
    gl.uniform1f(this.u(develop, "open"), open);
    gl.uniform1f(this.u(develop, "grain"), this.still ? 0 : (this.last % 1000) / 1000);
    gl.bindVertexArray(vaos.develop);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);

    let target: Reading | null = null;
    if (this.followed) {
      const p = this.at(this.followed);
      if (p) {
        const s = this.project(p.x, p.y, 1.6);
        target = { id: this.followed.id, mode: SHAPES[this.followed.shape].name, kmh: p.kmh, x: s.x, y: s.y };
      }
    } else if (!this.still) target = this.pick()?.reading ?? null;
    this.onFrame({
      time: this.time,
      duration: this.capture.duration,
      onScreen,
      target,
      following: !!this.followed,
      seen: this.still ? this.arrivals.length : this.arrivals.filter((a) => a < seen).length,
    });
  }
}

/** A unit cube as 36 corners, each with its normal. */
function cubeMesh() {
  const out: number[] = [];
  for (const axis of [0, 1, 2])
    for (const side of [-1, 1]) {
      const at = (a: number, b: number) => {
        const v = [0, 0, 0];
        v[axis] = side;
        v[(axis + 1) % 3] = a;
        v[(axis + 2) % 3] = b;
        return v;
      };
      const n = [0, 0, 0];
      n[axis] = side;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) out.push(...at(a, b), ...n);
    }
  return new Float32Array(out);
}

/** Tiling value noise in four octaves, seeded so the road wears the same way every time. */
function noisePixels(n: number) {
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = new Float32Array(n * n);
  let total = 0;
  for (const [cells, weight] of [[8, 0.4], [24, 0.28], [72, 0.2], [256, 0.24]]) {
    const grid = Float32Array.from({ length: cells * cells }, rand);
    total += weight;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const gx = (x / n) * cells;
        const gy = (y / n) * cells;
        const x0 = Math.floor(gx);
        const y0 = Math.floor(gy);
        const fx = smooth(0, 1, gx - x0);
        const fy = smooth(0, 1, gy - y0);
        const g = (i: number, j: number) => grid[(j % cells) * cells + (i % cells)];
        out[y * n + x] += weight * lerp(lerp(g(x0, y0), g(x0 + 1, y0), fx), lerp(g(x0, y0 + 1), g(x0 + 1, y0 + 1), fx), fy);
      }
  }
  return Uint8Array.from(out, (v) => (v / total) * 255);
}

/** Perspective × look-at, column major, z up. */
function viewProjection(eye: Vec3, at: Vec3, fov: number, aspect: number, rise: number) {
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a: Vec3): Vec3 => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = norm(sub(eye, at));
  const x = norm(cross([0, 0, 1], z));
  const y = cross(z, x);
  const f = 1 / Math.tan(fov / 2);
  const near = 1;
  const far = 1200;
  const a = (far + near) / (near - far);
  const b = (2 * far * near) / (near - far);
  const tz = -dot(z, eye);
  const m = new Float32Array(16);
  for (let i = 0; i < 3; i++) {
    m[i * 4] = (f / aspect) * x[i];
    m[i * 4 + 1] = f * y[i] - rise * z[i];
    m[i * 4 + 2] = a * z[i];
    m[i * 4 + 3] = -z[i];
  }
  m[12] = (f / aspect) * -dot(x, eye);
  m[13] = f * -dot(y, eye) - rise * tz;
  m[14] = a * tz + b;
  m[15] = -tz;
  return m;
}
