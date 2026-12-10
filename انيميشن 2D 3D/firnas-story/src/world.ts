// The Ibn Firnas story's world as one three.js scene: four islands (a Cordoba street, his workshop, the hill outside the
// city with the crowd, and a small night field for the bird), sky / sun / fog from the bridge engine, and the cast. update(id, f, camera) poses everything for shot `id` at frame f (a pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, rng, jit, stoneHD, grassHD, beam, cloudHD, cobbleHD, roofHD } from "./paint";
import { INK } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, CITY, WORK, HILL, NIGHT, HILLC, HILLR, camAt, V3, ShotDef } from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- painted textures (our own) ----------------
/** Cordoba facade (6 x 8 m tile): whitewash, ochre plinth, a horseshoe-arch door with a blue band, two latticed windows */
const facadeTex = () => ctex("andalusFacade", 768, 1024, (g, r) => {
  g.fillStyle = "#f6efe2"; g.fillRect(0, 0, 768, 1024);
  for (let i = 0; i < 160; i++) { g.fillStyle = jit(r, "#efe5d2", 0.05); g.fillRect(r() * 768, r() * 1024, 20 + r() * 50, 4 + r() * 8); }
  g.fillStyle = "#e2b878"; g.fillRect(0, 900, 768, 124);
  const door = (cx: number) => {
    const w = 150, top = 560, bot = 1024;
    g.fillStyle = "#2f6f8a"; g.beginPath(); g.moveTo(cx - w / 2 - 22, bot); g.lineTo(cx - w / 2 - 22, top); g.arc(cx, top, w / 2 + 22, Math.PI * 1.0 - 0.35, 0.35); g.lineTo(cx + w / 2 + 22, bot); g.closePath(); g.fill();
    g.fillStyle = "#6b4426"; g.beginPath(); g.moveTo(cx - w / 2, bot); g.lineTo(cx - w / 2, top); g.arc(cx, top, w / 2, Math.PI - 0.35, 0.35); g.lineTo(cx + w / 2, bot); g.closePath(); g.fill();
    g.strokeStyle = "#4a2e18"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, top - 70); g.lineTo(cx, bot); g.stroke();
    g.fillStyle = "#d9a640"; g.beginPath(); g.arc(cx + 30, 820, 9, 0, 7); g.fill();
  };
  door(260);
  for (const cx of [560]) {
    g.fillStyle = "#2f6f8a"; g.fillRect(cx - 70, 300, 140, 200);
    g.fillStyle = "#8a5a34"; g.fillRect(cx - 58, 312, 116, 176);
    g.strokeStyle = "#5a381e"; g.lineWidth = 5;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(cx - 58 + k * 23, 312); g.lineTo(cx - 58 + k * 23 + 60, 488); g.stroke(); g.beginPath(); g.moveTo(cx + 58 - k * 23, 312); g.lineTo(cx + 58 - k * 23 - 60, 488); g.stroke(); }
  }
  g.fillStyle = "#b5543a"; g.fillRect(0, 0, 768, 26);
});
/** workshop wall: warm plaster, a timber rail, a small arched window */
const workWallTex = () => ctex("workWall", 768, 538, (g, r) => {
  g.fillStyle = "#e8d3ac"; g.fillRect(0, 0, 768, 538);
  for (let i = 0; i < 120; i++) { g.fillStyle = jit(r, "#e0c79c", 0.06); g.fillRect(r() * 768, r() * 538, 30 + r() * 60, 6 + r() * 10); }
  g.fillStyle = "#6b4426"; g.fillRect(0, 400, 768, 18);
  g.fillStyle = "#8a6a44"; g.beginPath(); g.moveTo(330, 260); g.lineTo(330, 140); g.arc(384, 140, 54, Math.PI, 0); g.lineTo(438, 260); g.closePath(); g.fill();
  g.fillStyle = "#cfe6ff"; g.beginPath(); g.moveTo(342, 250); g.lineTo(342, 142); g.arc(384, 142, 42, Math.PI, 0); g.lineTo(426, 250); g.closePath(); g.fill();
});
const woodDark = () => ctex("woodDark", 512, 512, (g, r) => {
  g.fillStyle = "#6b4426"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.strokeStyle = jit(r, "#5a381e", 0.1); g.lineWidth = 2 + r() * 3; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + 4); g.stroke(); }
  g.strokeStyle = "#2e1c10"; g.lineWidth = 5; for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
});

