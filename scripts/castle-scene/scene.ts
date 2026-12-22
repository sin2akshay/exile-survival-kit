// Offline renderer for the Castles page's "scene" view: builds terrain, trees, water and the castle models in three.js and renders
// them once from a fixed camera (like the in-game map). Run through scripts/castle-scene/render.mjs, not shipped to the browser.
import * as THREE from "three";
import { buildCastle, type Style } from "../../src/lib/castleModels";
import { layoutCastles, MAP_W as W, MAP_H as H, type Castle } from "../../src/lib/castles";

declare global { interface Window { renderScene: (o: { castles: Castle[]; width: number; height: number; focus?: number; known?: Record<number, Style> }) => Promise<{ proj: Record<number, [number, number, number]>; style: Record<number, Style> }> } }

const HW = 400, HH = 224;
const proto = { water: [26, 58, 62], forest: [30, 52, 32], sand: [118, 102, 74], mount: [84, 88, 92] } as const;
type Cls = keyof typeof proto;
function rnd(seed: number) { let t = seed; return () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x: number, y: number) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };
function vnoise(x: number, y: number) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = (t: number) => t * t * (3 - 2 * t); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy); }
const fbm = (x: number, y: number) => vnoise(x, y) * 0.5 + vnoise(x * 2.1, y * 2.1) * 0.27 + vnoise(x * 4.3, y * 4.3) * 0.14 + vnoise(x * 8.7, y * 8.7) * 0.09;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

