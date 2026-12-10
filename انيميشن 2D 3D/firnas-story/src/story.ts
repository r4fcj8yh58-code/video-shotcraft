// "عبّاس بن فرناس": timeline of our ~36 s short in NOMINAL seconds (one line of the script per beat, see SCRIPT.md).
// warp.ts maps the real voice onto these seconds once it exists. Camera grammar from the engine.
export const FPS = 30;
export const TOTAL = 1080;
export const D0 = 0; // ground height (build.ts helpers read it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------- beats (nominal seconds; one per script line) ----------------
export const B = { hook: 0, name: 4.8, wings: 6.8, hill: 9.9, jump: 13.2, flew: 13.9, land: 17.9, crash: 20.4, why: 21.2, birds: 23.7, tail: 27.2, end: 30.7 };

// ---------------- places (islands; fog hides the others) ----------------
export const CITY: V3 = [0, 0, 0];
export const WORK: V3 = [600, 0, 0];
export const HILL: V3 = [-600, 0, 0];
export const NIGHT: V3 = [0, 0, 600];
/** the hill: a squashed sphere (centre, radii); hillY = ground height on it */
export const HILLC: V3 = [HILL[0], -14, HILL[2] - 36];
export const HILLR: V3 = [30, 26, 26];
export const hillY = (x: number, z: number) => {
  const dx = (x - HILLC[0]) / HILLR[0], dz = (z - HILLC[2]) / HILLR[2], q = 1 - dx * dx - dz * dz;
  return Math.max(0, q > 0 ? HILLC[1] + HILLR[1] * Math.sqrt(q) : 0);
};
export const SUMMIT: V3 = [HILL[0], hillY(HILL[0], HILL[2] - 33), HILL[2] - 33];
export const CRASH: V3 = [HILL[0] + 0.6, 0, HILL[2] + 9];
/** Abbas in flight: glides off the summit at B.jump, over the crowd, down onto his back at B.crash */
export const flightU = (t: number) => clamp01((t - B.jump) / (B.crash - B.jump));
export const flightPos = (t: number): V3 => {
  const u = flightU(t);
  const y = SUMMIT[1] * (1 - u ** 2.4) + 1.6 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * (1 - u);
  return [SUMMIT[0] + (CRASH[0] - SUMMIT[0]) * u, Math.max(0, y), SUMMIT[2] + (CRASH[2] - SUMMIT[2]) * u];
};
/** flight bank (radians) and pitch feel: a slow rock while gliding */
export const flightRoll = (t: number) => (t > B.jump && t < B.crash ? 0.12 * Math.sin((t - B.jump) * 2.1) : 0);
/** the demo bird (night stage): glides in from the left, fans its tail at B.tail - 0.6, lands at B.tail + 1.6 */
export const BIRD_LAND = B.tail + 1.6;
export const birdPos = (t: number): V3 => {
  const u = clamp01((t - (B.birds + 0.3)) / (BIRD_LAND - (B.birds + 0.3)));
  const e = 1 - (1 - u) ** 1.6;
  return [NIGHT[0] - 7 + 7 * e, 0.12 + 4.2 * (1 - u) ** 1.4, NIGHT[2] - 1.5 * (1 - u)];
};
export const birdTail = (t: number) => smooth((t - (B.tail - 0.6)) / 0.6);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "city" | "work" | "hill" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(2.4), light: "day", place: "city" },
  { id: 2, a: F(2.4), b: F(B.name), light: "day", place: "city" },
  { id: 3, a: F(B.name), b: F(B.wings), light: "day", place: "city" },
  { id: 4, a: F(B.wings), b: F(B.hill), light: "day", place: "work", sunAz: 70, sunEl: 40 },
  { id: 5, a: F(B.hill), b: F(12.0), light: "day", place: "hill" },
  { id: 6, a: F(12.0), b: F(B.flew), light: "day", place: "hill" },
  { id: 7, a: F(B.flew), b: F(B.land), light: "day", place: "hill" },
  { id: 8, a: F(B.land), b: F(B.why), light: "day", place: "hill" },
  { id: 9, a: F(B.why), b: F(B.birds), light: "night", place: "hill" },
  { id: 10, a: F(B.birds), b: F(B.end), light: "night", place: "night" },
  { id: 11, a: F(B.end), b: TOTAL, light: "day", place: "hill" },
];
/** crossfades at place / time changes (9 is the turn to night blue) */
export const XFADE: Record<number, number> = { 4: 8, 5: 10, 9: 12, 10: 8, 11: 12 };
export const FLASH_AT = -100; // no white flash in this short

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** Abbas walking the street in shot 3 */
export const walkZ = (t: number) => -7 + 0.9 * (t - B.name);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const add = (b: V3, x: number, y: number, z: number): V3 => [b[0] + x, b[1] + y, b[2] + z];
const Ci = (x: number, y: number, z: number) => add(CITY, x, y, z);
const Wk = (x: number, y: number, z: number) => add(WORK, x, y, z);
const Hl = (x: number, y: number, z: number) => add(HILL, x, y, z);
const N = (x: number, y: number, z: number) => add(NIGHT, x, y, z);

