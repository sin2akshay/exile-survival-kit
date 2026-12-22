import { useEffect, useRef } from "preact/hooks";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { COL, hoursSince, softness, type Castle, type Graph } from "../lib/castles";

export type HeightBy = "garrison" | "strength" | "softness";
interface Props {
  cs: Castle[]; pos: Map<number, number[]>; g: Graph; art: string; clock: number;
  heightBy: HeightBy; sel: number | null; fac: string | null; targets: Set<number>; mine: string | null;
  ov: { front: boolean; attack: boolean; strength: boolean; fresh: boolean };
  labelFor: (c: Castle) => string;
  onSelect: (i: number) => void; onHover: (i: number | null, x: number, y: number) => void;
}
const W = 200, H = 112;

/** Height of a castle's keep for the chosen measure, 2 to 11 world units. */
const heightOf = (c: Castle, by: HeightBy) => 2 + 9 * (by === "garrison" ? Math.min(1, Math.log10(1 + c.commanders) / 4.2) : by === "strength" ? c.relative_strength : softness(c));

function label(text: string, color: string) {
  const cv = document.createElement("canvas"); cv.width = 320; cv.height = 72;
  const x = cv.getContext("2d")!; x.font = "600 40px Georgia, serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.lineWidth = 8; x.strokeStyle = "#000"; x.strokeText(text, 160, 38); x.fillStyle = color; x.fillText(text, 160, 38);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(10, 2.2, 1); return s;
}

