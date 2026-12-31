/** The ground, out to well past the edge of the footage. */
export const ROAD_VS = `#version 300 es
in vec2 corner;
uniform mat4 vp;
out vec2 p;
void main() {
  p = corner * 420.0;
  gl_Position = vp * vec4(p, 0.0, 1.0);
}`;

export const ROAD_FS = `#version 300 es
precision highp float;
in vec2 p;
uniform sampler2D noise;
uniform sampler2D light;
uniform sampler2D name;
uniform vec2 origin;
uniform vec2 along;
uniform vec2 across;
uniform vec2 right;
uniform vec2 up;
uniform vec4 rect;   // the painted name, in metres along right and up
uniform float wide;  // 1 when the name is laid along the road
uniform float lit;   // metres covered by the light map
uniform float paint_;
out vec4 color;

float capsule(vec2 q, vec2 a, vec2 b, float r) {
  vec2 pa = q - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float band(float v, float a, float b) {
  float w = fwidth(v) * 0.75 + 1e-4;
  return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v));
}
float dash(float v, float period, float on) {
  float f = fract(v / period) * period;
  float w = min(fwidth(v), period * 0.25);
  return smoothstep(0.0, w, f) * (1.0 - smoothstep(on, on + w, f));
}

void main() {
  vec2 q = p - origin;
  float s = dot(q, along);
  float t = dot(q, across);
  float a = abs(t);

  float d = a - 15.6;
  d = smin(d, capsule(p, vec2(38.0, -2.0), vec2(27.0, 130.0), 7.2), 11.0);
  d = smin(d, capsule(p, vec2(39.0, -8.0), vec2(11.0, -130.0), 6.0), 11.0);

  float coarse = texture(noise, p / 41.0).r;
  float mid = texture(noise, p / 11.0 + 0.37).r;
  float fine = texture(noise, p / 2.3).r;
  float grit = mix(1.0, 0.55 + 0.9 * fine, clamp(0.55 / (fwidth(p.x) * 12.0 + 0.2), 0.0, 1.0));

  // Tarmac: patched, and polished where tyres run.
  vec3 tar = vec3(0.108, 0.112, 0.125) * (0.62 + 0.75 * coarse) * grit;
  float wheel = exp(-pow((abs(a - 7.6) - 2.6) / 1.5, 2.0));
  tar *= 1.0 + 0.22 * wheel * mid;
  float patch_ = band(s, -61.0, -52.0) * band(t, 2.5, 9.0) + band(s, 34.0, 43.0) * band(t, -13.0, -6.5) + band(s, 1.0, 8.0) * band(t, -13.5, -10.6);
  tar *= 1.0 - 0.38 * min(patch_, 1.0);

  // Road paint.
  float clear_ = 1.0 - band(s, -47.0, 23.5);
  float paint = band(d, -1.25, -0.95);
  paint = max(paint, band(a, 7.45, 7.75) * dash(s, 7.5, 3.2) * clear_ * step(d, -2.0));
  paint = max(paint, wide * band(a, 0.0, 0.14) * dash(s, 4.0, 2.2) * band(s, -46.0, 22.0));
  float zebra = band(s, 24.6, 28.6) * step(a, 14.0) * dash(t + 40.0, 1.5, 0.78);
  zebra = max(zebra, band(t, 18.4, 22.0) * band(d, -40.0, -1.4) * dash(s, 1.4, 0.72));
  zebra = max(zebra, band(t, -22.0, -18.6) * band(d, -40.0, -1.4) * dash(s, 1.4, 0.72));
  paint = max(paint, zebra);
  // An arrow in the spare half of the near carriageway.
  vec2 ar = vec2(s - 1.6, t + 7.8);
  float shaft = band(ar.x, 4.4, 15.0) * band(abs(ar.y), -1.0, 0.95);
  float head = band(ar.x, 0.0, 5.0) * smoothstep(0.06, -0.06, abs(ar.y) - ar.x * 0.62);
  paint = max(paint, wide * max(shaft, head));

  vec2 n = (vec2(dot(q, right), dot(q, up)) - rect.xy) / (rect.zw - rect.xy);
  float letters = 0.0;
  if (n.x > 0.0 && n.x < 1.0 && n.y > 0.0 && n.y < 1.0) letters = texture(name, vec2(n.x, 1.0 - n.y)).r;
  paint = max(paint * 0.86, letters);
  // Worn through where the grit shows.
  float worn = smoothstep(0.16, 0.36, fine * 0.62 + coarse * 0.34 - 0.05 * wheel);
  paint *= mix(0.3, 1.0, worn) * paint_;

  vec4 lamp = texture(light, p / lit + 0.5);
  if (abs(p.x) > lit * 0.5 || abs(p.y) > lit * 0.5) lamp = vec4(0.0);
  // Sodium street lamps.
  vec3 sodium = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec2 at = vec2(-78.0 + float(i) * 37.0, i % 2 == 0 ? 17.0 : -17.0);
    float r = length(vec2(s, t) - at);
    sodium += vec3(1.0, 0.55, 0.2) * exp(-r * r / 150.0);
  }

  vec3 col = tar * (vec3(0.62, 0.68, 0.85) + sodium * 1.5 + lamp.rgb * 1.7);
  vec3 white = vec3(0.95, 0.94, 0.9) * (vec3(0.84, 0.85, 0.89) + sodium * 0.2 + lamp.rgb * 0.8);
  col = mix(col, white, clamp(paint, 0.0, 1.0));

  // Kerb, pavement, and the dark beyond.
  float run = a < 18.5 ? s : p.y;
  vec3 kerb = mix(vec3(0.05), vec3(0.98, 0.72, 0.03), dash(run, 3.0, 1.5)) * (0.72 + sodium + lamp.rgb);
  // The divider, along the line the fewest vehicles touch. It opens for U-turns 80 m west of the junction.
  float west = band(abs(t - 2.1), -1.0, 0.45) * (band(s, -300.0, -113.0) + band(s, -80.0, -48.0));
  float east = band(abs(t - max(-0.4, 1.4 - 0.05 * (s - 60.0))), -1.0, 0.45) * band(s, 57.0, 300.0);
  float median = (west + east) * step(d, -3.0);
  kerb *= 0.75 + 0.4 * fine;
  vec2 tile = fract(vec2(s, t) / 1.1);
  float joint = max(step(tile.x, 0.07), step(tile.y, 0.07)) * clamp(0.5 / (fwidth(s) * 9.0), 0.0, 1.0);
  vec3 pave = vec3(0.1, 0.095, 0.1) * (0.65 + 0.5 * mid) * (1.0 - 0.45 * joint) * (vec3(0.6, 0.64, 0.8) + sodium * 1.4 + lamp.rgb * 1.3);
  vec3 beyond = vec3(0.018, 0.02, 0.026) * (0.6 + 0.8 * coarse) + vec3(0.09, 0.05, 0.02) * sodium;
  vec3 off = mix(pave, beyond, smoothstep(5.0, 5.3, d));
  off = mix(kerb, off, smoothstep(0.62, 0.72, d));
  col = mix(col, off, smoothstep(-0.05, 0.05, d));
  col = mix(col, kerb, clamp(median, 0.0, 1.0));

  col *= 1.0 - 0.72 * clamp(lamp.a, 0.0, 1.0);
  col *= 1.0 - 0.9 * smoothstep(90.0, 170.0, length(q));
  color = vec4(col, 1.0);
}`;