// ---------------- geometry helpers ----------------
const plane = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  return g;
};
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const box = (b: Batch, m: THREE.Material, o: V3, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) =>
  b.add(boxGeo(V(o[0] + x0, o[1] + y0, o[2] + z0), V(o[0] + x1, o[1] + y1, o[2] + z1), tile, true), m);
const cyl = (b: Batch, m: THREE.Material, o: V3, x: number, y0: number, z: number, r0: number, r1: number, h: number, n = 20) => {
  const g = new THREE.CylinderGeometry(r1, r0, h, n); b.add(g, m, at(o[0] + x, o[1] + y0 + h / 2, o[2] + z));
};
const sun = (b: Batch, m: THREE.Material, o: V3, x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1, half = false) => {
  const g = half ? new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.SphereGeometry(r, 24, 16);
  g.scale(sx, sy, sz); b.add(g, m, at(o[0] + x, o[1] + y, o[2] + z));
};
type Mats = Record<string, THREE.Material>;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<"day" | "golden" | "night", THREE.Texture[]>;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root, M: Mats = {};
    // ---- sky + light (as the bridge engine) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)) };
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.facade = lam("andalusFacade", () => ({ map: facadeTex() }));
    M.plaster = lam("plaster", () => ({ color: "#f4ecdc" }));
    M.ochre = lam("ochre", () => ({ color: "#e2b878" }));
    M.roofR = lam("roofR", () => ({ map: roofHD("#b5543a") }));
    M.trunk = lam("trunk", () => ({ color: "#8a6440" }));
    M.palm = lam("palm", () => ({ color: "#4f9a46" }));
    M.palm2 = lam("palm2", () => ({ color: "#3f8a3e" }));
    M.olive = lam("olive", () => ({ color: "#7d9a52" }));
    M.olive2 = lam("olive2", () => ({ color: "#6a8a48" }));
    M.pot = lam("pot", () => ({ color: "#c0643a" }));
    M.flowers = lam("flowers", () => ({ color: "#e0457b" }));
    M.wood = lam("wood", () => ({ map: beam() }));
    M.woodDark = lam("woodDark", () => ({ map: woodDark() }));
    M.wallIn = lam("workWall", () => ({ map: workWallTex() }));
    M.feather = lam("featherPile", () => ({ color: "#f1e6cf" }));
    M.jar = lam("jar", () => ({ color: "#2f6f8a" }));
    M.jar2 = lam("jar2", () => ({ color: "#d9a640" }));
    M.stoneW = lam("cityWall", () => ({ map: stoneHD("cityWall", ["#d9c49a", "#cfb98e", "#e3cfa6", "#c6ae80"], "#a8916a") }));
    M.water = twoTone(new THREE.MeshPhongMaterial({ color: "#4f9fd8", specular: "#ffffff", shininess: 60 }), 0.4);
    M.dark = lam("darkRecess", () => ({ color: "#3a2a30" }));

    const b = new Batch(), walls = new Batch();
    this.buildCity(b, M);
    this.buildWork(b, walls, M);
    this.buildHill(b, M);
    this.buildNight(b, M);
    b.build(R);
    walls.build(R, false);
  }

  private palm(b: Batch, M: Mats, o: V3, x: number, z: number, h: number, lean: number) {
    let px = x, py = 0;
    for (let k = 0; k < 6; k++) { const seg = h / 6, nx = px + lean * seg * 0.25 * (k / 6); b.add(new THREE.CylinderGeometry(0.16 - k * 0.012, 0.2 - k * 0.012, seg, 8), M.trunk, at(o[0] + (px + nx) / 2, o[1] + py + seg / 2, o[2] + z)); px = nx; py += seg; }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, g = new THREE.SphereGeometry(1, 12, 6); g.scale(1.7, 0.09, 0.32); g.translate(1.5, 0, 0);
      g.rotateZ(-0.5 - 0.15 * (k % 2)); g.rotateY(a);
      b.add(g, k % 2 ? M.palm : M.palm2, at(o[0] + px, o[1] + py, o[2] + z));
    }
    sun(b, M.trunk, o, px, py - 0.15, z, 0.32);
  }
  private olive(b: Batch, M: Mats, o: V3, x: number, z: number, s: number, k: number) {
    cyl(b, M.trunk, o, x, 0, z, 0.22 * s, 0.16 * s, 1.6 * s, 8);
    sun(b, k % 2 ? M.olive : M.olive2, o, x, 2.2 * s, z, 1.3 * s, 1.2, 0.8, 1.1);
    sun(b, k % 2 ? M.olive2 : M.olive, o, x + 0.6 * s, 1.9 * s, z + 0.3 * s, 0.9 * s, 1.1, 0.8, 1);
  }
  /** Cordoba house: whitewashed box with a painted facade on the street side, tiled roof lip */
  private house(b: Batch, M: Mats, o: V3, x: number, z: number, w: number, d: number, h: number, side: number) {
    box(b, M.plaster, o, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
    const fx = side < 0 ? x + w / 2 + 0.01 : x - w / 2 - 0.01, g = new THREE.PlaneGeometry(d, h);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (d / 6));
    g.rotateY(side < 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(o[0] + fx, o[1] + h / 2, o[2] + z);
    b.add(g, M.facade);
    box(b, M.roofR, o, x - w / 2 - 0.3, h, z - d / 2 - 0.3, x + w / 2 + 0.3, h + 0.35, z + d / 2 + 0.3, 2);
  }

  private buildCity(b: Batch, M: Mats) {
    const o = CITY, r = rng(21);
    b.add(plane(o[0] - 300, o[0] + 300, o[2] - 300, o[2] + 200, 0, 120, 100), M.grass);
    b.add(plane(o[0] - 2.4, o[0] + 2.4, o[2] - 60, o[2] + 14, 0.01, 2, 30), M.cobble);
    for (const side of [-1, 1]) {
      let z = 12;
      while (z > -56) {
        const d = 5 + r() * 3, h = 5.5 + r() * 3, w = 7;
        this.house(b, M, o, side * (2.4 + w / 2 + 0.05), z - d / 2, w, d, h, side);
        z -= d + 0.05;
      }
      for (let k = 0; k < 7; k++) { const z2 = 6 - k * 9 + r() * 2; cyl(b, M.pot, o, side * 2.0, 0, z2, 0.28, 0.22, 0.5, 12); sun(b, k % 2 ? M.flowers : M.olive, o, side * 2.0, 0.65, z2, 0.32); }
    }
    // the city wall and its gate closing the street, palms peeking over the roofs
    box(b, M.stoneW, o, -30, 0, -61, -2.6, 9, -58, 4); box(b, M.stoneW, o, 2.6, 0, -61, 30, 9, -58, 4);
    box(b, M.stoneW, o, -2.6, 6, -61, 2.6, 9, -58, 4); box(b, M.dark, o, -2.6, 0, -60.9, 2.6, 6, -60.8);
    for (const [x, z, h] of [[-12, -20, 11], [13, -34, 12], [-14, -48, 10], [12, -8, 10.5]] as const) this.palm(b, M, o, x, z, h, x < 0 ? 1 : -1);
  }

  private buildWork(b: Batch, walls: Batch, M: Mats) {
    const o = WORK;
    b.add(plane(o[0] - 60, o[0] + 60, o[2] - 60, o[2] + 60, 0, 30, 30), M.grass);
    b.add(plane(o[0] - 4.5, o[0] + 4.5, o[2] - 5.5, o[2] + 4, 0.01, 3, 3), M.woodDark);
    const wq = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(len, 4.2);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 6));
      g.translate(0, 2.1, 0); g.rotateY(Math.atan2(-(z1 - z0), x1 - x0)); g.translate(o[0] + (x0 + x1) / 2, 0, o[2] + (z0 + z1) / 2);
      walls.add(g, M.wallIn);
    };
    wq(-4.5, -5.5, 4.5, -5.5); wq(-4.5, 4, -4.5, -5.5); wq(4.5, -5.5, 4.5, 4);
    for (let x = -4.5; x <= 4.5; x += 1.5) box(b, M.wood, o, x - 0.1, 4.0, -5.5, x + 0.1, 4.2, 4);
    // work table with a heap of feathers and a wing frame, shelves with jars
    box(b, M.wood, o, -3.6, 0.85, -4.6, -1.4, 0.95, -3.4); for (const [x, z] of [[-3.5, -4.5], [-1.5, -4.5], [-3.5, -3.5], [-1.5, -3.5]]) box(b, M.woodDark, o, x - 0.05, 0, z - 0.05, x + 0.05, 0.85, z + 0.05);
    const r = rng(5); for (let k = 0; k < 14; k++) sun(b, M.feather, o, -3.2 + r() * 1.5, 1.0, -4.4 + r() * 0.9, 0.12, 1.6, 0.4, 0.6);
    box(b, M.woodDark, o, 1.6, 0.0, -5.45, 4.2, 0.08, -4.9); for (const y of [0.9, 1.7, 2.5]) box(b, M.wood, o, 1.6, y, -5.45, 4.2, y + 0.06, -4.9);
    for (let k = 0; k < 9; k++) { const y = [0.96, 1.76, 2.56][k % 3], x = 1.85 + (k % 4) * 0.62; cyl(b, k % 2 ? M.jar : M.jar2, o, x, y, -5.2, 0.15, 0.12, 0.34, 12); }
  }

  private buildHill(b: Batch, M: Mats) {
    const o = HILL, r = rng(9);
    b.add(plane(o[0] - 400, o[0] + 400, o[2] - 400, o[2] + 300, 0, 160, 140), M.grass);
    const g = new THREE.SphereGeometry(1, 64, 32); g.scale(HILLR[0], HILLR[1], HILLR[2]);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 24, uv.getY(i) * 12);
    b.add(g, M.grass, at(HILLC[0], HILLC[1], HILLC[2]));
    for (let k = 0; k < 16; k++) { const a = r() * Math.PI * 2, d = 28 + r() * 40; const x = Math.cos(a) * d, z = -36 + Math.sin(a) * d; if (z > -6 && Math.abs(x) < 12) continue; this.olive(b, M, o, x, z, 1 + r() * 0.6, k); }
    for (const [x, z] of [[-9, 6], [8, -3], [-11, -10], [12, 12]] as const) this.olive(b, M, o, x, z, 1.1, x > 0 ? 1 : 0);
    // Cordoba on the plain: whitewashed houses, the city wall, the river and its arched bridge (to the west and south)
    for (let i = 0; i < 26; i++) {
      const x = -70 - r() * 60, z = -60 + i * 6 + r() * 3, w = 5 + r() * 5, h = 4 + r() * 5;
      box(b, i % 3 ? M.plaster : M.ochre, o, x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2);
      box(b, M.roofR, o, x - w / 2 - 0.2, h, z - w / 2 - 0.2, x + w / 2 + 0.2, h + 0.3, z + w / 2 + 0.2, 2);
    }
    box(b, M.stoneW, o, -66, 0, -70, -64, 8, 100, 4);
    b.add(plane(o[0] - 400, o[0] + 400, o[2] + 70, o[2] + 92, 0.03, 40, 2), M.water);
    for (let k = 0; k < 9; k++) { const x = -40 + k * 9; box(b, M.stoneW, o, x, 0, 70, x + 2.4, 4.5, 92, 2); }
    box(b, M.stoneW, o, -40, 4.5, 79, 42, 5.6, 83, 4);
  }

  private buildNight(b: Batch, M: Mats) {
    const o = NIGHT, r = rng(13);
    b.add(plane(o[0] - 200, o[0] + 200, o[2] - 200, o[2] + 200, 0, 80, 80), M.grass);
    for (let k = 0; k < 10; k++) { const a = r() * Math.PI * 2, d = 9 + r() * 25; this.olive(b, M, o, Math.cos(a) * d, -Math.abs(Math.sin(a) * d) - 4, 1 + r() * 0.5, k); }
    for (let x = -14; x < 14; x += 1.1) box(b, M.stoneW, o, x, 0, -7.4, x + 1.0, 0.7 + 0.15 * ((x * 7) % 2), -6.8, 2);
  }

  /** camera-relative sun, frozen per shot */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.3 + 6, 8, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 420; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    this.clouds.forEach((m, i) => {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60, w = 130 + (i % 4) * 30;
      m.position.set(cam.position.x + Math.cos(a) * d, 120 + (i % 4) * 38, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    });
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir }, s.light);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
