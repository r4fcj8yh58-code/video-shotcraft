// The clock story's world as one three.js scene: four islands (desert road, the Aachen gate, the palace hall with the
// brass water clock, and the clock's insides blown up to room size), sky / sun / fog from the bridge engine, and the
// cast. update(id, f, camera) poses everything for shot `id` at frame f (a pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { rep, ctex, rng, jit, stoneHD, grassHD, beam, cloudHD, cobbleHD, roofHD } from "./paint";
import { Pen, fxRing, fxDrop, INK } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, windowPos, windowOpen } from "./cast";
import {
  FPS, SHOTS, DESERT, GATE, HALL, INS, CLOCK, camAt, V3, ShotDef, ballPos, cymbalTilt, DROPS, dropY, levelAt, leverAt, ballRoll, SPOUT_Y, smooth,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- painted textures (our own) ----------------
const sandTex = () => ctex("sand", 1024, 1024, (g, r) => {
  g.fillStyle = "#e7c88f"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = jit(r, i % 3 ? "#dcb97c" : "#efd6a4", 0.06); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 8 + r() * 40, 3 + r() * 10, 0, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(150,110,60,0.25)"; g.lineWidth = 3;
  for (let i = 0; i < 40; i++) { const y = r() * 1024; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + 10 * Math.sin(x / 90 + i)); g.stroke(); }
});
const roadTex = () => ctex("road", 512, 512, (g, r) => {
  g.fillStyle = "#d8b57e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = jit(r, "#b89462", 0.08); g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, 7); g.fill(); }
});
/** palace wall: warm ashlar with tall arched windows (pale blue glass, lead lines) every 6 m (texture = 12 x 10 m) */
const hallWallTex = () => ctex("hallWall", 1024, 853, (g, r) => {
  g.fillStyle = "#d9c7a6"; g.fillRect(0, 0, 1024, 853);
  const bh = 853 / 16;
  for (let row = 0; row < 16; row++) for (let x = (row % 2) * -40; x < 1024; x += 80) {
    g.fillStyle = jit(r, "#d6c3a0", 0.05); g.fillRect(x + 2, row * bh + 2, 76, bh - 4);
  }
  g.strokeStyle = "#a89476"; g.lineWidth = 3;
  for (let row = 0; row <= 16; row++) { g.beginPath(); g.moveTo(0, row * bh); g.lineTo(1024, row * bh); g.stroke(); }
  for (const cx of [256, 768]) {
    const w = 120, top = 170, bot = 560;
    g.fillStyle = "#8a7558"; g.beginPath(); g.moveTo(cx - w / 2 - 18, bot + 18); g.lineTo(cx - w / 2 - 18, top + 40); g.arc(cx, top + 40, w / 2 + 18, Math.PI, 0); g.lineTo(cx + w / 2 + 18, bot + 18); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, "#cfe6ff"); gr.addColorStop(1, "#8fb8e6");
    g.fillStyle = gr; g.beginPath(); g.moveTo(cx - w / 2, bot); g.lineTo(cx - w / 2, top + 40); g.arc(cx, top + 40, w / 2, Math.PI, 0); g.lineTo(cx + w / 2, bot); g.closePath(); g.fill();
    g.strokeStyle = "#3a3040"; g.lineWidth = 5;
    for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(cx - w / 2 + (k * w) / 3, top + 20); g.lineTo(cx - w / 2 + (k * w) / 3, bot); g.stroke(); }
    for (let y = top + 90; y < bot; y += 70) { g.beginPath(); g.moveTo(cx - w / 2, y); g.lineTo(cx + w / 2, y); g.stroke(); }
  }
  g.fillStyle = "#7a2e2e"; g.fillRect(0, 760, 1024, 40); g.fillStyle = "#d4a23a"; g.fillRect(0, 770, 1024, 8);
});
const carpetTex = () => ctex("carpet", 256, 1024, (g, r) => {
  g.fillStyle = "#8f2a2a"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#d4a23a"; g.fillRect(0, 0, 22, 1024); g.fillRect(234, 0, 22, 1024);
  g.fillStyle = "#3a2a4f"; g.fillRect(26, 0, 8, 1024); g.fillRect(222, 0, 8, 1024);
  for (let y = 60; y < 1024; y += 160) { g.fillStyle = "#d4a23a"; g.beginPath(); g.moveTo(128, y - 40); g.lineTo(168, y); g.lineTo(128, y + 40); g.lineTo(88, y); g.closePath(); g.fill(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = jit(r, "#8f2a2a", 0.06); g.fillRect(40 + r() * 176, r() * 1024, 3, 6); }
});
const bannerTex = () => ctex("banner", 256, 640, (g) => {
  g.fillStyle = "#7a2e2e"; g.fillRect(0, 0, 256, 580);
  g.beginPath(); g.moveTo(0, 580); g.lineTo(128, 640); g.lineTo(256, 580); g.fill();
  g.fillStyle = "#d4a23a"; g.fillRect(0, 0, 256, 28); g.fillRect(14, 40, 10, 520); g.fillRect(232, 40, 10, 520);
  g.beginPath(); g.arc(128, 260, 70, 0, 7); g.fill();
  g.fillStyle = "#7a2e2e"; g.beginPath(); g.arc(128, 260, 48, 0, 7); g.fill();
  g.fillStyle = "#d4a23a"; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.arc(128 + 30 * Math.cos(a), 260 + 30 * Math.sin(a), 9, 0, 7); g.fill(); }
});
/** clock dial: cream enamel, 12 gold dots, a blue ring, an eight-point star (no numerals) */
const dialTex = () => ctex("dial", 512, 512, (g) => {
  g.fillStyle = "#f4ead2"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = "#2f5d8a"; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 200, 0, 7); g.stroke();
  g.fillStyle = "#d4a23a";
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.beginPath(); g.arc(256 + 200 * Math.cos(a), 256 + 200 * Math.sin(a), 16, 0, 7); g.fill(); }
  g.beginPath();
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? 50 : 120; g.lineTo(256 + rr * Math.cos(a), 256 + rr * Math.sin(a)); }
  g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 248, 0, 7); g.stroke();
});
/** brass plate with rivets and engraved lines (inside of the clock) */
const brassTex = () => ctex("brassPlate", 512, 512, (g, r) => {
  g.fillStyle = "#b8893a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) { g.fillStyle = jit(r, "#c99a46", 0.06); g.fillRect(r() * 512, r() * 512, 60 + r() * 80, 2); }
  g.strokeStyle = "#7d5a22"; g.lineWidth = 6; g.strokeRect(8, 8, 496, 496); g.strokeRect(40, 40, 432, 432);
  g.fillStyle = "#6b4a1a"; for (const x of [24, 488]) for (let y = 24; y < 512; y += 58) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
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
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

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
  private doors: THREE.Object3D[] = [];
  private ball: THREE.Mesh; private cymbal: THREE.Mesh; private hands: THREE.Object3D[] = [];
  private drops: THREE.Mesh[] = []; private water: THREE.Mesh; private float: THREE.Group; private lever: THREE.Group; private iball: THREE.Mesh;
  private gears: THREE.Mesh[] = [];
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
    void discTex;

    // ---- materials ----
    M.sand = lam("sand", () => ({ map: rep(sandTex(), 1, 1) }));
    M.road = lam("road", () => ({ map: rep(roadTex(), 1, 1) }));
    M.plaster = lam("plaster", () => ({ color: "#efdcb8" }));
    M.plaster2 = lam("plaster2", () => ({ color: "#e4c99a" }));
    M.domeT = lam("domeT", () => ({ color: "#2f9a9a" }));
    M.domeG = lam("domeG", () => ({ color: "#d9a640" }));
    M.trunk = lam("trunk", () => ({ color: "#8a6440" }));
    M.palm = lam("palm", () => ({ color: "#4f9a46" }));
    M.palm2 = lam("palm2", () => ({ color: "#3f8a3e" }));
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.gateStone = lam("gateStone", () => ({ map: stoneHD("gateStone", ["#bdb6a6", "#b3ab9a", "#c7c0b0", "#aaa290"], "#8a8274") }));
    M.roofR = lam("roofR", () => ({ map: roofHD("#b5543a") }));
    M.leaf = lam("leaf", () => ({ color: "#5aa346" }));
    M.leaf2 = lam("leaf2", () => ({ color: "#468c3c" }));
    M.floor = lam("hallFloor", () => ({ map: stoneHD("hallFloor", ["#d8ccb4", "#cfc2a8", "#e0d5bf", "#c6b89c"], "#9c8e74") }));
    M.wall = lam("hallWall", () => ({ map: hallWallTex() }));
    M.column = lam("column", () => ({ color: "#e3d4b6" }));
    M.carpet = lam("carpet", () => ({ map: carpetTex() }));
    M.banner = lam("banner", () => ({ map: bannerTex(), side: THREE.DoubleSide }));
    M.wood = lam("wood", () => ({ map: beam() }));
    M.woodDark = lam("woodDark", () => ({ map: woodDark() }));
    M.red = lam("velvet", () => ({ color: "#8f2a2a" }));
    M.brass = twoTone(new THREE.MeshPhongMaterial({ color: "#d1a043", specular: "#fff0b0", shininess: 50 }), 0.2);
    M.brassDark = twoTone(new THREE.MeshPhongMaterial({ color: "#9a6f2a", specular: "#c8a060", shininess: 40 }), 0.2);
    M.dial = lam("dial", () => ({ map: dialTex() }));
    M.dark = lam("darkRecess", () => ({ color: "#2a1c22" }));
    M.plate = lam("brassPlate", () => ({ map: brassTex() }));
    M.water = twoTone(new THREE.MeshPhongMaterial({ color: "#3d8fe0", specular: "#ffffff", shininess: 80 }), 0.4);
    M.blue = lam("blueTrim", () => ({ color: "#2f5d8a" }));

    const b = new Batch(), walls = new Batch();
    this.buildDesert(b, M);
    this.buildGate(b, M);
    this.buildHall(b, walls, M);
    this.buildInside(b, walls, M);
    b.build(R);
    walls.build(R, false);

    // ---- dynamic clock parts (hall) ----
    for (let k = 0; k < 12; k++) {
      const [x, y, z] = windowPos(k);
      const hinge = new THREE.Group(); hinge.position.set(x - 0.09, y, z + 0.005);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.025).translate(0.09, 0, 0.0125), M.brassDark);
      door.castShadow = true; hinge.add(door); this.doors.push(hinge); R.add(hinge);
    }
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), M.brass); this.ball.castShadow = true; R.add(this.ball);
    this.cymbal = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.06, 0.06, 28), M.brass);
    this.cymbal.position.set(CLOCK[0], CLOCK[1] + 1.27, CLOCK[2] + 0.75); this.cymbal.castShadow = true; R.add(this.cymbal);
    for (const [len, w] of [[0.38, 0.035], [0.26, 0.05]] as const) {
      const h = new THREE.Group(); h.position.set(CLOCK[0], CLOCK[1] + 2.45, CLOCK[2] + 0.5);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02).translate(0, len / 2 - 0.04, 0), lam("hand", () => ({ color: "#2a1c22" })));
      h.add(m); this.hands.push(h); R.add(h);
    }
    // ---- dynamic mechanism (inside) ----
    const dropG = new THREE.SphereGeometry(0.11, 16, 12); dropG.scale(1, 1.25, 1);
    for (let i = 0; i < DROPS.length; i++) { const d = new THREE.Mesh(dropG, M.water); d.visible = false; R.add(d); this.drops.push(d); }
    this.water = new THREE.Mesh(new THREE.BoxGeometry(1.84, 1, 1.44).translate(0, 0.5, 0), M.water);
    this.water.position.set(INS[0], INS[1] + 0.45, INS[2]); R.add(this.water);
    this.float = new THREE.Group();
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 28), M.wood); fl.position.y = 0.12; fl.castShadow = true;
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.0, 0.1).translate(0, 1.5, 0), M.brassDark); rod.position.set(0.55, 0.2, 0); rod.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.1).translate(0.28, 0, 0), M.brassDark); arm.position.set(0, 0.25, 0);
    for (let k = 0; k < 9; k++) { const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.12), M.brass); tooth.position.set(0.64, 0.6 + k * 0.28, 0); this.float.add(tooth); }
    this.float.add(fl, rod, arm); R.add(this.float);
    this.lever = new THREE.Group(); this.lever.position.set(INS[0] + 1.6, INS[1] + 5.0, INS[2]);
    const lv = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.16).translate(0.5, 0, 0), M.brass); lv.castShadow = true; this.lever.add(lv); R.add(this.lever);
    this.iball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), M.brass); this.iball.castShadow = true; R.add(this.iball);
    for (const [x, y, r, n] of [[-3.2, 5.6, 0.9, 16], [-2.4, 3.6, 0.6, 12], [3.6, 2.2, 0.8, 14], [-3.6, 1.6, 0.5, 10]] as const) {
      const g = new THREE.CylinderGeometry(r, r, 0.16, n * 2); g.rotateX(Math.PI / 2);
      const parts: THREE.BufferGeometry[] = [g];
      const gear = new THREE.Mesh(g, M.brassDark);
      for (let k = 0; k < n; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), M.brassDark); const a = (k / n) * Math.PI * 2; t.position.set((r + 0.08) * Math.cos(a), (r + 0.08) * Math.sin(a), 0); t.rotation.z = a; gear.add(t); }
      void parts;
      gear.position.set(INS[0] + x, INS[1] + y, INS[2] - 2.3); this.gears.push(gear); R.add(gear);
    }
  }

  private buildDesert(b: Batch, M: Mats) {
    const o = DESERT;
    b.add(plane(o[0] - 500, o[0] + 500, o[2] - 500, o[2] + 300, 0, 40, 32), M.sand);
    b.add(plane(o[0] - 1.6, o[0] + 1.6, o[2] - 260, o[2] + 60, 0.01, 1, 100), M.road);
    const r = rng(7);
    // dunes (squashed spheres), away from the road
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, x = side * (14 + r() * 90), z = -220 + r() * 260;
      sun(b, M.sand, o, x, -3, z, 1, 18 + r() * 16, 5 + r() * 4, 12 + r() * 10);
    }
    // palms: curved trunks of tapered segments, drooping frond leaves
    const palm = (x: number, z: number, h: number, lean: number) => {
      let px = x, py = 0;
      for (let k = 0; k < 6; k++) { const seg = h / 6, nx = px + lean * seg * 0.25 * (k / 6); b.add(new THREE.CylinderGeometry(0.16 - k * 0.012, 0.2 - k * 0.012, seg, 8), M.trunk, at(o[0] + (px + nx) / 2, py + seg / 2, o[2] + z)); px = nx; py += seg; }
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, g = new THREE.SphereGeometry(1, 12, 6); g.scale(1.7, 0.09, 0.32); g.translate(1.5, 0, 0);
        g.rotateZ(-0.5 - 0.15 * (k % 2)); g.rotateY(a);
        b.add(g, k % 2 ? M.palm : M.palm2, at(o[0] + px, py, o[2] + z));
      }
      sun(b, M.trunk, o, px, py - 0.15, z, 0.32);
    };
    for (const [x, z, h, l] of [[-4.5, -14, 6.5, 1], [5.2, -22, 7.5, -1], [-6, -40, 7, 1], [4, -9, 5.5, 1], [-9, -3, 6, -1], [7, -60, 8, 1], [-5, 6, 5.8, 1],
      [-14, -8, 7, -1], [-18, 2, 6.2, 1], [-12, 12, 7.2, 1], [-22, -16, 7.6, -1]] as const) palm(x, z, h, l);
    // Baghdad on the horizon: walls, cubic houses, turquoise and gold domes (no text, no religious marks)
    const city = (cx: number, cz: number, n: number, rot = 0) => {
      for (let i = 0; i < n; i++) {
        const u = (i / (n - 1) - 0.5) * 2, x = cx + Math.cos(rot) * u * 60, z = cz + Math.sin(rot) * u * 60 + (r() - 0.5) * 10;
        const w = 6 + r() * 6, h = 5 + r() * 7;
        box(b, i % 3 ? M.plaster : M.plaster2, o, x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2);
        if (i % 3 === 0) { cyl(b, M.plaster, o, x, h, z, w * 0.32, w * 0.32, 1.2, 16); sun(b, i % 2 ? M.domeT : M.domeG, o, x, h + 1.2, z, w * 0.33, 1, 1.2, 1, true); }
      }
      box(b, M.plaster2, o, cx - 70, 0, cz + 14, cx + 70, 4, cz + 16);
    };
    city(0, -170, 14); city(-140, -60, 10, Math.PI / 2.2);
    // rocks by the road
    for (let i = 0; i < 18; i++) sun(b, M.plaster2, o, (i % 2 ? 1 : -1) * (2.4 + r() * 6), 0, -120 + i * 9 + r() * 4, 0.25 + r() * 0.4, 1.4, 0.7, 1);
  }

  private buildGate(b: Batch, M: Mats) {
    const o = GATE;
    b.add(plane(o[0] - 400, o[0] + 400, o[2] - 400, o[2] + 300, 0, 160, 140), M.grass);
    b.add(plane(o[0] - 2.2, o[0] + 2.2, o[2] - 24, o[2] + 40, 0.012, 2, 32), M.cobble);
    const wz = -24;
    // wall with a gate opening at x -2.2..2.2 (h 4.6), two towers
    box(b, M.gateStone, o, -60, 0, wz - 1.4, -2.2, 7, wz + 1.4, 4);
    box(b, M.gateStone, o, 2.2, 0, wz - 1.4, 60, 7, wz + 1.4, 4);
    box(b, M.gateStone, o, -2.2, 4.6, wz - 1.4, 2.2, 7, wz + 1.4, 4);
    box(b, M.dark, o, -2.2, 0, wz - 1.2, 2.2, 4.6, wz - 1.1);
    for (const s of [-1, 1]) {
      box(b, M.gateStone, o, s * 2.2 + (s < 0 ? -4 : 0), 0, wz - 2.2, s * 2.2 + (s < 0 ? 0 : 4), 11, wz + 2.2, 4);
      for (let k = 0; k < 4; k++) { const x0 = s * 2.2 + (s < 0 ? -4 : 0) + k * 1.1; box(b, M.gateStone, o, x0, 11, wz + 1.6, x0 + 0.6, 11.8, wz + 2.2, 4); }
      const gb = new THREE.ConeGeometry(3.0, 3.4, 4); gb.rotateY(Math.PI / 4);
      b.add(gb, M.roofR, at(o[0] + s * 4.2, 11 + 1.7, o[2] + wz));
    }
    for (let x = -60; x < 60; x += 1.4) if (Math.abs(x) > 6.5) box(b, M.gateStone, o, x, 7, wz + 0.8, x + 0.7, 7.7, wz + 1.4, 4);
    // the wooden doors swung open
    for (const s of [-1, 1]) box(b, M.woodDark, o, s * 2.2 - (s < 0 ? 0 : 0.18), 0, wz + 1.4, s * 2.2 + (s < 0 ? 0.18 : 0), 4.4, wz + 3.6);
    // town roofs behind the wall
    const r = rng(11);
    for (let i = 0; i < 16; i++) {
      const x = -50 + i * 6.5 + r() * 2, z = wz - 8 - r() * 20, h = 8 + r() * 4, w = 5;
      box(b, M.plaster, o, x - w / 2, 0, z - 3, x + w / 2, h, z + 3);
      const rf = new THREE.CylinderGeometry(0.01, 3.4, 3.2, 3); rf.rotateX(Math.PI / 2); rf.rotateZ(0); rf.scale(w / 5.6, 1, 2.0);
      b.add(rf, M.roofR, at(o[0] + x, h + 1.0, o[2] + z));
    }
    // trees: round crowns on trunks, rolling hills
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1, x = side * (5 + r() * 40), z = -18 + r() * 40;
      if (Math.abs(x) < 5) continue;
      cyl(b, M.trunk, o, x, 0, z, 0.25, 0.2, 2.2, 8);
      sun(b, i % 3 ? M.leaf : M.leaf2, o, x, 3.2, z, 1.6 + r() * 0.8, 1, 1.1, 1);
    }
    for (let i = 0; i < 8; i++) sun(b, M.grass, o, -200 + i * 60, -20, -160 - (i % 3) * 30, 1, 60, 32, 40);
  }

  private buildHall(b: Batch, walls: Batch, M: Mats) {
    const o = HALL;
    b.add(plane(o[0] - 13, o[0] + 13, o[2] - 23, o[2] + 16, 0, 6, 9), M.floor);
    b.add(plane(o[0] - 1.6, o[0] + 1.6, o[2] - 14, o[2] + 16, 0.015, 1, 6), M.carpet);
    // walls (do not cast: the open roof lets the sun in)
    const wq = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(len, 10);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 12));
      g.translate(0, 5, 0); g.rotateY(Math.atan2(-(z1 - z0), x1 - x0)); g.translate(o[0] + (x0 + x1) / 2, 0, o[2] + (z0 + z1) / 2);
      walls.add(g, M.wall);
    };
    wq(-13, -23, 13, -23); wq(-13, 16, -13, -23); wq(13, -23, 13, 16);
    box(walls, M.column, o, -13, 10, -23.6, 13, 10.6, 16, 0);
    // columns
    for (const x of [-8.5, 8.5]) for (const z of [-19, -13, -7, -1, 5, 11]) {
      cyl(b, M.column, o, x, 0, z, 0.55, 0.55, 0.5, 20);
      cyl(b, M.column, o, x, 0.5, z, 0.42, 0.38, 7.6, 20);
      box(b, M.column, o, x - 0.65, 8.1, z - 0.65, x + 0.65, 8.6, z + 0.65);
    }
    // banners on the back wall
    for (const x of [-6, 6]) { const g = new THREE.PlaneGeometry(1.6, 4.0); b.add(g, M.banner, at(o[0] + x, 5.6, o[2] - 22.9)); }
    // dais + throne
    box(b, M.floor, o, -3.5, 0, -18.5, 3.5, 0.2, -13.6, 2);
    box(b, M.floor, o, -3, 0.2, -18.5, 3, 0.4, -14.1, 2);
    box(b, M.carpet, o, -2.5, 0.4, -18.5, 2.5, 0.6, -14.6, 0);
    box(b, M.woodDark, o, -0.9, 0.6, -16.4, 0.9, 0.95, -15.2);
    box(b, M.red, o, -0.8, 0.95, -16.3, 0.8, 1.05, -15.3);
    box(b, M.woodDark, o, -1.0, 0.6, -16.9, 1.0, 3.4, -16.4);
    box(b, M.red, o, -0.75, 1.1, -16.4, 0.75, 3.0, -16.3);
    for (const s of [-1, 1]) { box(b, M.woodDark, o, s * 0.9 - 0.12, 0.95, -16.4, s * 0.9 + 0.12, 1.6, -15.2); sun(b, M.domeG, o, s * 1.0, 3.55, -16.65, 0.2); }
    sun(b, M.domeG, o, 0, 3.6, -16.65, 0.28);
    // the brass water clock (CLOCK), on a wooden pedestal right of the dais
    const c: V3 = [CLOCK[0], CLOCK[1], CLOCK[2]];
    box(b, M.woodDark, c, -0.85, 0, -0.75, 0.85, 1.05, 0.75);
    box(b, M.brassDark, c, -0.95, 1.05, -0.85, 0.95, 1.2, 0.85);
    box(b, M.brass, c, -1.05, 1.2, -0.45, 1.05, 3.7, 0.45);
    box(b, M.blue, c, -1.08, 3.55, -0.48, 1.08, 3.75, 0.48);
    for (const s of [-1, 1]) { cyl(b, M.brassDark, c, s * 1.05, 1.2, 0.45, 0.09, 0.09, 2.55, 12); sun(b, M.domeG, c, s * 1.05, 3.85, 0.45, 0.12); }
    cyl(b, M.brass, c, 0, 3.75, 0, 0.78, 0.78, 0.25, 28);
    sun(b, M.brass, c, 0, 4.0, 0, 0.75, 1, 0.85, 1, true);
    cyl(b, M.brassDark, c, 0, 4.6, 0, 0.05, 0.02, 0.5, 8); sun(b, M.domeG, c, 0, 5.15, 0, 0.11);
    const dial = new THREE.CircleGeometry(0.56, 48); b.add(dial, M.dial, at(c[0], c[1] + 2.45, c[2] + 0.455));
    for (let k = 0; k < 12; k++) { const [x, y, z] = windowPos(k); b.add(new THREE.PlaneGeometry(0.17, 0.19), M.dark, at(x, y, z + 0.003)); }
    // cymbal shelf and the chute from the lower-left window
    box(b, M.brassDark, c, -0.4, 1.12, 0.45, 0.4, 1.22, 1.05);
    cyl(b, M.brassDark, c, 0, 1.22, 0.75, 0.035, 0.035, 0.05, 8);
    const ch = new THREE.BoxGeometry(0.62, 0.03, 0.12); ch.rotateZ(-0.31); b.add(ch, M.brassDark, at(c[0] - 0.33, c[1] + 1.66, c[2] + 0.66));
    for (const s of [-1, 1]) { const w2 = new THREE.BoxGeometry(0.62, 0.06, 0.012); w2.rotateZ(-0.31); b.add(w2, M.brassDark, at(c[0] - 0.33, c[1] + 1.7, c[2] + 0.66 + s * 0.06)); }
    // the box it came in, open on the floor
  }

  private buildInside(b: Batch, walls: Batch, M: Mats) {
    const o = INS;
    b.add(plane(o[0] - 6, o[0] + 6, o[2] - 3, o[2] + 12, 0, 3, 4), M.woodDark);
    const wq = (x0: number, z0: number, x1: number, z1: number, h: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(len, h);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len / 2.4), uv.getY(i) * (h / 2.4));
      g.translate(0, h / 2, 0); g.rotateY(Math.atan2(-(z1 - z0), x1 - x0)); g.translate(o[0] + (x0 + x1) / 2, 0, o[2] + (z0 + z1) / 2);
      walls.add(g, M.plate);
    };
    wq(-6, -3, 6, -3, 9); wq(-6, 12, -6, -3, 9); wq(6, -3, 6, 12, 9);
    // upper tank (frame bars + water), spout
    const bar = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => box(b, M.brassDark, o, x0, y0, z0, x1, y1, z1);
    for (const [x, z] of [[-1.6, -0.8], [1.6, -0.8], [-1.6, 0.8], [1.6, 0.8]]) bar(x - 0.07, 4.9, z - 0.07, x + 0.07, 7.1, z + 0.07);
    for (const y of [4.9, 7.0]) { bar(-1.67, y, -0.87, 1.67, y + 0.12, -0.73); bar(-1.67, y, 0.73, 1.67, y + 0.12, 0.87); bar(-1.67, y, -0.87, -1.53, y + 0.12, 0.87); bar(1.53, y, -0.87, 1.67, y + 0.12, 0.87); }
    box(b, M.brass, o, -1.6, 4.85, -0.8, 1.6, 5.0, 0.8);
    box(b, M.water, o, -1.5, 5.0, -0.7, 1.5, 6.6, 0.7);
    cyl(b, M.brassDark, o, 0, SPOUT_Y, 0, 0.12, 0.07, 4.85 - SPOUT_Y, 12);
    // lower vessel (frame) with its stand
    for (const [x, z] of [[-1.0, -0.8], [1.0, -0.8], [-1.0, 0.8], [1.0, 0.8]]) bar(x - 0.06, 0.3, z - 0.06, x + 0.06, 3.7, z + 0.06);
    for (const y of [0.3, 3.6]) { bar(-1.06, y, -0.86, 1.06, y + 0.1, -0.74); bar(-1.06, y, 0.74, 1.06, y + 0.1, 0.86); bar(-1.06, y, -0.86, -0.94, y + 0.1, 0.86); bar(0.94, y, -0.86, 1.06, y + 0.1, 0.86); }
    box(b, M.brass, o, -1.0, 0.3, -0.8, 1.0, 0.45, 0.8);
    box(b, M.brass, o, -1.0, 0.45, -0.8, 1.0, 3.6, -0.74);
    // guide for the rod, lever post, ball tray and run-out chute
    bar(0.48, 3.7, -0.12, 0.62, 3.84, 0.12);
    bar(1.52, 0.0, -0.1, 1.68, 5.0, 0.1);
    box(b, M.brassDark, o, 2.6, 4.75, -0.35, 4.6, 4.85, 0.35);
    const ch = new THREE.BoxGeometry(2.2, 0.08, 0.4); ch.rotateZ(-0.45); b.add(ch, M.brassDark, at(o[0] + 5.2, o[1] + 4.1, o[2]));
    for (let k = 0; k < 3; k++) sun(b, M.brass, o, 3.4 + k * 0.42, 5.05, 0, 0.2);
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
    // ---- clock parts ----
    this.doors.forEach((d, k) => { d.rotation.y = -1.9 * windowOpen(t, k); });
    const bp = ballPos(t); this.ball.position.set(...bp); this.ball.visible = s.place === "hall";
    this.cymbal.rotation.z = cymbalTilt(t);
    this.hands[0].rotation.z = -t * 0.08; this.hands[1].rotation.z = -1.1 - t * 0.01;
    const lvl = levelAt(t);
    this.water.scale.y = lvl - 0.45;
    this.float.position.set(INS[0], INS[1] + lvl, INS[2]);
    this.lever.rotation.z = -0.12 + 0.38 * leverAt(t);
    const rb = ballRoll(t);
    this.iball.position.set(INS[0] + 4.25 + 1.5 * rb, INS[1] + 5.05 - 0.7 * rb * rb, INS[2]);
    this.gears.forEach((g, i) => { g.rotation.z = t * (i % 2 ? -0.35 : 0.5) / (1 + i * 0.3); });
    // ---- drops ----
    let landed: { x: number; y: number; z: number; age: number } | null = null;
    DROPS.forEach((d, i) => {
      const st = dropY(t, d), m = this.drops[i];
      m.visible = !!st && s.place === "inside";
      if (st) { m.position.set(INS[0], INS[1] + st.y - 0.11 * st.grow, INS[2]); m.scale.setScalar(Math.max(0.2, st.grow)); }
      const age = t - d.land;
      if (age >= 0 && age < 0.6) landed = { x: INS[0], y: INS[1] + levelAt(d.land) + 0.02, z: INS[2], age };
    });
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir }, s.light);
    if (landed && s.place === "inside") {
      const l = landed as { x: number; y: number; z: number; age: number }, u = l.age / 0.6;
      st.fx.push({ key: `ring|${Math.round(u * 10)}`, cw: 512, ch: 512, draw: (p) => fxRing(p, Math.round(u * 10) / 10), x: l.x, y: l.y, z: l.z, w: 0.6 + 1.2 * u, h: 0.6 + 1.2 * u, flat: true });
    }
    void fxDrop; void Pen;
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