/** Headlight throw, tail glow and contact shadow, drawn from above into the light map. */
export const LIGHT_VS = `#version 300 es
in vec2 corner;
in vec4 at;    // x, y, heading
in vec4 shape; // length, half width, kind, strength
uniform float lit;
out vec2 uv;
flat out float kind;
flat out float strength;
void main() {
  uv = vec2(corner.x * 0.5 + 0.5, corner.y);
  vec2 side = vec2(-at.w, at.z);
  vec2 w = at.xy + at.zw * uv.x * shape.x + side * corner.y * shape.y;
  kind = shape.z;
  strength = shape.w;
  gl_Position = vec4(w / (lit * 0.5), 0.0, 1.0);
}`;

export const LIGHT_FS = `#version 300 es
precision highp float;
in vec2 uv;
flat in float kind;
flat in float strength;
out vec4 color;
void main() {
  if (kind < 0.5) {
    float spread = abs(uv.y) / (0.14 + 0.86 * uv.x);
    float fall = (1.0 - uv.x) * (1.0 - uv.x);
    color = vec4(vec3(1.0, 0.86, 0.6) * exp(-spread * spread * 3.2) * fall * smoothstep(0.0, 0.05, uv.x) * 2.6 * strength, 0.0);
  } else if (kind < 1.5) {
    vec2 q = vec2(uv.x * 2.0 - 1.0, uv.y);
    color = vec4(vec3(1.0, 0.12, 0.05) * pow(max(0.0, 1.0 - length(q)), 2.0) * 1.1 * strength, 0.0);
  } else {
    vec2 q = vec2(uv.x * 2.0 - 1.0, uv.y);
    q = max(abs(q) - 0.45, 0.0) / 0.55;
    color = vec4(0.0, 0.0, 0.0, pow(max(0.0, 1.0 - length(q)), 1.4) * strength);
  }
}`;