export default function Castle3D(p: Props) {
  const host = useRef<HTMLDivElement>(null);
  const S = useRef<{ r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; ctl: OrbitControls; content: THREE.Group; ray: THREE.Raycaster; raf: number; t: number } | null>(null);
  const cb = useRef(p); cb.current = p;

  // Scene, camera, controls and terrain are built once.
  useEffect(() => {
    const el = host.current!; const w = el.clientWidth, h = el.clientHeight;
    let r: THREE.WebGLRenderer;
    try { r = new THREE.WebGLRenderer({ antialias: true }); } catch { el.textContent = "This browser can't run the 3D view. Use the 2D map."; return; }
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(w, h); el.appendChild(r.domElement);
    r.domElement.style.display = "block"; r.domElement.style.touchAction = "none";
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07090b); scene.fog = new THREE.Fog(0x07090b, 190, 340);
    const cam = new THREE.PerspectiveCamera(42, w / h, 1, 700); cam.position.set(100, 78, 128);
    const ctl = new OrbitControls(cam, r.domElement); ctl.target.set(100, 0, 56); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.46; ctl.minDistance = 25; ctl.maxDistance = 260;
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x2a2418, 1.1));
    const sun = new THREE.DirectionalLight(0xffe6b8, 2.3); sun.position.set(40, 120, 30); scene.add(sun);
    const tex = new THREE.TextureLoader().load(`${cb.current.art}/terrain.webp`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 1, 1), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0, H / 2); scene.add(ground);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 3, 3, H + 3), new THREE.MeshStandardMaterial({ color: 0x1b150e, roughness: 0.9 })); slab.position.set(W / 2, -1.6, H / 2); scene.add(slab);
    const content = new THREE.Group(); scene.add(content);
    const st = { r, scene, cam, ctl, content, ray: new THREE.Raycaster(), raf: 0, t: 0 }; S.current = st;
    const loop = () => { st.raf = requestAnimationFrame(loop); st.t += 0.016; ctl.update(); content.traverse((o) => { if (o.userData.spin) o.rotation.z += 0.01; if (o.userData.pulse) { const s = 1 + ((st.t * 0.8) % 1) * 1.6; o.scale.set(s, s, 1); (o as THREE.Mesh).material && (((o as THREE.Mesh).material as THREE.Material).opacity = 0.9 * (1 - ((st.t * 0.8) % 1))); } }); r.render(scene, cam); };
    loop();
    const ro = new ResizeObserver(() => { const a = el.clientWidth, b = el.clientHeight; r.setSize(a, b); cam.aspect = a / b; cam.updateProjectionMatrix(); }); ro.observe(el);
    let down: [number, number] | null = null;
    const pick = (e: PointerEvent) => { const b = r.domElement.getBoundingClientRect(); st.ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); const hit = st.ray.intersectObjects(content.children, true).find((x) => x.object.userData.i !== undefined || x.object.parent?.userData.i !== undefined); return hit ? (hit.object.userData.i ?? hit.object.parent!.userData.i) as number : null; };
    const move = (e: PointerEvent) => { const i = pick(e); const b = r.domElement.getBoundingClientRect(); r.domElement.style.cursor = i === null ? "grab" : "pointer"; cb.current.onHover(i, e.clientX - b.left, e.clientY - b.top); };
    const pd = (e: PointerEvent) => { down = [e.clientX, e.clientY]; };
    const pu = (e: PointerEvent) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const i = pick(e); if (i !== null) cb.current.onSelect(i); } down = null; };
    const leave = () => cb.current.onHover(null, 0, 0);
    r.domElement.addEventListener("pointermove", move); r.domElement.addEventListener("pointerdown", pd); r.domElement.addEventListener("pointerup", pu); r.domElement.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(st.raf); ro.disconnect(); ctl.dispose(); scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); }); }); r.dispose(); r.domElement.remove(); S.current = null; };
  }, []);

  // Castles, roads and overlays are rebuilt when the data or a setting changes (99 castles, cheap).
  useEffect(() => {
    const st = S.current; if (!st) return;
    const { content } = st;
    content.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | undefined; if (mat) { (mat as THREE.SpriteMaterial).map?.dispose(); mat.dispose(); } });
    content.clear();
    const stone = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.05 });
    // roads
    for (const c of p.cs) for (const j of c.adjacent_castle_indices) {
      const o = p.g.by.get(j); if (!o || j < c.index) continue; const a = p.pos.get(c.index)!, b = p.pos.get(j)!;
      const fr = o.faction !== c.faction && p.ov.front;
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0], 0.15, a[1]), new THREE.Vector3(b[0], 0.15, b[1])]);
      const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: fr ? 0xff5a3a : 0xe8d8b0, dashSize: 1.6, gapSize: 1.2, transparent: true, opacity: fr ? 0.95 : 0.45 })); line.computeLineDistances(); content.add(line);
    }
    for (const c of p.cs) {
      const [x, z] = p.pos.get(c.index)!, hh = heightOf(c, p.heightBy), col = new THREE.Color(COL[c.faction]);
      const dim = p.fac && c.faction !== p.fac, grp = new THREE.Group(); grp.position.set(x, 0, z); grp.userData.i = c.index; grp.scale.setScalar(0.62);
      const op = dim ? 0.22 : 1;
      const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, ox = 0, oz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(ox, y, oz); m.userData.i = c.index; if (dim) { mat.transparent = true; mat.opacity = op; } grp.add(m); return m; };
      const base = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, emissive: col, emissiveIntensity: p.sel === c.index ? 0.9 : 0.22 });
      mk(new THREE.CylinderGeometry(3.3, 3.6, 0.8, 24), base, 0.4);
      const wall = stone("#8c8473");
      mk(new THREE.BoxGeometry(3.1, hh, 3.1), wall, 0.8 + hh / 2);
      for (const [ox, oz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) { const th = hh * 0.62 + 0.6; mk(new THREE.CylinderGeometry(0.75, 0.85, th, 10), stone("#7a7263"), 0.8 + th / 2, ox, oz); mk(new THREE.ConeGeometry(1.05, 1.3, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }), 0.8 + th + 0.55, ox, oz); }
      mk(new THREE.ConeGeometry(2.4, 2.4, 4), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }), 0.8 + hh + 1.2).rotation.y = Math.PI / 4;
      const pole = mk(new THREE.CylinderGeometry(0.07, 0.07, 3, 6), stone("#cfc6b0"), 0.8 + hh + 3.6); void pole;
      const flag = mk(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }), 0.8 + hh + 4.6, 0.9, 0);
      void flag;
      if (p.ov.strength && c.relative_strength < 0.97) {
        const arc = new THREE.Mesh(new THREE.RingGeometry(4.3, 5.0, 40, 1, Math.PI / 2, -Math.PI * 2 * c.relative_strength), new THREE.MeshBasicMaterial({ color: new THREE.Color(`hsl(${Math.round(120 * (1 - softness(c)))}, 72%, 50%)`), side: THREE.DoubleSide, transparent: true, opacity: dim ? 0.2 : 1 }));
        arc.rotation.x = -Math.PI / 2; arc.position.y = 0.22; arc.userData.i = c.index; grp.add(arc);
      }
      if (p.ov.attack && c.flags?.UnderAttack) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(4, 4.5, 40), new THREE.MeshBasicMaterial({ color: 0xff8a3a, side: THREE.DoubleSide, transparent: true })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; ring.userData.pulse = true; grp.add(ring);
        const fire = new THREE.PointLight(0xff7a30, 60, 20); fire.position.y = hh + 3; grp.add(fire);
      }
      if (p.targets.has(c.index)) { const t = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.18, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffe08a })); t.rotation.x = -Math.PI / 2; t.position.y = 0.5; t.userData.spin = true; t.rotation.order = "XYZ"; grp.add(t); }
      if (p.ov.fresh && hoursSince(c.captured, p.clock) < 24) { const gl = new THREE.Mesh(new THREE.CircleGeometry(6.5, 32), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.18 + 0.4 * (1 - hoursSince(c.captured, p.clock) / 24) })); gl.rotation.x = -Math.PI / 2; gl.position.y = 0.12; grp.add(gl); }
      if (p.sel === c.index) { const s = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.6, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); s.rotation.x = -Math.PI / 2; s.position.y = 0.35; grp.add(s); }
      const lb = label(p.labelFor(c), dim ? "#7c7668" : "#f6ecd0"); lb.position.set(0, hh + 7.2, 0); lb.userData.i = c.index; grp.add(lb);
      content.add(grp);
    }
  }, [p.cs, p.heightBy, p.sel, p.fac, p.targets, p.ov.front, p.ov.attack, p.ov.strength, p.ov.fresh, p.mine, p.pos]);

  return <div ref={host} class="c3d" />;
}
