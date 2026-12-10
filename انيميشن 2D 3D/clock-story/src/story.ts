// "ساعة هارون الرشيد": timeline of our 47.8 s short. Shots are timed to the voice words (work/clock/words.json);
// camera grammar from the engine: smootherstep glides 18-40 f, every hold creeps in, cuts on place changes.
export const FPS = 30;
export const TOTAL = 1434;
export const D0 = 0; // ground height (build.ts helpers read it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------- places (each is its own island; fog hides the others) ----------------
export const DESERT: V3 = [0, 0, 0];
export const GATE: V3 = [600, 0, 0];
export const HALL: V3 = [-600, 0, 0];
export const INS: V3 = [0, 0, 600];
/** the clock stands right of the throne; its cabinet front is at z + 0.45 */
export const CLOCK: V3 = [HALL[0] + 4.2, 0, HALL[2] - 9.5];

/** the messenger walking toward +z on the desert road (1 m/s) */
export const walkZ = (t: number) => -6 + 1.0 * t;
export const gateWalkZ = (_t: number) => GATE[2] - 8.5;

// ---------------- the clock's own physics ----------------
/** ball: leaves its window at 17.6 s, rolls down the chute, drops onto the cymbal at 19.65 s, then rests */
export const BALL_T0 = 17.6, BALL_HIT = 19.65;
export const ballPos = (t: number): V3 => {
  const a: V3 = [-0.62, 1.78, 0.62], b: V3 = [-0.06, 1.6, 0.74], c: V3 = [0, 1.36, 0.75];
  let p: V3;
  if (t < BALL_T0) p = a;
  else if (t < BALL_HIT - 0.32) { const u = smooth((t - BALL_T0) / (BALL_HIT - 0.32 - BALL_T0)); p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  else if (t < BALL_HIT) { const u = (t - (BALL_HIT - 0.32)) / 0.32; p = [b[0] + (c[0] - b[0]) * u, b[1] + (c[1] - b[1]) * u * u, b[2] + (c[2] - b[2]) * u]; }
  else { const k = t - BALL_HIT; p = [c[0] + 0.05 * Math.min(k, 0.4), c[1] + 0.06 * Math.abs(Math.sin(k * 9)) * Math.exp(-k * 6), c[2]]; }
  return [CLOCK[0] + p[0], CLOCK[1] + p[1], CLOCK[2] + p[2]];
};
/** cymbal wobble after the hit */
export const cymbalTilt = (t: number) => (t < BALL_HIT ? 0 : 0.12 * Math.sin((t - BALL_HIT) * 28) * Math.exp(-(t - BALL_HIT) * 4));

/** inside the clock (INS): water drops (landing times), the lower vessel level, the float, the lever and the ball */
export const SPOUT_Y = 4.5;
export const DROPS: { land: number; fall: number }[] = [
  { land: 34.62, fall: 0.55 }, { land: 36.45, fall: 0.55 }, { land: 37.55, fall: 0.55 }, { land: 47.43, fall: 0.8 },
];
export const levelAt = (t: number) => 1.25 + 1.15 * smooth((t - 38.9) / 0.95) - (t > 45 ? 1.0 : 0);
export const dropY = (t: number, d: { land: number; fall: number }) => {
  const u = (t - (d.land - d.fall)) / d.fall;
  if (u < -0.6) return null;
  if (u < 0) return { y: SPOUT_Y - 0.02 + 0.02 * u, grow: 1 + u / 0.6 }; // swelling at the spout tip
  if (u > 1) return null;
  return { y: SPOUT_Y - (SPOUT_Y - levelAt(d.land)) * u * u, grow: 1 };
};
export const leverAt = (t: number) => smooth((t - 40.0) / 0.55); // 0 rest .. 1 tipped
export const ballRoll = (t: number) => smooth((t - 40.55) / 0.7);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Place = "desert" | "gate" | "hall" | "inside";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 108, light: "day", place: "desert", sunAz: 120, sunEl: 40 },
  { id: 2, a: 108, b: 190, light: "day", place: "hall" },
  { id: 3, a: 190, b: 255, light: "day", place: "desert", sunAz: 140, sunEl: 40 },
  { id: 4, a: 255, b: 300, light: "day", place: "gate", sunAz: 110 },
  { id: 5, a: 300, b: 420, light: "day", place: "hall" },
  { id: 6, a: 420, b: 490, light: "day", place: "hall" },
  { id: 7, a: 490, b: 610, light: "day", place: "hall", sunAz: 120 },
  { id: 8, a: 610, b: 790, light: "day", place: "hall", sunAz: 120 },
  { id: 9, a: 790, b: 954, light: "day", place: "hall" },
  { id: 10, a: 954, b: 1010, light: "night", place: "hall", sunAz: 120 },
  { id: 11, a: 1010, b: 1150, light: "night", place: "inside", sunAz: 110 },
  { id: 12, a: 1150, b: 1280, light: "night", place: "inside", sunAz: 110 },
  { id: 13, a: 1280, b: 1398, light: "day", place: "hall" },
  { id: 14, a: 1398, b: TOTAL, light: "day", place: "inside", sunAz: 110 },
];
/** crossfades at place / time changes (the 9 -> 10 one is the turn to night blue) */
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 10: 12, 11: 8, 13: 10 };
export const FLASH_AT = 108;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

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
const H = (x: number, y: number, z: number) => add(HALL, x, y, z);
const C = (x: number, y: number, z: number) => add(CLOCK, x, y, z);
const I = (x: number, y: number, z: number) => add(INS, x, y, z);

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => { const z = walkZ(T(f)); return dolly([0.55, 1.3, z + 2.3], [0, 1.12, z], pushK(f, 0, 0.002), { fov: 36 }); } },
    { f: 42, dur: 40, s: (f) => { const z = walkZ(T(f)); return dolly([1.4, 1.85, z + 5.6], [0, 1.45, z - 1.2], pushK(f, 42, 0.0015), { fov: 42, roll: -0.03 }); } },
  ],
  2: [
    { f: 108, s: (f) => dolly(H(3.2, 1.35, 3.5), H(0, 2.3, -14), pushK(f, 108, 0.0035), { fov: 46 }) },
    { f: 150, dur: 30, s: (f) => dolly(H(2.4, 1.5, 0.5), H(0, 2.0, -14), pushK(f, 150, 0.0025), { fov: 44, roll: 0.035 }) },
  ],
  3: [
    { f: 186, s: (f) => { const z = walkZ(T(f)); return dolly([5.2, 1.45, z + 0.8], [0, 1.25, z + 0.2], pushK(f, 186, 0.0018), { fov: 40 }); } },
  ],
  4: [
    { f: 251, s: (f) => dolly(add(GATE, 2.0, 1.3, -3.6), add(GATE, 0.1, 2.0, -12), pushK(f, 251, 0.0015), { fov: 44 }) },
    { f: 262, dur: 36, s: (f) => dolly(add(GATE, 2.6, 2.6, -2.8), add(GATE, 0, 3.6, -14), pushK(f, 262, 0.0015), { fov: 46 }) },
  ],
  5: [
    { f: 300, s: (f) => dolly(H(-2.6, 1.9, -4.0), H(0.4, 1.45, -12.8), pushK(f, 300, 0.0022), { fov: 42 }) },
    { f: 362, dur: 30, s: (f) => dolly(H(-1.6, 1.85, -6.6), H(0.25, 1.4, -13.2), pushK(f, 362, 0.002), { fov: 40, roll: -0.03 }) },
  ],
  6: [
    { f: 420, s: (f) => dolly(H(0.9, 2.1, -2.6), C(0, 2.3, 0), pushK(f, 420, 0.004), { fov: 42 }) },
  ],
  7: [
    { f: 490, s: (f) => dolly(C(1.3, 1.5, 3.4), C(-0.15, 1.55, 0.7), pushK(f, 490, 0.0025), { fov: 36 }) },
    { f: 570, dur: 22, s: (f) => dolly(C(1.0, 1.42, 2.8), C(-0.1, 1.45, 0.7), pushK(f, 570, 0.003), { fov: 36, roll: 0.035 }) },
  ],
  8: [
    { f: 610, s: (f) => dolly(C(0.25, 2.55, 3.6), C(0, 2.45, 0.45), pushK(f, 610, 0.0018), { fov: 40 }) },
    { f: 725, dur: 30, s: (f) => dolly(C(0.9, 2.3, 2.8), C(0, 2.35, 0.45), pushK(f, 725, 0.0015), { fov: 40, roll: -0.03 }) },
  ],
  9: [
    { f: 790, s: (f) => dolly(C(-3.0, 1.7, 6.2), C(-0.7, 1.75, 0.9), pushK(f, 790, 0.0022), { fov: 42 }) },
    { f: 850, dur: 24, s: (f) => dolly(C(-2.6, 1.65, 4.6), C(-1.0, 1.7, 1.4), pushK(f, 850, 0.002), { fov: 40, roll: 0.04 }) },
    { f: 900, dur: 22, s: (f) => dolly(C(-2.6, 1.65, 4.6), C(-1.0, 1.7, 1.4), pushK(f, 850, 0.002), { fov: 40, roll: -0.03 }) },
  ],
  10: [
    { f: 948, s: (f) => dolly(C(0.2, 2.45, 3.4), C(0, 2.45, 0.45), pushK(f, 948, 0.006), { fov: 40 }) },
  ],
  11: [
    { f: 1004, s: (f) => dolly(I(1.5, 3.6, 9.5), I(0, 3.4, 0), pushK(f, 1004, 0.0018), { fov: 40 }) },
    { f: 1085, dur: 26, s: (f) => dolly(I(0.6, 2.9, 5.4), I(0, 2.4, 0), pushK(f, 1085, 0.0018), { fov: 40, roll: 0.03 }) },
  ],
  12: [
    { f: 1150, s: (f) => dolly(I(1.0, 2.8, 7.0), I(0.2, 2.3, 0), pushK(f, 1150, 0.0018), { fov: 44 }) },
    { f: 1192, dur: 22, s: (f) => dolly(I(3.4, 4.8, 7.4), I(2.6, 4.4, 0), pushK(f, 1192, 0.0018), { fov: 44, roll: -0.03 }) },
  ],
  13: [
    { f: 1275, s: (f) => dolly(H(-1.2, 1.7, -1.8), H(1.6, 1.8, -11.5), pushK(f, 1275, 0.0022), { fov: 46 }) },
    { f: 1340, dur: 30, s: (f) => dolly(H(-0.4, 1.8, -4.4), H(1.8, 1.9, -12.0), pushK(f, 1340, 0.002), { fov: 44, roll: 0.03 }) },
  ],
  14: [
    { f: 1398, s: (f) => dolly(I(0.5, 2.7, 5.2), I(0, 2.5, 0), pushK(f, 1398, 0.003), { fov: 46 }) },
  ],
};

const KICKS: [number, number][] = [[BALL_HIT, 0.7], [14.07, 0.4]];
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
  { f: 0, cInf: 13, focus: (f) => [0, 1.15, walkZ(T(f))] },
  { f: 42, dur: 40, cInf: 8, focus: (f) => [0, 1.5, walkZ(T(f))] },
  { f: 108, cInf: 0 },
  { f: 190, cInf: 6, focus: (f) => [0, 1.3, walkZ(T(f))] },
  { f: 255, cInf: 0 },
  { f: 300, cInf: 8 },
  { f: 420, cInf: 0 },
  { f: 490, cInf: 14 },
  { f: 610, cInf: 8 },
  { f: 790, cInf: 10 },
  { f: 954, cInf: 6 },
  { f: 1010, cInf: 10 },
  { f: 1150, cInf: 4 },
  { f: 1280, cInf: 0 },
  { f: 1398, cInf: 14 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