window.renderScene = async ({ castles, width, height, focus, known = {} }) => {
  const img = new Image(); img.src = "terrain.webp"; await img.decode();
  const small = document.createElement("canvas"); small.width = HW; small.height = HH; const sx = small.getContext("2d", { willReadFrequently: true })!;
  sx.filter = "blur(2px)"; sx.drawImage(img, 0, 0, HW, HH); const px = sx.getImageData(0, 0, HW, HH).data;
  // classify the painted map into ground types by nearest colour
  const cls: Cls[] = new Array(HW * HH);
  for (let i = 0; i < HW * HH; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; let best: Cls = "sand", bd = 1e9;
    for (const k of Object.keys(proto) as Cls[]) { const p = proto[k]; const d = (r - p[0]) ** 2 + (g - p[1]) ** 2 + (b - p[2]) ** 2; if (d < bd) { bd = d; best = k; } }
    cls[i] = best;
  }
  const pos = layoutCastles(castles); const unit = HW / W;
  // height field: land is flat-ish, mountains rise, lakes sink; ground under each castle is levelled
  let hgt = new Float32Array(HW * HH);
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const i = y * HW + x, n = fbm(x / 26, y / 26), lum = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3;
    const c = cls[i]; hgt[i] = c === "water" ? -2.6 : c === "mount" ? 4 + n * 15 + (lum - 70) * 0.1 : c === "forest" ? 0.4 + n * 1.3 : 0.1 + n * 0.8;
  }
  for (let pass = 0; pass < 2; pass++) { const o = new Float32Array(hgt); for (let y = 1; y < HH - 1; y++) for (let x = 1; x < HW - 1; x++) { let s = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) s += hgt[(Math.min(HH - 1, Math.max(0, y + dy))) * HW + Math.min(HW - 1, Math.max(0, x + dx))]; o[y * HW + x] = s / 25; } hgt = o; }
  const style: Record<number, Style> = {};
  for (const c of castles) {
    const [cx, cz] = pos.get(c.index)!; const gx = Math.round(cx * unit), gz = Math.round(cz * unit);
    const k = cls[Math.min(HH - 1, gz) * HW + Math.min(HW - 1, gx)];
    style[c.index] = known[c.index] ?? (k === "sand" ? "palace" : k === "forest" ? "fortress" : k === "mount" ? "timber" : (["palace", "fortress", "timber"] as const)[c.index % 3]);
    for (let y = Math.max(0, gz - 14 * 2); y < Math.min(HH, gz + 28); y++) for (let x = Math.max(0, gx - 28); x < Math.min(HW, gx + 28); x++) {
      const d = Math.hypot(x - gx, y - gz) / unit, i = y * HW + x; if (d > 9) continue;
      const w = 1 - sstep(4, 9, d); hgt[i] = hgt[i] * (1 - w) + 0.45 * w; if (d < 6 && cls[i] === "water") cls[i] = "sand";
    }
  }
  const heightAt = (x: number, z: number) => { const fx = Math.min(HW - 1.001, Math.max(0, (x / W) * (HW - 1))), fz = Math.min(HH - 1.001, Math.max(0, (z / H) * (HH - 1))); const x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0; const g = (a: number, b: number) => hgt[b * HW + a]; return (g(x0, z0) * (1 - tx) + g(x0 + 1, z0) * tx) * (1 - tz) + (g(x0, z0 + 1) * (1 - tx) + g(x0 + 1, z0 + 1) * tx) * tz; };
  const clsAt = (x: number, z: number) => cls[Math.min(HH - 1, Math.floor((z / H) * HH)) * HW + Math.min(HW - 1, Math.floor((x / W) * HW))];

  // ground texture: the painted map, plus dirt clearings under castles and roads between them
  const T = 4000, TH = Math.round((T * H) / W), tc = document.createElement("canvas"); tc.width = T; tc.height = TH; const tx = tc.getContext("2d")!;
  tx.drawImage(img, 0, 0, T, TH); const k = T / W; tx.filter = "blur(5px)"; tx.lineCap = "round";
  for (const c of castles) for (const j of c.adjacent_castle_indices) { if (j < c.index || !pos.has(j)) continue; const a = pos.get(c.index)!, b = pos.get(j)!; tx.strokeStyle = "rgba(128,108,76,0.35)"; tx.lineWidth = 1.7 * k; tx.beginPath(); tx.moveTo(a[0] * k, a[1] * k); tx.lineTo(b[0] * k, b[1] * k); tx.stroke(); }
  for (const c of castles) { const [x, z] = pos.get(c.index)!; const gr = tx.createRadialGradient(x * k, z * k, 0, x * k, z * k, 5.2 * k); gr.addColorStop(0, "rgba(122,104,76,0.7)"); gr.addColorStop(0.65, "rgba(118,100,72,0.45)"); gr.addColorStop(1, "rgba(118,100,72,0)"); tx.fillStyle = gr; tx.beginPath(); tx.arc(x * k, z * k, 5.2 * k, 0, 7); tx.fill(); }
  tx.filter = "blur(7px)"; for (let y = 1; y < HH - 1; y++) for (let x = 1; x < HW - 1; x++) { if (cls[y * HW + x] !== "water") continue; if (cls[y * HW + x - 1] !== "water" || cls[y * HW + x + 1] !== "water" || cls[(y - 1) * HW + x] !== "water" || cls[(y + 1) * HW + x] !== "water") { tx.fillStyle = "rgba(120,160,150,0.28)"; tx.fillRect(x * 10 - 12, y * 10 - 12, 34, 34); } }
  tx.filter = "none";
  const map = new THREE.CanvasTexture(tc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(width, height); renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0e10); scene.fog = new THREE.FogExp2(0x7d8f92, 0.0019);
  const geo = new THREE.PlaneGeometry(W, H, HW - 1, HH - 1); geo.rotateX(-Math.PI / 2); geo.translate(W / 2, 0, H / 2);
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, hgt[i]); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 1, color: 0xffffff })); ground.receiveShadow = true; scene.add(ground);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: 0x0f2f3a, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.93 })); water.rotation.x = -Math.PI / 2; water.position.set(W / 2, -0.9, H / 2); scene.add(water);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 6, H + 1), new THREE.MeshStandardMaterial({ color: 0x1a140e })); slab.position.set(W / 2, -3.9, H / 2); scene.add(slab);

  // trees and rocks
  const R = rnd(7), trees: THREE.Matrix4[] = [], tcol: THREE.Color[] = [], rocks: THREE.Matrix4[] = [];
  const near = (x: number, z: number, d: number) => castles.some((c) => { const p = pos.get(c.index)!; return Math.hypot(p[0] - x, p[1] - z) < d; });
  for (let n = 0; n < 26000 && trees.length < 4200; n++) { const x = R() * W, z = R() * H; if (clsAt(x, z) !== "forest" || near(x, z, 7.5)) continue; const s = 0.55 + R() * 0.6; trees.push(new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * 6, 0)), new THREE.Vector3(s, s * (0.9 + R() * 0.7), s))); tcol.push(new THREE.Color().setHSL(0.24 + R() * 0.09, 0.22 + R() * 0.12, 0.035 + R() * 0.035)); }
  for (let n = 0; n < 9000 && rocks.length < 260; n++) { const x = R() * W, z = R() * H; const c = clsAt(x, z); if ((c !== "mount" && R() > 0.02) || near(x, z, 7)) continue; const s = 0.5 + R() * 1.6; rocks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(x, z) + s * 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)), new THREE.Vector3(s * 1.3, s * 0.9, s))); }
  const pine = [new THREE.ConeGeometry(0.95, 1.9, 7).translate(0, 1.5, 0), new THREE.ConeGeometry(0.72, 1.5, 7).translate(0, 2.4, 0), new THREE.ConeGeometry(0.5, 1.2, 7).translate(0, 3.2, 0)];
  const pg = (await import("three/examples/jsm/utils/BufferGeometryUtils.js")).mergeGeometries(pine.map((g) => { const n = g.toNonIndexed(); n.deleteAttribute("uv"); return n; }))!;
  const leaf = [new THREE.CylinderGeometry(0.12, 0.16, 1.4, 5).translate(0, 0.7, 0), new THREE.IcosahedronGeometry(0.9, 1).translate(0, 1.9, 0), new THREE.IcosahedronGeometry(0.7, 1).translate(0.45, 1.5, 0.2), new THREE.IcosahedronGeometry(0.65, 1).translate(-0.4, 1.55, -0.2)];
  const lg = (await import("three/examples/jsm/utils/BufferGeometryUtils.js")).mergeGeometries(leaf.map((g) => { const n = g.toNonIndexed(); n.deleteAttribute("uv"); return n; }))!;
  const isLeaf = trees.map(() => R() < 0.3);
  const mkTrees = (g: THREE.BufferGeometry, pick: boolean) => { const idx = trees.map((_, i) => i).filter((i) => isLeaf[i] === pick); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), idx.length); idx.forEach((k, i) => { m.setMatrixAt(i, trees[k]); m.setColorAt(i, pick ? tcol[k].clone().offsetHSL(-0.04, 0.06, 0.012) : tcol[k]); }); m.castShadow = true; m.receiveShadow = true; scene.add(m); };
  mkTrees(pg, false); mkTrees(lg, true);
  const rg = new THREE.IcosahedronGeometry(1, 1); { const q = rg.attributes.position, rr = rnd(3); for (let i = 0; i < q.count; i++) { const k = 0.7 + rr() * 0.5; q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 0.8, q.getZ(i) * k); } rg.computeVertexNormals(); }
  const rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x4a463f, roughness: 1, flatShading: true }), rocks.length); rocks.forEach((m, i) => rm.setMatrixAt(i, m)); rm.castShadow = true; rm.receiveShadow = true; scene.add(rm);

  // castles
  const proj: Record<number, [number, number, number]> = {};
  const cam = new THREE.PerspectiveCamera(24, width / height, 10, 900); cam.position.set(100, 168, 205); cam.lookAt(100, -1, 56);
  if (focus !== undefined) { const [fx, fz] = pos.get(focus)!; cam.fov = 30; cam.position.set(fx + 6, heightAt(fx, fz) + 26, fz + 40); cam.lookAt(fx, heightAt(fx, fz) + 2, fz - 2); cam.updateProjectionMatrix(); }
  for (const c of castles) { const [x, z] = pos.get(c.index)!; const g = buildCastle(style[c.index], c.index); g.position.set(x, heightAt(x, z), z); g.scale.setScalar(0.8); g.rotation.y += (c.index % 5 - 2) * 0.05; scene.add(g); }
  { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const cx = cv.getContext("2d")!; const gr = cx.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,190,90,0.95)"); gr.addColorStop(0.25, "rgba(255,130,40,0.45)"); gr.addColorStop(1, "rgba(255,90,20,0)"); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv), RG = rnd(11);
    for (const c of castles) { const [x, z] = pos.get(c.index)!, y = heightAt(x, z); const n = style[c.index] === "fortress" ? 2 : 4; for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); const a = RG() * 6.28, r = 2 + RG() * 3; s.position.set(x + Math.cos(a) * r, y + 1.5 + RG() * 3.5, z + Math.sin(a) * r); s.scale.setScalar(2.6 + RG() * 2); scene.add(s); } } }
  scene.add(new THREE.HemisphereLight(0x9aa7b8, 0x2a2118, 0.55));
  const sun = new THREE.DirectionalLight(0xffe3b0, 3.4); sun.position.set(30, 120, 150); sun.target.position.set(100, 0, 56); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(8192, 8192); const sc = sun.shadow.camera; sc.left = -140; sc.right = 140; sc.top = 100; sc.bottom = -100; sc.near = 20; sc.far = 400; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.15;
  cam.updateMatrixWorld(); renderer.render(scene, cam);
  for (const c of castles) { const [x, z] = pos.get(c.index)!; const v = new THREE.Vector3(x, heightAt(x, z) + 2.5, z).project(cam); const g = new THREE.Vector3(x, heightAt(x, z), z).project(cam); proj[c.index] = [(v.x * 0.5 + 0.5) * width, (-v.y * 0.5 + 0.5) * height, (-g.y * 0.5 + 0.5) * height]; }
  return { proj, style };
};
