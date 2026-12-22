// Procedural castle models for the 3D view. Three looks, chosen by the ground a castle stands on: a red sandstone palace
// (desert), a dark stone fortress (forest) and a timber stronghold (rock). They are our own low-poly drawings inspired by the
// castles on the in-game world map; they are decoration, not a claim about what a given castle looks like in game.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Style = "palace" | "fortress" | "timber";
// Small procedural textures (bricks, planks, sandstone, rock) so surfaces are not flat colour.
function canvasTex(kind: "stone" | "wood" | "sand" | "rock") {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; let s = 11;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const base = { stone: [120, 118, 112], wood: [104, 76, 48], sand: [150, 96, 80], rock: [110, 106, 98] }[kind]; x.fillStyle = `rgb(${base})`; x.fillRect(0, 0, 256, 256);
  if (kind === "stone" || kind === "sand") { for (let row = 0; row < 8; row++) for (let col = -1; col < 5; col++) { const off = row % 2 ? 32 : 0, v = 0.82 + r() * 0.3; x.fillStyle = `rgb(${base.map((q) => Math.min(255, q * v)).join(",")})`; x.fillRect(col * 64 + off + 1, row * 32 + 1, 62, 30); } x.strokeStyle = "rgba(20,16,12,.55)"; x.lineWidth = 2; for (let row = 0; row <= 8; row++) { x.beginPath(); x.moveTo(0, row * 32); x.lineTo(256, row * 32); x.stroke(); } }
  if (kind === "wood") { for (let i = 0; i < 16; i++) { x.fillStyle = `rgb(${base.map((q) => q * (0.8 + r() * 0.35)).join(",")})`; x.fillRect(i * 16, 0, 15, 256); x.strokeStyle = "rgba(20,12,6,.5)"; x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 256); x.stroke(); } }
  for (let i = 0; i < 2600; i++) { x.fillStyle = r() > 0.5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.12)"; x.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); }
  if (kind === "rock") for (let i = 0; i < 40; i++) { x.strokeStyle = "rgba(10,8,6,.25)"; x.beginPath(); x.moveTo(r() * 256, r() * 256); x.lineTo(r() * 256, r() * 256); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const T = typeof document !== "undefined" ? { stone: canvasTex("stone"), wood: canvasTex("wood"), sand: canvasTex("sand"), rock: canvasTex("rock") } : null;
const mat = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}, tex?: "stone" | "wood" | "sand" | "rock") => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.02, ...(tex && T ? { map: T[tex], bumpMap: T[tex], bumpScale: 1.2 } : {}), ...extra }); m.userData.shared = true; return m; };
const basic = (color: number) => { const m = new THREE.MeshBasicMaterial({ color }); m.userData.shared = true; return m; };
export const M = {
  rock: mat(0x8a857b, {}, "rock"), rockDark: mat(0x5e5a53, {}, "rock"), sand: mat(0xb68576, {}, "sand"), sandLight: mat(0xd09a86, {}, "sand"), sandDark: mat(0x8a5446),
  stone: mat(0x8a8780, {}, "stone"), stoneDark: mat(0x57565a, {}, "stone"), stoneLight: mat(0xa9a59a, {}, "stone"), wood: mat(0x9a7450, {}, "wood"), woodLight: mat(0xc09560, {}, "wood"), roofRed: mat(0x8d4a30, {}, "wood"), roofDark: mat(0x5a3322, {}, "wood"),
  dark: basic(0x120a08), fire: basic(0xffa23a), flame: basic(0xffd36a), glow: basic(0xffc060), pole: mat(0xcfc6b0),
};

class Builder {
  parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); 
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    (this.parts.get(m) ?? this.parts.set(m, []).get(m)!).push(g); return this;
  }
  build() { const grp = new THREE.Group(); for (const [m, gs] of this.parts) { const mesh = new THREE.Mesh(mergeGeometries(gs, false)!, m); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh); } return grp; }
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1: number, r2: number, h: number, n = 12, open = false, a0 = 0, a = Math.PI * 2) => new THREE.CylinderGeometry(r1, r2, h, n, 1, open, a0, a);
const cone = (r: number, h: number, n = 12) => new THREE.ConeGeometry(r, h, n);
const sph = (r: number, hemi = false) => new THREE.SphereGeometry(r, 14, hemi ? 6 : 10, 0, Math.PI * 2, 0, hemi ? Math.PI / 2 : Math.PI);
const ico = () => new THREE.IcosahedronGeometry(1, 0);
function rng(seed: number) { let t = seed + 0x6d2b79f5; return () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

function rockBase(b: Builder, r: () => number, rad: number) {
  b.add(cyl(rad * 0.8, rad * 1.15, 1.3, 9), M.rock, 0, 0.55);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + r(), d = rad * (0.85 + r() * 0.5), s = 0.7 + r() * 1.0; b.add(ico(), i % 3 ? M.rock : M.rockDark, Math.sin(a) * d, 0.3 + r() * 0.3, Math.cos(a) * d, [s * 1.3, s * 0.8, s * 1.1], [r(), r(), r()]); }
}
const crenels = (b: Builder, m: THREE.Material, cx: number, cy: number, cz: number, rad: number, n: number, a0 = 0, a1 = Math.PI * 2) => {
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / Math.max(1, n - 1 + (a1 - a0 >= Math.PI * 2 ? 1 : 0)); b.add(box(0.3, 0.34, 0.3), m, cx + Math.sin(a) * rad, cy, cz + Math.cos(a) * rad, [1, 1, 1], [0, a, 0]); }
};

