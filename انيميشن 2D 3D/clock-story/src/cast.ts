// Clock story cast: lit flat sprites in the 3D world (pool / actor / fx machinery from the bridge engine), with our
// own characters: the messenger from Baghdad, the emperor, the palace guard, courtiers, and the brass automaton riders.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxBurst, fxRing, fxContact, fxShadow, fxRider, fxSpark, fxDrop, fxStars, Outfit, Expr, FrontOpts, SideOpts, INK } from "./toon";
import { FPS, V3, smooth, clamp01, HALL, CLOCK, GATE, walkZ, gateWalkZ, Light } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "night" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];

const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden" | "night", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.25, 0.27, 0.45] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- our cast ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
export const MESSENGER: Outfit = { jacket: "#3f7d4e", pants: "#5a4632", boots: "#6b4a2e", hat: "turban", turban: "#3f7d4e", jewel: "#e3b23c",
  dress: "#e9dcc0", stripes: "#c9b48a", moustache: "#241713", skin: "#a86f48" };
export const EMPEROR: Outfit = { jacket: "#7a2e2e", pants: "#3a2a4f", boots: "#3b2a20", hat: "crown", crownCol: "#d4a23a", dress: "#7a2e2e",
  cape: "#3a2a4f", beard: "#f2ece0", skin: "#eec39e", build: "stout" };
export const GUARD: Outfit = { jacket: "#5c6b3a", pants: "#4a3f30", boots: "#4a3424", hat: "helmet", helmetCol: "#8d8577", plume: "#2f5d8a",
  belt: "#4a3424", shield: "#c9a24a", spear: true, skin: "#d9a57f" };
const COURT: Outfit[] = [
  { jacket: "#2f5d8a", pants: "#3b3f52", boots: "#4a3426", dress: "#2f5d8a", hat: "hair", hair: "#6b4a2e", skin: "#f3cfb0" },
  { jacket: "#8a5a32", pants: "#3b3f52", boots: "#4a3426", dress: "#b88a3a", hat: "bonnet", skin: "#ecd0b6" },
  { jacket: "#6b3a5e", pants: "#3b3f52", boots: "#4a3426", dress: "#6b3a5e", hat: "hair", hair: "#2a201a", moustache: "#2a201a", skin: "#f5c9a0" },
];

const okey = (o: Outfit) => JSON.stringify(o).length + ":" + (o.hat ?? "") + (o.dress ?? "") + (o.jacket ?? "");
const W = (i: number, o: Outfit): Who => ({ i, o, okey: okey(o) + i });
/** front-view character standing at (x, z) facing the camera */
const front = (out: Stage, cam: CamInfo, t: number, who: Who, x: number, z: number, fo: FrontOpts, y = 0, scale = 1, shadow = true) => {
  const p = person(cam, who, x, y, z, { side: false, mirror: false }, { ...fo, blink: fo.blink ?? lidAt(t, who.i) }, {}, scale);
  out.places.push(p);
  if (shadow) blob(out, x, y, z, scale);
};
const sideV = (out: Stage, cam: CamInfo, t: number, who: Who, x: number, z: number, dx: number, dz: number, so: SideOpts, y = 0) => {
  const v = viewOf(cam, x, z, dx, dz);
  const p = person(cam, who, x, y, z, { side: true, mirror: v.mirror }, {}, { ...so, stride: (so.stride ?? 1) * Math.max(0.3, v.fs), blink: lidAt(t, who.i) });
  out.places.push(p);
  blob(out, x, y, z);
};

/** riders: 12 windows round the dial; window k opens at OPEN0 + k * 0.19 s, its rider slides out from RIDE0 + k * 0.15 s */
export const OPEN0 = 22.05, RIDE0 = 24.4;
export const windowPos = (k: number): V3 => {
  const a = Math.PI / 2 - (k / 12) * Math.PI * 2;
  return [CLOCK[0] + 0.78 * Math.cos(a), CLOCK[1] + 2.45 + 0.78 * Math.sin(a), CLOCK[2] + 0.47];
};
export const windowOpen = (t: number, k: number) => smooth((t - (OPEN0 + k * 0.19)) / 0.25);
const riders = (out: Stage, t: number, lightOn: boolean) => {
  for (let k = 0; k < 12; k++) {
    const u = smooth((t - (RIDE0 + k * 0.15)) / 0.45);
    if (u <= 0) continue;
    const [x, y, z] = windowPos(k);
    out.fx.push({ key: `rider|${Math.round(t * 6) % 2}`, cw: 400, ch: 360, draw: (p) => fxRider(p, Math.round(t * 6) % 2), x, y: y - 0.02, z: z + 0.02 + 0.12 * u, w: 0.2, h: 0.18 });
  }
  if (!lightOn) return;
};

const AT = (b: V3, x: number, z: number): [number, number] => [b[0] + x, b[2] + z];