export const SOLID_VS = `#version 300 es
in vec3 corner;
in vec3 normal;
in vec4 at;
in vec3 offset;
in vec3 half_;
in vec4 tint; // rgb, presence (+2 if it glows)
uniform mat4 vp;
out vec3 n;
out vec3 w;
flat out vec4 c;
void main() {
  vec3 l = offset + corner * half_;
  vec2 side = vec2(-at.w, at.z);
  w = vec3(at.xy + at.zw * l.x + side * l.y, l.z);
  n = vec3(at.zw * normal.x + side * normal.y, normal.z);
  c = tint;
  gl_Position = vp * vec4(w, 1.0);
}`;

export const SOLID_FS = `#version 300 es
precision highp float;
in vec3 n;
in vec3 w;
flat in vec4 c;
uniform sampler2D light;
uniform float lit;
out vec4 color;
void main() {
  // Presence becomes coverage, so a road user entering or leaving the footage fades.
  float here = c.a > 1.5 ? c.a - 2.0 : c.a;
  if (c.a > 1.5) { color = vec4(c.rgb * 1.25, here); return; }
  vec3 lamp = texture(light, w.xy / lit + 0.5).rgb;
  float key = max(dot(n, normalize(vec3(-0.35, -0.55, 0.9))), 0.0);
  float low = mix(0.55, 1.0, smoothstep(0.0, 1.3, w.z));
  color = vec4(c.rgb * low * (vec3(0.2, 0.22, 0.29) + key * vec3(0.86, 0.84, 0.82) + lamp * 0.35), here);
}`;

export const TRAIL_VS = `#version 300 es
in vec2 corner;
in vec4 seg;
in vec2 meta; // time the segment starts, kind (+2 if nothing in the replay drives it)
uniform mat4 vp;
uniform vec2 res;
uniform vec2 along;
uniform float step_;
uniform float lineScale;
out float across;
out float when;
flat out float facing;
flat out float kind;
flat out float driven;
flat out float dim;
void main() {
  driven = meta.y < 1.5 ? 1.0 : 0.0;
  kind = driven > 0.5 ? meta.y : meta.y - 2.0;
  vec4 a = vp * vec4(seg.xy, 0.5, 1.0);
  vec4 b = vp * vec4(seg.zw, 0.5, 1.0);
  if (a.w < 2.0 || b.w < 2.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 pa = a.xy / a.w * res * 0.5;
  vec2 pb = b.xy / b.w * res * 0.5;
  vec2 d = pb - pa;
  float len = max(length(d), 1e-4);
  vec2 n = vec2(-d.y, d.x) / len;
  vec4 p = mix(a, b, corner.x * 0.5 + 0.5);
  float want = lineScale * res.y * (kind < 0.5 ? 0.10 : 0.17) / p.w;
  float w = max(want, kind < 0.5 ? 0.45 : 0.6);
  dim = clamp(want / w, 0.35, 1.0);
  float halo = 3.2;
  vec2 off = n * corner.y * w * halo;
  p.xy += off / (res * 0.5) * p.w;
  gl_Position = p;
  across = corner.y * halo;
  when = meta.x + (corner.x * 0.5 + 0.5) * step_;
  facing = dot(normalize(seg.zw - seg.xy), along);
}`;