function palace(b: Builder, r: () => number) {
  rockBase(b, r, 3.3); const y0 = 1.1;
  b.add(box(6.4, 1.5, 3.2), M.sand, 0, y0 + 0.75, 0.3); b.add(box(4.6, 2.3, 3.5), M.sandLight, 0, y0 + 1.5 + 1.15, 0); b.add(box(3.2, 1.6, 2.6), M.sand, 0, y0 + 3.8 + 0.8, -0.1);
  b.add(box(4.8, 0.18, 3.7), M.sandDark, 0, y0 + 3.8, 0); b.add(box(3.4, 0.16, 2.8), M.sandDark, 0, y0 + 5.4, -0.1);
  b.add(sph(1.5, true), M.sandLight, 0, y0 + 5.5, -0.1, [1, 1.2, 1]); b.add(cone(0.14, 1.0, 6), M.sandDark, 0, y0 + 5.5 + 1.8 + 0.4, -0.1);
  for (const [x, z, h] of [[-2.7, 1.5, 4.6], [2.7, 1.5, 4.6], [-2.7, -1.5, 3.8], [2.7, -1.5, 3.8]] as const) {
    b.add(cyl(0.6, 0.7, h, 10), M.sandLight, x, y0 + h / 2, z); for (let k = 1; k < 4; k++) b.add(cyl(0.72, 0.72, 0.1, 10), M.sandDark, x, y0 + (h * k) / 4, z);
    b.add(cyl(0.78, 0.78, 0.18, 10), M.sandDark, x, y0 + h, z); b.add(sph(0.8), M.sand, x, y0 + h + 0.5, z, [1, 1.25, 1]); b.add(cone(0.11, 0.9, 6), M.sandDark, x, y0 + h + 1.55, z);
  }
  for (const sx of [-1, 1]) { b.add(box(1.7, 1.2, 2.2), M.sand, sx * 3.7, y0 + 0.6, -0.2); b.add(sph(0.85, true), M.sandLight, sx * 3.7, y0 + 1.2, -0.2, [1, 0.9, 1]); b.add(sph(0.2), M.fire, sx * 3.2, y0 + 1.9, 1.7); }
  b.add(box(1.3, 1.55, 0.3), M.dark, 0, y0 + 0.78, 1.95); b.add(cyl(0.65, 0.65, 0.3, 12, false, 0, Math.PI), M.dark, 0, y0 + 1.55, 1.95, [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const x of [-1.5, -0.5, 0.5, 1.5]) { b.add(box(0.34, 0.7, 0.1), M.dark, x, y0 + 2.9, 1.78); } for (const x of [-0.8, 0.8]) b.add(box(0.34, 0.6, 0.1), M.dark, x, y0 + 4.5, 1.2);
}
function fortress(b: Builder, r: () => number) {
  rockBase(b, r, 3.4); b.add(cyl(1.9, 3.4, 4.4, 8), M.rockDark, 0.2, 2.2, -2.0); b.add(ico(), M.rock, -1.4, 2.6, -2.6, [1.6, 2.3, 1.5], [0.2, 1, 0]); b.add(ico(), M.rock, 1.8, 2.0, -2.8, [1.3, 1.8, 1.4], [0.1, 2, 0.1]);
  const y0 = 1.0;
  b.add(cyl(3.4, 3.4, 1.9, 28, true, -Math.PI / 2, Math.PI), M.stone, 0, y0 + 0.95, 0); b.add(cyl(3.5, 3.5, 0.18, 28, false, -Math.PI / 2, Math.PI), M.stoneDark, 0, y0 + 1.9, 0);
  crenels(b, M.stoneLight, 0, y0 + 2.15, 0, 3.4, 15, -Math.PI / 2, Math.PI / 2);
  b.add(cyl(3.2, 3.2, 0.12, 28), M.stoneDark, 0, y0 + 0.06, 0);
  for (const a of [-90, -30, 30, 90].map((d) => (d * Math.PI) / 180)) { const x = Math.sin(a) * 3.4, z = Math.cos(a) * 3.4; b.add(cyl(0.85, 0.95, 3.3, 12), M.stone, x, y0 + 1.65, z); b.add(cyl(1.05, 0.95, 0.5, 12), M.stoneLight, x, y0 + 3.5, z); crenels(b, M.stoneLight, x, y0 + 3.95, z, 0.95, 8); b.add(box(0.28, 0.6, 0.1), M.dark, x, y0 + 2.2, z + 0.9); }
  b.add(box(4.6, 3.6, 2.2), M.stone, 0, y0 + 1.8 + 1.0, -1.8); b.add(box(4.8, 0.3, 2.4), M.stoneDark, 0, y0 + 4.7, -1.8); crenels(b, M.stoneLight, 0, y0 + 5.0, -1.8, 0.0001, 0);
  for (const x of [-1.6, -0.55, 0.55, 1.6]) { b.add(box(0.42, 1.0, 0.1), M.dark, x, y0 + 3.1, -0.66); b.add(cyl(0.21, 0.21, 0.1, 8, false, 0, Math.PI), M.dark, x, y0 + 3.6, -0.66, [1, 1, 1], [Math.PI / 2, 0, 0]); }
  for (const x of [-2.4, -0.8, 0.8, 2.4]) b.add(box(0.7, 0.4, 0.7), M.stoneLight, x, y0 + 5.15, -1.8);
  for (const [x, z] of [[-2.4, -2.8], [2.4, -2.8]] as const) { b.add(cyl(0.75, 0.85, 4.3, 10), M.stone, x, y0 + 2.15 + 1.0, z); b.add(cone(0.95, 1.1, 10), M.stoneDark, x, y0 + 5.9, z); }
  b.add(cyl(0.55, 0.7, 0.3, 8), M.rockDark, 0, y0 + 0.2, 0.6); b.add(sph(0.42), M.fire, 0, y0 + 0.62, 0.6); b.add(cone(0.34, 1.1, 7), M.flame, 0, y0 + 1.25, 0.6);
}
function timber(b: Builder, r: () => number) {
  rockBase(b, r, 3.2); const y0 = 1.1, lean = 0.05;
  const tier = (w: number, h: number, d: number, y: number, x: number, z: number, roofM: THREE.Material) => { b.add(box(w, h, d), M.wood, x, y + h / 2, z); for (let i = 0; i < 4; i++) b.add(box(w + 0.1, 0.1, d + 0.1), M.woodLight, x, y + 0.25 + (i * h) / 4, z); b.add(cone(Math.max(w, d) * 0.78, 1.5, 4), roofM, x, y + h + 0.75, z, [1, 1, d / w], [0, Math.PI / 4, 0]); b.add(box(w + 0.4, 0.18, d + 0.4), M.roofDark, x, y + h + 0.02, z); };
  tier(4.4, 1.8, 3.6, y0, 0, 0.2, M.roofRed); tier(3.4, 1.7, 2.8, y0 + 2.2, -0.2, 0, M.roofDark); tier(2.5, 1.6, 2.2, y0 + 4.5, 0.2, -0.1, M.roofRed); tier(1.6, 1.4, 1.4, y0 + 6.6, 0, 0, M.roofDark);
  tier(1.9, 1.3, 1.9, y0, 2.7, -0.6, M.roofRed); tier(1.7, 1.2, 1.7, y0, -2.8, -0.4, M.roofDark);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.5) continue; const x = Math.sin(a) * 3.9, z = Math.cos(a) * 3.5 + 0.2; b.add(box(0.2, 1.5 + (i % 3) * 0.2, 0.2), M.woodLight, x, 0.9, z); b.add(cone(0.16, 0.4, 5), M.woodLight, x, 1.85 + (i % 3) * 0.1, z); }
  b.add(box(1.0, 1.3, 0.2), M.dark, 0, y0 + 0.65, 2.1); for (const x of [-1.2, 1.2]) b.add(sph(0.18), M.fire, x, y0 + 1.5, 2.15); for (const x of [-1.2, 0, 1.2]) b.add(box(0.3, 0.45, 0.1), M.dark, x, y0 + 1.3, 2.05);
  b.add(box(0.2, 1.6, 0.2), M.woodLight, 0, y0 + 8.7, 0);
  void lean;
}
export function buildCastle(style: Style, seed: number) {
  const b = new Builder(), r = rng(seed * 7919 + 13);
  (style === "palace" ? palace : style === "fortress" ? fortress : timber)(b, r);
  const g = b.build(); const rr = rng(seed * 31 + 5);
  g.rotation.y = (rr() - 0.5) * 1.1 + (style === "timber" ? 0.3 : 0); if (style === "timber") g.rotation.z = (rr() - 0.5) * 0.1;
  g.scale.set(0.9 + rr() * 0.25, 0.88 + rr() * 0.35, 0.9 + rr() * 0.25); return g;
}