export const stage = (id: number, t: number, cam: CamInfo, light: Light): Stage => {
  LNAME = light;
  findSun(cam, SUN);
  const out: Stage = { places: [], fx: [] };
  const m = W(1, MESSENGER), e = W(2, EMPEROR), g = W(3, GUARD), c0 = W(4, COURT[0]), c1 = W(5, COURT[1]), c2 = W(6, COURT[2]);
  const hall = (expr: { e?: Expr; g?: Expr; c?: Expr; m?: Expr }, mPos: [number, number] | null, mOpts: FrontOpts = {}, guardOpts: FrontOpts = {}) => {
    const [ex, ez] = AT(HALL, 0, -15.6);
    front(out, cam, t, e, ex, ez, { mode: "sit", expr: expr.e ?? "neutral" }, HALL[1] + 0.95);
    const [gx, gz] = AT(HALL, -2.6, -12.4);
    front(out, cam, t, g, gx, gz, { mode: "stand", expr: expr.g ?? "stern", facing: 1, ...guardOpts });
    const cs: [Who, number, number][] = [[c0, -5.4, -7.5], [c1, -6.2, -4.6], [c2, 6.0, -5.2]];
    for (const [w, x, z] of cs) { const [px, pz] = AT(HALL, x, z); front(out, cam, t, w, px, pz, { mode: "stand", expr: expr.c ?? "neutral", facing: x < 0 ? 1 : -1, look: x < 0 ? 1 : -1 }); }
    if (mPos) { const [mx, mz] = AT(HALL, mPos[0], mPos[1]); front(out, cam, t, m, mx, mz, { mode: "stand", expr: expr.m ?? "smile", ...mOpts }); }
  };
  switch (id) {
    case 1: { // desert: walking toward the lens with the box
      const z = walkZ(t);
      front(out, cam, t, m, 0, z, { mode: "stroll", phase: (t * 0.9) % 1, prop: "box", expr: "smile", lift: 40 });
      break;
    }
    case 2: hall({ e: "shock", g: "shock", c: "shock" }, null); break;
    case 3: { // desert side tracking
      const z = walkZ(t);
      sideV(out, cam, t, m, 0, z, 0, 1, { mode: "march", phase: (t * 0.9) % 1, box: true, expr: "smile", stride: 0.75, stomp: 0.7 });
      break;
    }
    case 4: { // Aachen gate
      const z = gateWalkZ(t);
      front(out, cam, t, m, GATE[0] + 0.2, z, { mode: "stand", prop: "box", expr: "relief", lift: 40 });
      break;
    }
    case 5: { // opening the box before the emperor
      const open = smooth((t - 10.36) / 0.6);
      hall({ e: t > 12.6 ? "smile" : "stern", c: "neutral", m: "smile" }, [0.4, -11.2], { prop: ["boxOpen", open], facing: -1, tilt: 6 });
      break;
    }
    case 6: { // the clock appears
      hall({ e: "shock", g: "shock", c: "shock", m: "grin" }, [0.4, -11.2], { facing: 1 });
      const u = clamp01((t - 14.07) / 0.9);
      if (u > 0 && u < 1) for (const [dx, dy] of [[-0.7, 3.3], [0.8, 3.0], [0.1, 3.9], [-0.9, 2.2], [0.95, 2.1]])
        out.fx.push({ key: `spark|${Math.round(u * 8)}`, cw: 256, ch: 256, draw: (p) => fxSpark(p, Math.round(u * 8) / 8), x: CLOCK[0] + dx, y: CLOCK[1] + dy, z: CLOCK[2] + 0.6, w: 0.5, h: 0.5 });
      break;
    }
    case 7: { // cymbal: the ding
      const u = (t - 19.65) / 0.5;
      if (u >= 0 && u < 1) out.fx.push({ key: `ring|${Math.round(u * 10)}`, cw: 512, ch: 512, draw: (p) => fxRing(p, Math.round(u * 10) / 10), x: CLOCK[0], y: CLOCK[1] + 1.3, z: CLOCK[2] + 0.75, w: 0.9, h: 0.9 });
      break;
    }
    case 8: riders(out, t, true); break;
    case 9: case 10: { // the guard and the tiny riders
      riders(out, Math.max(t, 26.5), true);
      const aim = smooth((t - 26.9) / 0.35) * (1 - smooth((t - 31.0) / 0.4));
      const lookE = t > 28.3 && t < 29.9;
      const [gx, gz] = AT(HALL, 3.0, -7.6);
      front(out, cam, t, g, gx, gz, { mode: "stand", expr: lookE ? "nervous" : "shock", facing: lookE ? -1 : 1, look: lookE ? -1 : 1, tilt: 6 * aim });
      if (id === 9 && t > 30.0 && t < 31.0) out.fx.push({ key: "stars|" + Math.round(t * 10) % 3, cw: 256, ch: 256, draw: (p) => fxStars(p, (t * 3) % 1), x: gx, y: 2.3, z: gz + 0.1, w: 0.8, h: 0.8 });
      break;
    }
    case 11: case 12: case 14: break; // inside the clock: drops are world objects
    case 13: hall({ e: "grin", g: "relief", c: "grin", m: "grin" }, [-1.4, -8.6], {}); break;
  }
  return out;
};
export { FPS };