export const TRAIL_FS = `#version 300 es
precision highp float;
in float across;
in float when;
flat in float facing;
flat in float kind;
flat in float driven;
flat in float dim;
uniform float now;
uniform float tail;
uniform float open;
uniform float seen;  // how much of the capture the shutter has let in, in seconds
uniform float gain;
uniform vec3 warm;
uniform vec3 red;
uniform vec3 walk;
out vec4 color;
void main() {
  float age = now - when;
  float live = age < 0.0 ? 0.0 : driven * exp(-age / tail);
  float a = max(live * (1.0 - open), 0.16 * open * smoothstep(seen, seen - 6.0, when));
  float profile = exp(-across * across * 1.4) + 0.16 * exp(-across * across * 0.32);
  vec3 c = kind < 0.5 ? walk : mix(red, warm, smoothstep(-0.18, 0.18, facing));
  color = vec4(c * a * profile * dim * gain * (kind < 0.5 ? 0.5 : 1.0), 1.0);
}`;

export const LAMP_VS = `#version 300 es
in vec2 corner;
in vec3 at;
in vec2 meta; // kind, strength
uniform mat4 vp;
uniform vec2 res;
uniform float lineScale;
out vec2 uv;
flat out float kind;
flat out float strength;
void main() {
  vec4 p = vp * vec4(at, 1.0);
  if (p.w < 2.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  kind = meta.x;
  strength = meta.y;
  float r = max(lineScale * res.y * (kind < 0.5 ? 2.6 : 1.5) / p.w, 3.0);
  p.xy += corner * r / (res * 0.5) * p.w;
  gl_Position = p;
  uv = corner;
}`;

export const LAMP_FS = `#version 300 es
precision highp float;
in vec2 uv;
flat in float kind;
flat in float strength;
uniform vec3 warm;
uniform vec3 red;
uniform float gain;
out vec4 color;
void main() {
  float d = length(uv);
  if (d > 1.0) discard;
  float edge = 1.0 - d;
  color = vec4((kind < 0.5 ? warm : red) * (exp(-d * d * 60.0) * 2.4 + 0.34 * edge * edge * edge) * strength * gain, 1.0);
}`;

export const DEVELOP_VS = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() {
  uv = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

export const DEVELOP_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D scene;
uniform sampler2D film;
uniform float open;
uniform float grain;
out vec4 color;
void main() {
  vec3 base = texture(scene, uv).rgb;
  vec3 sum = texture(film, uv).rgb;
  float peak = max(sum.r, max(sum.g, sum.b));
  // The full exposure spans single motorcycles to lanes hundreds deep, so it is read on a log scale.
  float shown = mix(1.0 - exp(-peak * 1.15), min(1.0, log(1.0 + 9.0 * peak) / 3.5), open);
  vec3 hue = peak > 1e-4 ? sum / peak : vec3(0.0);
  hue = mix(hue, vec3(1.0), 0.35 * smoothstep(0.86, 1.0, shown));
  base *= mix(1.0, 0.34, open);
  vec3 col = base * (1.0 - 0.7 * shown) + hue * shown;
  vec2 v = uv - 0.5;
  col *= 1.0 - 0.55 * smoothstep(0.32, 0.95, length(v * vec2(1.0, 0.9)) * 1.25);
  float g = fract(sin(dot(gl_FragCoord.xy + grain * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
  color = vec4(col + (g - 0.5) * 0.022, 1.0);
}`;