const CAMS: Record<number, Key[]> = {
  1: [ // low angle in the street: Abbas looks up at the birds
    { f: 0, s: (f) => dolly(Ci(1.5, 1.05, -2.6), Ci(0, 2.3, -6.6), pushK(f, 0, 0.002), { fov: 48 }) },
  ],
  2: [ // close: the grin of a man who has decided
    { f: F(2.4), s: (f) => dolly(Ci(0.3, 1.75, -3.3), Ci(0, 1.75, -5.5), pushK(f, F(2.4), 0.004), { fov: 38, roll: -0.02 }) },
  ],
  3: [ // he strolls toward us down the street
    { f: F(B.name), s: (f) => { const z = walkZ(T(f)); return dolly(Ci(1.0, 1.55, z + 4.2), Ci(0, 1.35, z), pushK(f, F(B.name), 0.0015), { fov: 40 }); } },
  ],
  4: [ // workshop: feathers fly, the wings go on
    { f: F(B.wings), s: (f) => dolly(Wk(1.6, 1.6, 1.8), Wk(0, 1.3, -2.5), pushK(f, F(B.wings), 0.003), { fov: 44 }) },
    { f: F(8.6), dur: 24, s: (f) => dolly(Wk(0.6, 1.5, 0.4), Wk(0, 1.4, -2.5), pushK(f, F(8.6), 0.002), { fov: 42, roll: 0.03 }) },
  ],
  5: [ // wide from among the crowd: tiny Abbas on the summit
    { f: F(B.hill), s: (f) => dolly(Hl(1.5, 1.7, 0.5), Hl(0, 4.8, -20), pushK(f, F(B.hill), 0.0015), { fov: 46 }) },
  ],
  6: [ // summit, low angle: wings spread, the jump
    { f: F(12.0), s: (f) => dolly(add(SUMMIT, 1.6, 0.6, 3.2), add(SUMMIT, 0, 1.6, 0), pushK(f, F(12.0), 0.003), { fov: 42, roll: 0.03 }) },
  ],
  7: [ // flight: from the crowd, the camera follows him over their heads
    { f: F(B.flew), s: (f) => { const p = flightPos(T(f)); return { pos: [p[0] + 2.4, Math.max(1.4, p[1] - 0.8), p[2] + 4.2], look: [p[0], p[1] + 0.5, p[2]], fov: 44, roll: 0.03 }; } },
    { f: F(16.3), cut: true, s: (f) => { const p = flightPos(T(f)); return { pos: Hl(2.2, 1.1, 1.5), look: [p[0], (p[1] + 1.6) / 2, (p[2] + HILL[2] - 6) / 2], fov: 56, roll: -0.03 }; } },
  ],
  8: [ // the landing, side-on: down he comes, onto his back
    { f: F(B.land), s: (f) => { const p = flightPos(T(f)); return { pos: [CRASH[0] + 7.5, 1.3, CRASH[2] + 1.5], look: [p[0], Math.max(0.6, p[1] + 0.5), p[2]], fov: 40 }; } },
    { f: F(B.crash + 0.2), dur: 18, s: (f) => dolly([CRASH[0] + 3.4, 1.0, CRASH[2] + 1.0], [CRASH[0], 0.4, CRASH[2]], pushK(f, F(B.crash), 0.003), { fov: 40, roll: 0.04 }) },
  ],
  9: [ // night blue: he sits dazed — what did he forget?
    { f: F(B.why), s: (f) => dolly([CRASH[0] + 2.4, 1.1, CRASH[2] + 2.6], [CRASH[0], 0.75, CRASH[2]], pushK(f, F(B.why), 0.004), { fov: 40 }) },
  ],
  10: [ // the bird lands: tail fanned, slowing down; Abbas watches
    { f: F(B.birds), s: (f) => { const p = birdPos(T(f)); return { pos: [p[0] + 1.6, Math.max(0.9, p[1] + 0.2), p[2] + 4.4], look: [p[0], p[1] + 0.3, p[2]], fov: 42 }; } },
    { f: F(B.tail - 0.8), dur: 24, s: (f) => { const p = birdPos(T(f)); return { pos: N(1.4, 0.8, 3.4), look: [p[0], p[1] + 0.3, p[2]], fov: 38, roll: 0.03 }; } },
  ],
  11: [ // day again: sore back, a tail drawn on paper
    { f: F(B.end), s: (f) => dolly([CRASH[0] + 0.5, 1.15, CRASH[2] + 3.2], [CRASH[0], 0.85, CRASH[2]], pushK(f, F(B.end), 0.003), { fov: 40 }) },
  ],
};

const KICKS: [number, number][] = [[B.crash, 0.8], [B.jump, 0.3]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 10 },
  { f: F(2.4), cInf: 14 },
  { f: F(B.name), cInf: 8, focus: (f) => [CITY[0], 1.4, walkZ(T(f))] },
  { f: F(B.wings), cInf: 10 },
  { f: F(B.hill), cInf: 0 },
  { f: F(12.0), cInf: 6 },
  { f: F(B.flew), cInf: 4, focus: (f) => flightPos(T(f)) },
  { f: F(B.land), cInf: 6, focus: (f) => flightPos(T(f)) },
  { f: F(B.why), cInf: 10 },
  { f: F(B.birds), cInf: 10, focus: (f) => birdPos(T(f)) },
  { f: F(B.end), cInf: 12 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
