import { useEffect, useErrorBoundary, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import CastleBoard from "./CastleBoard";
import CastleHero from "./CastleHero";
import CastleBriefing from "./CastleBriefing";
import { nameOf as nm } from "../lib/castle-names";
import { COL, owned, FACTIONS, ago, countCastles, blocks, chokepoints, exposed, garrison, graph, holder, holders, hoursSince, momentum, power, softness, strikeTargets, type Castle, type Faction, type Hist } from "../lib/castles";

// Where the Castle snapshot workflow publishes (see .github/workflows/castles.yml). The sample is the fallback until it has run.
const DATA = "https://raw.githubusercontent.com/sin2akshay/exile-survival-kit/castle-data";
interface Props { base: string; art: string; guide: string }
const OV = [["strength", "Strength gauges"], ["front", "Frontlines"], ["fresh", "Fresh captures"], ["attack", "Under attack"]] as const;
type OvKey = (typeof OV)[number][0];
const W = 200, H = 112;
const NAMES_AT = 2.2; // zoom from which labels show castle names
const FADED = 0.5; // castles outside a search or filter: clearly in the background, still visible
const TR = 4, TC = 8; // tiles of the rendered scene
const title = (i: number) => nm(i) ?? `Castle ${i}`;

// Keeps the game's own castle coordinates but spreads overlapping castles apart so every badge has room.
function layout(cs: Castle[]) {
  const xs = cs.map((c) => c.block_x), ys = cs.map((c) => c.block_y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const home = new Map(cs.map((c) => [c.index, [16 + ((c.block_x - x0) / (x1 - x0)) * 168, 14 + ((y1 - c.block_y) / (y1 - y0)) * 84]]));
  const pos = new Map([...home].map(([k, v]) => [k, [...v]]));
  for (let it = 0; it < 500; it++) {
    for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) {
      const p = pos.get(cs[a].index)!, q = pos.get(cs[b].index)!;
      let dx = q[0] - p[0], dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 0.01;
      if (d < 11) { const f = (11 - d) / 4; dx /= d; dy /= d; p[0] -= dx * f; p[1] -= dy * f; q[0] += dx * f; q[1] += dy * f; }
    }
    for (const c of cs) { const p = pos.get(c.index)!, h = home.get(c.index)!; p[0] = Math.max(8, Math.min(W - 8, p[0] + (h[0] - p[0]) * 0.008)); p[1] = Math.max(8, Math.min(H - 10, p[1] + (h[1] - p[1]) * 0.008)); }
  }
  return pos;
}

// The scene's ground was rendered with a flat, lit spot for each trade-league castle. SSF has a different map, so
// each of its castles takes the spot nearest to where it would sit, then pairs swap while that brings them closer.
function onSpots(file: { pos: Map<number, number[]>; style: Map<number, string> }, cs: Castle[], want: Map<number, number[]>) {
  const spots = [...file.pos.keys()], d = (c: Castle, s: number) => { const a = want.get(c.index)!, b = file.pos.get(s)!; return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; };
  const pairs = cs.flatMap((c) => spots.map((s) => [d(c, s), c.index, s])).sort((a, b) => a[0] - b[0]);
  const at = new Map<number, number>(), used = new Set<number>();
  for (const [, i, s] of pairs) if (!at.has(i) && !used.has(s)) { at.set(i, s); used.add(s); }
  const placed = cs.filter((c) => at.has(c.index));
  for (let pass = 0; pass < 20; pass++) {
    let swapped = false;
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i], b = placed[j], sa = at.get(a.index)!, sb = at.get(b.index)!;
      if (d(a, sb) + d(b, sa) < d(a, sa) + d(b, sb) - 0.01) { at.set(a.index, sb); at.set(b.index, sa); swapped = true; }
    }
    if (!swapped) break;
  }
  const pos = new Map<number, number[]>(), style = new Map<number, string>();
  for (const c of cs) { const s = at.get(c.index); pos.set(c.index, s === undefined ? want.get(c.index)! : file.pos.get(s)!); style.set(c.index, (s !== undefined && file.style.get(s)) || "timber"); }
  return { pos, style };
}

type Cuts = { upm: number; cs: number; items: Record<string, { w: number; h: number; ox: number; oy: number; body: number; mpp: number; fires?: [number, number, number][] }> };
const CSC = (i: number) => 1.34 + ((i * 13) % 7) * 0.035;   // per-castle model scale used in the render

// A crash while drawing shows a message with a retry instead of leaving "Loading" on screen for ever.
export default function CastleMap(props: Props) {
  const [error, reset] = useErrorBoundary((e) => console.error("castle map:", e?.stack ?? e));
  if (error) return <p class="cm-load" role="alert">The castle map hit an error. <button onClick={() => { try { localStorage.removeItem("ck-castles"); } catch {} reset(); }}>Try again</button></p>;
  return <CastleView {...props} />;
}

function CastleView({ base, art, guide }: Props) {
  const [now, setNow] = useState<{ data: Castle[]; meta: { last_update: string; fetched?: string } } | null>(null);
  const [hist, setHist] = useState<Hist | null>(null);
  const [live, setLive] = useState(false);
  const [saved, setSaved] = useState(false);     // showing the copy kept from an earlier visit
  const [failed, setFailed] = useState(false);
  // /castles/?league=ssf shows the SSF war. The server-drawn page only says "Loading", so reading the address here is safe.
  const [ssf] = useState(() => typeof location !== "undefined" && new URLSearchParams(location.search).get("league") === "ssf");
  const [tries, setTries] = useState(0);
  const [ov, setOv] = useState<Record<OvKey, boolean>>({ strength: false, front: true, fresh: false, attack: false });
  const [me, setMe] = useState<Faction | null>(null);
  const [fac, setFac] = useState<Faction | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null);
  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "owner" | "power" | "cmdr" | "held">("power");
  const [asc, setAsc] = useState(false);
  const [lf, setLf] = useState<Faction | null>(null);
  const [mode, setMode] = useState<"map" | "scene">("map");
  const [layoutFile, setScene] = useState<{ pos: Map<number, number[]>; style: Map<number, string> } | null>(null);
  const [cuts, setCuts] = useState<Cuts | null>(null);
  const [win, setWin] = useState<24 | 168>(24);
  // The legend inside the map. In the 3D view: open on a first desktop visit, then as the visitor left it.
  // On the Game map it starts closed every time, so it covers no castles on the whole-map opening.
  const [sceneKey, setSceneKey] = useState(false);
  const [mapKey, setMapKey] = useState(false);
  useEffect(() => { const s = localStorage.getItem("cm-key"); setSceneKey(s ? s === "1" : window.innerWidth >= 700); }, []);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const [pxu, setPxu] = useState(7);
  const [narrow, setNarrow] = useState(false);
  const vbw = useRef(W);   // width of the part of the map the svg shows; narrower than the whole map on phones
  vbw.current = narrow ? H : W;
  const hover = useRef<{ i: number; t: ReturnType<typeof setTimeout> } | null>(null);
  const hoverOff = () => { if (hover.current) clearTimeout(hover.current.t); hover.current = null; setTip(null); };
  useEffect(() => { const f = () => { const n = window.innerWidth < 700; setNarrow(n); const w = svgRef.current?.getBoundingClientRect().width; if (w) setPxu(w / (n ? H : W)); }; f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [!!now]);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ pts: Map<number, [number, number]>; moved: number; d0: number; v0: typeof view } | null>(null);

  useEffect(() => {
    try { const s = localStorage.getItem("ck-castle-faction"); if (s && FACTIONS.includes(s as Faction)) setMe(s as Faction); } catch {}
    const get = (u: string) => fetch(u, { cache: "no-cache", signal: AbortSignal.timeout?.(12000) }).then((r) => { if (!r.ok) throw 0; return r.json(); });
    setFailed(false);
    // live data first, then the copy from the last visit, then (trade only) the sample shipped with the site
    const from = ssf ? `${DATA}/ssf` : DATA, kept = ssf ? "ck-castles-ssf" : "ck-castles";
    get(`${from}/now.json`).then((d) => { setNow(d); setLive(true); setSaved(false); try { localStorage.setItem(kept, JSON.stringify(d)); } catch {} })
      .catch(() => {
        try { const d = JSON.parse(localStorage.getItem(kept) || "null"); if (d?.data?.length) { setNow(d); setSaved(true); return; } } catch {}
        if (ssf) setFailed(true); else get(`${base}/data/castles-sample.json`).then(setNow).catch(() => setFailed(true));
      });
    get(`${from}/history.json`).then(setHist).catch(() => {});
  }, [tries]);
  // /castles/?find=Khatal%20Keep (used by the site search) fills the map's find box and opens a single match
  useEffect(() => {
    const f = new URLSearchParams(location.search).get("find")?.trim();
    if (!now || !f) return;
    setQ(f);
    const m = now.data.filter((c) => `${title(c.index)} ${c.account} ${c.index}`.toLowerCase().includes(f.toLowerCase()));
    if (m.length === 1) { setSel(m[0].index); setTimeout(() => document.querySelector(".cm-map")?.scrollIntoView({ block: "center" }), 100); }
  }, [now]);
  useEffect(() => {
    fetch(`${base}/data/scene-layout.json?v=3`).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => {
      const pos = new Map<number, number[]>(), style = new Map<number, string>();
      for (const [k, v] of Object.entries(d.castles as Record<string, [number, number, string]>)) { pos.set(+k, [v[0] * W, v[1] * H]); style.set(+k, v[2]); }
      setScene({ pos, style }); setMode("scene");
    }).catch(() => {});
  }, []);
  useEffect(() => { fetch(`${art}/scene/cut/cuts.json`).then((r) => { if (!r.ok) throw 0; return r.json(); }).then(setCuts).catch(() => {}); }, []);
  const pick = (f: Faction | null) => { setMe(f); try { f ? localStorage.setItem("ck-castle-faction", f) : localStorage.removeItem("ck-castle-faction"); } catch {} };

  const key = mode === "map" ? mapKey : sceneKey;
  const flipKey = () => { if (mode === "map") setMapKey(!key); else { localStorage.setItem("cm-key", key ? "0" : "1"); setSceneKey(!key); } };
  const cs = now?.data ?? [];
  countCastles(cs);
  const g = useMemo(() => graph(cs), [now]);
  const flatPos = useMemo(() => (cs.length ? layout(cs) : new Map<number, number[]>()), [now]);
  // The layout file lists the castles that existed when the scene was rendered. GGG can add more, so a castle
  // missing from it is placed beside its neighbours, offset the same way as on the flat map.
  const scene = useMemo(() => {
    if (!layoutFile) return null;
    if (ssf) return onSpots(layoutFile, cs, flatPos);
    const pos = new Map(layoutFile.pos), style = new Map(layoutFile.style);
    for (const c of cs) {
      if (pos.has(c.index)) continue;
      const f = flatPos.get(c.index)!, nb = c.adjacent_castle_indices.filter((i) => layoutFile.pos.has(i) && flatPos.has(i));
      const at = nb.length ? nb.map((i) => { const a = layoutFile.pos.get(i)!, b = flatPos.get(i)!; return [a[0] + f[0] - b[0], a[1] + f[1] - b[1]]; }) : [f];
      const avg = (k: number) => at.reduce((s, p) => s + p[k], 0) / at.length;
      pos.set(c.index, [Math.max(8, Math.min(W - 8, avg(0))), Math.max(8, Math.min(H - 10, avg(1)))]);
      style.set(c.index, layoutFile.style.get(nb[0]) ?? "timber");
    }
    return { pos, style };
  }, [now, layoutFile]);
  const pos = mode === "scene" && scene ? scene.pos : flatPos;
  const sceneOn = mode === "scene" && !!scene && !!cuts;
  const wantPx = Math.min(52, Math.max(23, pxu * 7.4));   // castle width on screen with the whole map in view
  // On the whole map the big sprites would cover each other in clusters, so push them (and their nodes) apart.
  // The push eases away as you zoom in, back to each castle's real place.
  const spread = useMemo(() => {
    const out = new Map<number, [number, number]>();
    if (!sceneOn) return out;
    const b = cs.map((c) => { const p = pos.get(c.index)!, tm = scene!.style.get(c.index) === "timber", w = (wantPx / pxu) * (tm ? 1.08 : 1); return { i: c.index, x: p[0], y: p[1], hx: p[0], hy: p[1], hw: w * 0.5, hh: w * 0.43 }; });
    for (let it = 0; it < 260; it++) {
      let moved = false;
      for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
        const A = b[i], B = b[j], dx = B.x - A.x, dy = B.y - A.y, ox = A.hw + B.hw - Math.abs(dx), oy = A.hh + B.hh - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (ox / (A.hw + B.hw) < oy / (A.hh + B.hh)) { const s = (dx < 0 ? -1 : 1) * ox * 0.3; A.x -= s; B.x += s; }
        else { const s = (dy < 0 ? -1 : 1) * oy * 0.3; A.y -= s; B.y += s; }
      }
      for (const A of b) { if (it < 180) { A.x += (A.hx - A.x) * 0.012; A.y += (A.hy - A.y) * 0.012; } A.x = Math.min(W - 6 - A.hw, Math.max(6 + A.hw, A.x)); A.y = Math.min(H - 3 - A.hh, Math.max(3 + A.hh, A.y)); }
      if (!moved) break;
    }
    for (const A of b) out.set(A.i, [A.x - A.hx, A.y - A.hy]);
    return out;
  }, [now, mode, scene, cuts, pxu]);
  // Where a castle sprite and its node go. Sprites are big on the whole map and ease to natural size when zoomed in; the node sits at the castle's foot.
  const seen = (p: number[]) => { const x = p[0] * view.k + view.x, y = p[1] * view.k + view.y, mx = (W - vbw.current) / 2; return x > mx - 10 && x < W - mx + 10 && y > -10 && y < H + 10; };
  const geo = (c: Castle) => {
    const p = pos.get(c.index)!;
    const it = sceneOn ? cuts!.items[`${scene!.style.get(c.index)}${(c.index * 7) % 3}`] : null;
    if (!it || !cuts) return { p, org: p, node: p, wu: 0, upx: 0, it: null as null | Cuts["items"][string] };
    const upx0 = it.mpp * cuts.upm * (CSC(c.index) / cuts.cs), natU = it.body * upx0, natPx = natU * pxu;
    const f1 = Math.max(1, (wantPx * (scene!.style.get(c.index) === "timber" ? 1.08 : 1)) / natPx);
    const e = Math.min(1, Math.max(0, (2.8 - view.k) / 1.8)), f = 1 + (f1 - 1) * e, wu = natU * f;
    const d = spread.get(c.index) ?? [0, 0];
    const org = [p[0] + d[0] * e, p[1] + d[1] * e + 4 * Math.cos((50 * Math.PI) / 180) * cuts.upm];
    return { p, org, node: [org[0], org[1] + 0.26 * wu], wu, upx: upx0 * f, it };
  };

  // Zoom around a point (svg units), clamped so the map never leaves the frame.
  const zoomAt = (cx: number, cy: number, f: number) => setView((v) => {
    const k = Math.max(vbw.current / W, Math.min(6, v.k * f)), r = k / v.k;
    return clampView({ k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r });
  });
  // The visible window of the map is vbw wide and centred; when the map is zoomed out smaller than it, centre it.
  const clampView = (v: { k: number; x: number; y: number }) => {
    const mx = (W - vbw.current) / 2, span = (p: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, p)));
    return { k: v.k, x: span(v.x, W - mx - W * v.k, mx), y: span(v.y, H - H * v.k, 0) };
  };
  const toSvg = (e: { clientX: number; clientY: number }) => { const b = svgRef.current!.getBoundingClientRect(); return [(W - vbw.current) / 2 + ((e.clientX - b.left) / b.width) * vbw.current, ((e.clientY - b.top) / b.height) * H] as const; };
  // Phones: a tap anywhere near a castle picks the nearest one, so the target is about 48 px however small the castle is drawn.
  const tapNearest = (e: { clientX: number; clientY: number }) => {
    const [vx, vy] = toSvg(e), x = (vx - view.x) / view.k, y = (vy - view.y) / view.k;
    let best: number | null = null, bd = 24 / (pxu * view.k);
    for (const c of cs) { const G = geo(c), d = Math.min(Math.hypot(G.org[0] - x, G.org[1] - 0.25 * G.wu - y), Math.hypot(G.node[0] - x, G.node[1] - y)); if (d < bd) { bd = d; best = c.index; } }
    if (best !== null) click(best);
  };
  const opened = useRef(false);
  const homeView = () => {
    // the castle with the most fighting borders around it marks the busiest part of the map
    const front = cs.filter((c) => g.nb(c).some((n) => n.faction !== c.faction));
    let best = [W / 2, H / 2], bs = -1;
    for (const c of front) {
      const p = pos.get(c.index)!;
      const s = front.reduce((a, o) => { const q = pos.get(o.index)!; return a + Math.max(0, 1 - Math.hypot((q[0] - p[0]) / 50, (q[1] - p[1]) / 30)); }, 0);
      if (s > bs) { bs = s; best = p; }
    }
    const k = NAMES_AT;   // open close enough that castles show their names, not numbers
    setView(clampView({ k, x: W / 2 - k * best[0], y: H / 2 - k * best[1] }));
  };
  useEffect(() => {
    if (opened.current || !cs.length || !sceneOn) return;
    opened.current = true;
    if (!/[?&]find=/.test(location.search)) homeView();
  }, [now, sceneOn]);
  const lookAt = (e: any) => {
    const b = (e.currentTarget as SVGSVGElement).getBoundingClientRect(), mx = ((e.clientX - b.left) / b.width) * W, my = ((e.clientY - b.top) / b.height) * H;
    setView((v) => clampView({ k: v.k, x: W / 2 - v.k * mx, y: H / 2 - v.k * my }));
  };
  const showAll = () => { const k = vbw.current / W; setView({ k, x: (W - W * k) / 2, y: (H - H * k) / 2 }); };
  // The Game map always opens on the whole map; going back to the 3D view returns to its own opening zoom.
  useEffect(() => {
    if (mode === "map") { setMapKey(false); showAll(); }
    else if (opened.current) homeView();
  }, [mode, narrow]);
  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const on = (e: WheelEvent) => { e.preventDefault(); hoverOff(); const [x, y] = toSvg(e); zoomAt(x, y, e.deltaY < 0 ? 1.18 : 1 / 1.18); };
    el.addEventListener("wheel", on, { passive: false }); return () => el.removeEventListener("wheel", on);
  }, [now]);
  const down = (e: PointerEvent) => { hoverOff(); const d = (drag.current ??= { pts: new Map(), moved: 0, d0: 0, v0: view }); d.pts.set(e.pointerId, [e.clientX, e.clientY]); d.v0 = view; d.moved = 0; if (d.pts.size === 2) { const [a, b] = [...d.pts.values()]; d.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const move = (e: PointerEvent) => {
    const d = drag.current; if (!d || !d.pts.has(e.pointerId)) return;
    const prev = d.pts.get(e.pointerId)!; d.pts.set(e.pointerId, [e.clientX, e.clientY]);
    const b = svgRef.current!.getBoundingClientRect();
    if (d.pts.size === 2) { const [p, q] = [...d.pts.values()]; const dist = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d.d0) { const [cx, cy] = toSvg({ clientX: (p[0] + q[0]) / 2, clientY: (p[1] + q[1]) / 2 }); zoomAt(cx, cy, dist / d.d0); d.d0 = dist; } d.moved = 99; return; }
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved > 6) setView((v) => clampView({ k: v.k, x: v.x + (dx / b.width) * vbw.current, y: v.y + (dy / b.height) * H }));
  };
  const up = (e: PointerEvent) => { const d = drag.current; if (!d) return; d.pts.delete(e.pointerId); if (!d.pts.size) setTimeout(() => { if (drag.current && !drag.current.pts.size) drag.current = null; }, 0); };
  const click = (i: number) => { if (!drag.current || drag.current.moved <= 6) setSel(i); };

  if (!now) return failed
    ? <p class="cm-load" role="alert">{ssf ? "The SSF castle data didn't load." : "The castle data didn't load."} <button onClick={() => setTries(tries + 1)}>Try again</button>{ssf && <> <a href="?">Show trade</a></>}</p>
    : <p class="cm-load">Loading castles…</p>;
  const showOnMap = (i: number) => { setSel(i); document.querySelector(".cm-map")?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const clock = Date.parse(now.meta.fetched ?? now.meta.last_update) || Date.now();
  const counts = Object.fromEntries(FACTIONS.map((f) => [f, cs.filter((c) => c.faction === f && owned(c)).length])) as Record<Faction, number>;
  const hold = holders(cs);
  const hostile = (c: Castle) => g.nb(c).filter((n) => n.faction !== c.faction).length;
  const attacked = cs.filter((c) => c.flags?.UnderAttack);
  const updMin = Math.round((Date.now() - Date.parse(now.meta.fetched ?? now.meta.last_update)) / 60000);
  const freshCaps = cs.filter((c) => hoursSince(c.captured, clock) < 24);
  // "Under attack" and "Fresh captures" also pick castles out: bring them into view, dim the rest, and say so when there are none.
  const picked = [...(ov.attack ? attacked : []), ...(ov.fresh ? freshCaps : [])];
  const focus = picked.length ? new Set(picked.map((c) => c.index)) : null;
  const age = live ? `data from ${updMin} min ago` : saved ? `saved copy, ${updMin} min old` : "sample snapshot";
  const notes = [
    ov.attack && (attacked.length ? `${attacked.length} castle${attacked.length > 1 ? "s" : ""} under attack` : `No castle is under attack right now (${age})`),
    ov.fresh && (freshCaps.length ? `${freshCaps.length} castle${freshCaps.length > 1 ? "s" : ""} captured in the last 24 hours` : `No castle changed hands in the last 24 hours (${age})`),
  ].filter(Boolean) as string[];
  const fitTo = (ids: number[], maxK = 3) => {
    const ps = ids.map((i) => pos.get(i)!).filter(Boolean);
    if (!ps.length) return;
    const x0 = Math.min(...ps.map((p) => p[0])), x1 = Math.max(...ps.map((p) => p[0])), y0 = Math.min(...ps.map((p) => p[1])), y1 = Math.max(...ps.map((p) => p[1]));
    const k = Math.max(vbw.current / W, Math.min(maxK, vbw.current / (x1 - x0 + 30), H / (y1 - y0 + 30)));
    setView(clampView({ k, x: W / 2 - k * (x0 + x1) / 2, y: H / 2 - k * (y0 + y1) / 2 }));
  };
  const toggle = (k: OvKey) => {
    const on = !ov[k];
    setOv({ ...ov, [k]: on });
    if (on && k === "attack") fitTo(attacked.map((c) => c.index));
    if (on && k === "fresh") fitTo(freshCaps.map((c) => c.index));
  };
  const targets = me ? strikeTargets(g, cs, me) : [];
  const targetSet = new Set(targets.slice(0, 8).map((t) => t.c.index));
  const why = (c: Castle) => {
    const t = targets.slice(0, 8).find((x) => x.c.index === c.index);
    return t ? `Strike target for ${me}: ${Math.round(c.relative_strength * 100)}% strength, next to ${t.links} ${me} castle${t.links > 1 ? "s" : ""}` : "";
  };
  const mine = me ? exposed(g, cs, me) : [];
  const fallbackTargets = cs.filter((c) => owned(c) && hostile(c) > 0).sort((a, b) => softness(b) - softness(a)).slice(0, 6).map((c) => ({ c, links: hostile(c) }));
  const strike = (me ? targets : fallbackTargets).slice(0, 6);
  const choke = chokepoints(g, cs).slice(0, 5);
  const gar = garrison(cs, clock), mom = momentum(cs, clock);
  const momMax = Math.max(1, ...mom.map((b) => b.Maraketh + b.Ezomyte + b.Karui));
  const grabbed = Object.fromEntries(FACTIONS.map((f) => [f, cs.filter((c) => c.faction === f && hoursSince(c.captured, clock) < 24).length])) as Record<Faction, number>;
  const garMax = Math.max(1, ...gar.map((x) => x.cmdr));
  const evs = (hist?.events ?? []).filter((e) => e.k === "capture" && e.from && e.to && hoursSince(e.t, clock) < win);
  const tracked = hist?.since ? hoursSince(hist.since, clock) : 0;
  const war = Object.fromEntries(FACTIONS.map((f) => [f, { took: evs.filter((e) => e.to === f).length, lost: evs.filter((e) => e.from === f).length }])) as Record<Faction, { took: number; lost: number }>;
  const haveWar = evs.length > 0;
  const lead = haveWar ? [...FACTIONS].sort((a, b) => war[b].took - war[b].lost - (war[a].took - war[a].lost))[0] : null;
  const grabbedAll = FACTIONS.reduce((s, f) => s + grabbed[f], 0);
  const topGrab = [...FACTIONS].sort((a, b) => grabbed[b] - grabbed[a])[0];
  const rarity = (f: Faction) => counts[f];
  const rows = cs.filter((c) => (!lf || c.faction === lf) && (!q || `${title(c.index)} ${c.account} ${c.index}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => {
      const v = (c: Castle) => sortBy === "name" ? title(c.index).toLowerCase() : sortBy === "owner" ? c.account.toLowerCase() : sortBy === "power" ? power(c) : sortBy === "cmdr" ? c.commanders : -hoursSince(c.captured, clock);
      const x = v(a), y = v(b); return (x < y ? -1 : x > y ? 1 : b.commanders - a.commanders) * (asc ? 1 : -1);
    });
  const needle = q.trim().toLowerCase();
  const powers = cs.map(power), pLo = Math.min(...powers), pHi = Math.max(...powers, pLo + 1);
  const heat = (c: Castle) => (power(c) - pLo) / (pHi - pLo); // 0 weakest castle on the map, 1 strongest
  const hit = needle ? new Set(cs.filter((c) => `${title(c.index)} ${c.account} ${c.index}`.toLowerCase().includes(needle)).map((c) => c.index)) : null;
  const hitOwners = hit ? new Set(cs.filter((c) => hit.has(c.index)).map((c) => c.account)).size : 0;
  const fitHits = () => {
    if (!hit || !hit.size) return;
    const ps = [...hit].map((i) => pos.get(i)!).filter(Boolean);
    const x0 = Math.min(...ps.map((p) => p[0])), x1 = Math.max(...ps.map((p) => p[0])), y0 = Math.min(...ps.map((p) => p[1])), y1 = Math.max(...ps.map((p) => p[1]));
    const k = Math.max(1, Math.min(4, Math.min(W / (x1 - x0 + 40), H / (y1 - y0 + 30))));
    setView({ k, x: W / 2 - k * (x0 + x1) / 2, y: H / 2 - k * (y0 + y1) / 2 });
    if (hit.size === 1) setSel([...hit][0]);
  };
  const sortTo = (k: typeof sortBy) => { if (k === sortBy) setAsc(!asc); else { setSortBy(k); setAsc(k === "name" || k === "owner"); } };
  const named = cs.filter((c) => nm(c.index)).length;
  const selC = sel !== null ? g.by.get(sel) : undefined;
  const events = (hist?.events ?? []).filter((e) => e.k === "capture").slice(0, 10);
  const series = (hist?.series ?? []).slice(-72);
  const spark = (f: Faction) => { const vs = series.map((s) => s[f] ?? 0), lo = Math.min(...vs), hi = Math.max(...vs, lo + 1); return vs.map((v, i) => `${(i / (vs.length - 1)) * 100},${22 - ((v - lo) / (hi - lo)) * 20}`).join(" "); };
  const topShare = hold.slice(0, 5).reduce((s, h) => s + h.list.length, 0);
  const singles = hold.filter((h) => h.list.length === 1).length;
  const oldest = [...cs].sort((a, b) => Date.parse(a.captured) - Date.parse(b.captured))[0];

  return (
    <div class="cm">

      <section class="cm-bleed">
        <div class="cm-bar">
          <div class="cm-chips" role="group" aria-label="Map overlays">
            {OV.map(([k, n]) => <button class={`chip ${ov[k] ? "on" : ""}`} aria-pressed={ov[k]} onClick={() => toggle(k)}>{n}{k === "attack" ? ` ${attacked.length}` : k === "fresh" ? ` ${freshCaps.length}` : ""}</button>)}
          </div>
          <div class="cm-mode cm-league" role="group" aria-label="League">
            <a class={ssf ? "" : "on"} aria-current={ssf ? undefined : "true"} href="?">Trade</a>
            <a class={ssf ? "on" : ""} aria-current={ssf ? "true" : undefined} href="?league=ssf">SSF</a>
          </div>
          <div class="cm-mode" role="group" aria-label="View">
            <button class={mode === "scene" ? "on" : ""} aria-pressed={mode === "scene"} disabled={!scene} onClick={() => setMode("scene")}>3D view</button>
            <button class={mode === "map" ? "on" : ""} aria-pressed={mode === "map"} onClick={() => setMode("map")}>Game map</button>
          </div>
          <div class="cm-find" role="search">
            <input type="search" value={q} placeholder="Find a player, castle name or number" aria-label="Find on the map"
              onInput={(e) => setQ((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === "Enter") fitHits(); if (e.key === "Escape") setQ(""); }} />
            {hit && <span class="cm-found" aria-live="polite">{hit.size ? `${hit.size} castle${hit.size > 1 ? "s" : ""}${hitOwners > 1 ? ` · ${hitOwners} players` : ""}` : "No match"}</span>}
            {hit && hit.size > 0 && <button type="button" onClick={fitHits}>Show</button>}
            {hit && <button type="button" aria-label="Clear search" onClick={() => setQ("")}>×</button>}
          </div>
          <div class="cm-meta">{cs.length} castles · {attacked.length} under attack · {live ? `updated ${updMin} min ago` : saved ? <>saved copy, {updMin} min old · <button class="lnk" onClick={() => setTries(tries + 1)}>retry</button></> : "sample snapshot"}</div>
        </div>
        {ssf && <p class="cm-ssf">SSF has its own castle war on its own map. Castle names are the trade ones, matched by castle number and not yet checked in SSF. Power is estimated from trade-league readings.</p>}
        <div class="cm-map gframe" onMouseLeave={hoverOff}>
          {notes.length > 0 && <p class="cm-note" role="status">{notes.join(" · ")}</p>}
          <svg ref={svgRef} viewBox={narrow ? `${(W - H) / 2} 0 ${H} ${H}` : `0 0 ${W} ${H}`} role="img" aria-label="Map of the castles, coloured by faction"
            onPointerDown={down as any} onPointerMove={move as any} onPointerUp={up as any} onPointerCancel={up as any} onClick={(e: any) => { if (!narrow) return; tapNearest(e); }} onDblClick={(e: any) => { const [x, y] = toSvg(e); zoomAt(x, y, 1.8); }}>
            <defs><linearGradient id="cmbeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3c0" stop-opacity=".55" /><stop offset=".35" stop-color="#ffd860" stop-opacity=".3" /><stop offset="1" stop-color="#ffd860" stop-opacity="0" /></linearGradient><radialGradient id="cmfoot"><stop offset="0" stop-color="#fff0b0" stop-opacity=".85" /><stop offset=".55" stop-color="#ffd050" stop-opacity=".4" /><stop offset="1" stop-color="#ffd050" stop-opacity="0" /></radialGradient><linearGradient id="cmflg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e8420c" /><stop offset=".55" stop-color="#ff9a28" /><stop offset="1" stop-color="#ffe9a0" /></linearGradient><path id="cmflame" d="M.5 1C.15 .95 .05 .65 .2 .4C.28 .55 .38 .55 .42 .35C.45 .2 .4 .1 .5 0C.62 .12 .62 .3 .72 .42C.85 .6 .85 .95 .5 1Z" /><radialGradient id="cmfire"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95" /><stop offset=".35" stop-color="#ff8a2a" stop-opacity=".55" /><stop offset="1" stop-color="#ff5a10" stop-opacity="0" /></radialGradient><filter id="cmglow"><feGaussianBlur stdDeviation="1.2" /></filter><radialGradient id="cmvig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0" /><stop offset="100%" stop-color="#000" stop-opacity=".65" /></radialGradient></defs>
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              {mode === "scene" ? <>
                <image href={`${art}/scene/overview.webp?v=3`} x="0" y="0" width={W} height={H} preserveAspectRatio="none" />
                {view.k >= 1.8 && Array.from({ length: TR * TC }, (_, n) => {
                  const r = Math.floor(n / TC), c = n % TC, x = (c * W) / TC, y = (r * H) / TR, w = W / TC, h = H / TR;
                  const vx0 = -view.x / view.k, vy0 = -view.y / view.k, vx1 = vx0 + W / view.k, vy1 = vy0 + H / view.k;
                  return x + w > vx0 && x < vx1 && y + h > vy0 && y < vy1 ? <image key={n} href={`${art}/scene/t_${r}_${c}.webp?v=3`} x={x} y={y} width={w + 0.05} height={h + 0.05} preserveAspectRatio="none" /> : null;
                })}
              </> : <>
                <image href={`${art}/terrain.webp`} x="0" y="0" width={W} height={H} preserveAspectRatio="none" />
                {/* heat map: a glow in the holder's colour under each castle, wider and brighter the more power it has */}
                <rect x="0" y="0" width={W} height={H} fill="#05040a" opacity=".45" />
                <defs>{FACTIONS.map((f) => <radialGradient key={f} id={`cmheat-${f}`}><stop offset="0" stop-color={COL[f]} stop-opacity=".95" /><stop offset=".45" stop-color={COL[f]} stop-opacity=".5" /><stop offset="1" stop-color={COL[f]} stop-opacity="0" /></radialGradient>)}</defs>
                <g class="cm-heat" pointer-events="none">{cs.map((c) => { const p = pos.get(c.index)!, t = heat(c); return <circle key={c.index} cx={p[0]} cy={p[1]} r={9 + 8 * t} fill={`url(#cmheat-${c.faction})`} opacity={(fac && c.faction !== fac) ? 0.08 : 0.3 + 0.7 * t} />; })}</g>
              </>}
              {cs.flatMap((c) => c.adjacent_castle_indices.filter((j) => j > c.index && g.by.has(j)).map((j) => {
                const o = g.by.get(j)!, p = geo(c).node, q = geo(o).node, fr = o.faction !== c.faction && ov.front;
                const sc3 = mode === "scene";
                const far = sc3 && Math.hypot(p[0] - q[0], p[1] - q[1]) > 13 && !fr;
                return <g><line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={fr ? "#ff5a3a" : sc3 ? "#e2bd6a" : "#e8d8b0"} stroke-opacity={fr ? 0.95 : sc3 ? 0.8 : 0.5} vector-effect={sc3 ? "non-scaling-stroke" : undefined} stroke-width={sc3 ? (fr ? 2.2 : 1.1) : fr ? 0.7 : 0.4} stroke-dasharray={sc3 ? (fr ? "8 4" : "6 5") : fr ? "2 1" :  "1 1.2"} />
                  {far && <circle cx={(p[0] + q[0]) / 2} cy={(p[1] + q[1]) / 2} r={2.6 / (pxu * view.k)} fill="#b8903f" stroke="#1a1208" stroke-width={0.8 / (pxu * view.k)} />}</g>;
              }))}
              {sceneOn && [...cs].sort((a, b) => geo(a).org[1] - geo(b).org[1]).map((c) => {
                const G = geo(c); if (!G.it) return null;
                const dim = (fac && c.faction !== fac) || (hit && !hit.has(c.index)) || (focus && !focus.has(c.index));
                const glowOp = 0.42 * Math.min(1, Math.max(0.3, (3.2 - view.k) / 1.6));
                return <g key={c.index} opacity={dim ? FADED : 1} pointer-events="none">
                  <circle cx={G.org[0]} cy={G.org[1] - 0.2 * G.wu} r={0.8 * G.wu} fill="url(#cmfire)" opacity={glowOp} />
                  <image href={`${art}/scene/cut/${scene!.style.get(c.index)}${(c.index * 7) % 3}.webp`} x={G.org[0] - G.it.ox * G.upx} y={G.org[1] - G.it.oy * G.upx} width={G.it.w * G.upx} height={G.it.h * G.upx} class={scene!.style.get(c.index) === "timber" ? "cm-timber" : undefined} />
                  {G.it.fires?.map((f, n) => {
                    const h = (8 * f[2] * G.upx) / G.it!.mpp, w = h * 0.62, x = G.org[0] + (f[0] - G.it!.ox) * G.upx, y = G.org[1] + (f[1] - G.it!.oy) * G.upx;
                    return <image key={n} href={`${art}/scene/flame.${view.k >= 1.8 && seen(G.org) ? "webp" : "png"}`} x={x - w / 2} y={y - h * 0.93} width={w} height={h} preserveAspectRatio="none" />;
                  })}
                </g>;
              })}
              {sceneOn && [...targetSet].map((i) => {
                const c = g.by.get(i); if (!c) return null;
                const G = geo(c); if (!G.it) return null;
                const w = G.wu, x = G.node[0], y = G.node[1], dim = (fac && c.faction !== fac) || (hit && !hit.has(i)) || (focus && !focus.has(i));
                return <g key={`beam${i}`} class="cm-beam" opacity={dim ? 0.18 : Math.min(1, Math.max(0.35, (4.5 - view.k) / 2.5))} pointer-events="none">
                  <ellipse cx={x} cy={y - 0.04 * w} rx={0.66 * w} ry={0.27 * w} fill="url(#cmfoot)" />
                  <path d={`M${x - 0.3 * w} ${y}L${x - 0.07 * w} ${y - 2.1 * w}h${0.14 * w}L${x + 0.3 * w} ${y}Z`} fill="url(#cmbeam)" />
                  <path d={`M${x - 0.07 * w} ${y}L${x - 0.015 * w} ${y - 2.3 * w}h${0.03 * w}L${x + 0.07 * w} ${y}Z`} fill="url(#cmbeam)" />
                </g>;
              })}
              {cs.map((c) => {
                const G = geo(c), p = G.node, h = hoursSince(c.captured, clock), dim = (fac && c.faction !== fac) || (hit && !hit.has(c.index)) || (focus && !focus.has(c.index)), found = !!hit && hit.has(c.index);
                const sc = mode === "scene";
                const k = sc ? 1 : 0.92 + Math.min(0.3, Math.log10(1 + c.commanders) * 0.13), r = 3.9, a = c.relative_strength * Math.PI * 2, hue = Math.round(120 * (1 - softness(c)));
                const tg = targetSet.has(c.index), mineHere = me && c.faction === me;
                // Rendered view: the node keeps one screen size at any zoom (counter-scale) and sits in front of the castle sprite.
                const s = sc ? Math.min(8, Math.max(5.5, pxu * 0.9)) / (3.75 * pxu * view.k) : 1 / Math.max(1, view.k / 1.2); // flat badges stop growing when zoomed, so names don't pile up
                const wu = G.wu || 6, cy = sc ? -(0.26 * wu + 0.3 * wu) / s : 0, ring = sc ? (0.62 * wu) / s / 5 : 1;
                const showLbl = !sc || view.k >= 2 || sel === c.index || found || tip?.i === c.index;
                return (
                  <g class="node" transform={`translate(${p[0]} ${p[1]}) scale(${k * s})`} opacity={dim ? FADED : 1} tabIndex={0} role="button" aria-label={`Castle ${c.index}, ${c.faction}, strength ${Math.round(c.relative_strength * 100)} percent, ${c.commanders} commanders`}
                    onClick={() => { if (!narrow) click(c.index); }} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(c.index)}
                    onMouseMove={(e) => {
                      const b = (e.currentTarget as SVGGElement).ownerSVGElement!.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
                      if (narrow || tip?.i === c.index || drag.current) return;
                      if (hover.current) clearTimeout(hover.current.t);
                      hover.current = { i: c.index, t: setTimeout(() => setTip({ i: c.index, x, y }), 550) };
                    }}
                    onMouseLeave={hoverOff}>
                    <circle cy={cy} r={sc ? (0.5 * wu) / s : 4.4} fill="transparent" />
                    <g transform={sc ? `translate(0 ${cy}) scale(${ring})` : undefined}>
                      {ov.fresh && !sc && h < 24 && <circle r="6.6" fill="#ffd9a0" opacity={0.18 + 0.5 * (1 - h / 24)} filter="url(#cmglow)" />}
                      {c.flags?.UnderAttack && <circle class="ping" r="4" fill="none" stroke="#ff8a3a" stroke-width=".6" />}
                      {found && <circle class="ping" r="5.4" fill="none" stroke="#fff4c8" stroke-width=".8" />}
                      {found && <circle r="4.6" fill="none" stroke="#ffd36a" stroke-width=".7" />}
                      {tg && !sc && <circle r="6.2" fill="none" stroke="#ffe08a" stroke-width=".7" stroke-dasharray="1.6 1.2" class="spin" />}
                      {sel === c.index && <circle r="5" fill="none" stroke="#fff" stroke-width=".5" />}
                    </g>
                    <g>
                      {ov.strength && c.relative_strength < 0.97 && <>
                        <circle r={r} fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1" />
                        <path d={`M0 ${-r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`} fill="none" stroke={`hsl(${hue} 72% 50%)`} stroke-width=".85" stroke-linecap="round" />
                      </>}
                      {sc && ov.fresh && h < 24 && <circle r="4.6" fill="none" stroke="#ffe9c4" stroke-width="1" opacity={0.45 + 0.5 * (1 - h / 24)} />}
                      {sc ? <>
                        <circle r={mineHere ? 3 : 2.2} fill={COL[c.faction]} stroke="#0b0806" stroke-width="1" />
                      </> : <>
                        <circle r="3.3" fill={COL[c.faction]} opacity=".32" filter="url(#cmglow)" />
                        <circle r="2.78" fill="none" stroke={COL[c.faction]} stroke-width={mineHere ? 0.9 : 0.6} />
                        <image href={`${art}/castle.webp`} x="-3.5" y="-3.5" width="7" height="7" />
                        <image class="hov" href={`${art}/castle-hover.webp`} x="-3.5" y="-3.5" width="7" height="7" />
                      </>}
                      {showLbl && <text y={sc ? (narrow ? 15 : 19) / (s * view.k * pxu) : 6.4} text-anchor="middle" class="lbl" style={sc ? `font-size:${(narrow ? 12 : 15) / (s * view.k * pxu)}px;stroke-width:${4 / (s * view.k * pxu)}px` : undefined}>{view.k >= NAMES_AT && nm(c.index) ? nm(c.index) : c.index}</text>}
                    </g>
                  </g>
                );
              })}
            </g>
            <rect width={W} height={H} fill="url(#cmvig)" pointer-events="none" />
          </svg>
          <div class={`cm-key ${key ? "open" : ""}`}>
            {key && <ul id="cm-keylist" class="gplate">
              {(["Maraketh", "Ezomyte", "Karui"] as Faction[]).map((f) => <li key={f}><i class="dot" style={`background:${COL[f]}`} />{f} <b>{cs.filter((c) => c.faction === f && owned(c)).length}</b></li>)}
              {mode === "map" && <li class="tipline">Glow: who holds the area. Brighter means more castle power.</li>}
              <li><i class="road" />Road between castles</li>
              {ov.front && <li><i class="front" />Frontline: two factions meet</li>}
              {me && <li><i class={mode === "scene" ? "beam" : "gring"} />{mode === "scene" ? "Gold beam" : "Gold ring"}: strike target for {me}</li>}
              <li><i class="attack" />Under attack</li>
              {ov.fresh && <li><i class="fresh" />Captured in the last 24 hours</li>}
              {ov.strength && <li><i class="gauge" />Strength (green soft, red strong)</li>}
              {!me && <li class="tipline">Press "I fight for" below to see strike targets.</li>}
              <li class="tipline">{narrow ? "Pinch to zoom, drag to move, tap a castle" : "Scroll to zoom, drag to move, click a castle"}</li>
            </ul>}
            <button onClick={flipKey} aria-expanded={key} aria-controls="cm-keylist">Legend {key ? "▾" : "▴"}</button>
          </div>
          <div class="cm-zoom">
            <button aria-label="Zoom in" title="Zoom in" onClick={() => zoomAt(W / 2, H / 2, 1.4)}>+</button>
            <button aria-label="Zoom out" title="Zoom out" onClick={() => zoomAt(W / 2, H / 2, 1 / 1.4)}>−</button>
            <button aria-label="Show whole map" title="Show whole map" onClick={showAll}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" fill="none" stroke="currentColor" stroke-width="2" /></svg></button>
          </div>
          {sceneOn && view.k > (vbw.current / W) * 1.08 && (
            <svg class="cm-mini gplate" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Minimap: click or drag to move the map"
              onPointerDown={(e: any) => { e.currentTarget.setPointerCapture(e.pointerId); hoverOff(); lookAt(e); }} onPointerMove={(e: any) => { if (e.buttons & 1) lookAt(e); }}>
              <image href={`${art}/scene/overview.webp?v=3`} x="0" y="0" width={W} height={H} preserveAspectRatio="none" />
              {cs.map((c) => { const p = pos.get(c.index)!; return <circle key={c.index} cx={p[0]} cy={p[1]} r={hit?.has(c.index) || sel === c.index ? 4.2 : 2.4} fill={sel === c.index ? "#fff" : COL[c.faction]} opacity={hit && !hit.has(c.index) ? 0.2 : 1} />; })}
              <rect x={((W - vbw.current) / 2 - view.x) / view.k} y={-view.y / view.k} width={vbw.current / view.k} height={H / view.k} fill="#fff" fill-opacity=".08" stroke="#ffe9a8" stroke-width="1.6" />
            </svg>
          )}
          {tip && g.by.get(tip.i) && <Tip c={g.by.get(tip.i)!} x={tip.x} y={tip.y} clock={clock} hostile={hostile(g.by.get(tip.i)!)} why={why(g.by.get(tip.i)!)} />}
          {selC && (
            <div class="cm-det gframe sm">
              <button class="x" aria-label="Close" onClick={() => setSel(null)}>×</button>
              <h3 style={`color:${COL[selC.faction]}`}>{title(selC.index)}</h3>
              <p class="sub">{selC.faction} · held by {holder(selC.account)}</p>
              <div class="meter"><i style={`width:${selC.relative_strength * 100}%;background:hsl(${Math.round(120 * (1 - softness(selC)))} 70% 42%)`} /><span>{Math.round(selC.relative_strength * 100)}% strength</span></div>
              <p>Commanders <b>{selC.commanders}</b> · held <b>{ago(hoursSince(selC.captured, clock))}</b></p>
              <p>Linked to {g.nb(selC).map((n) => <button class="lnk" style={`color:${COL[n.faction]}`} onClick={() => setSel(n.index)}>#{n.index}</button>)}</p>
              {why(selC) && <p class="why">{why(selC)}</p>}
              <p class="read">{verdict(selC, hostile(selC), clock)}</p>
              {hist?.castles[selC.index]?.flips ? <p class="mute">{hist.castles[selC.index].flips} captures recorded since tracking began</p> : null}
              <p><a href={guide}>Castle farming guide →</a></p>
            </div>
          )}
        </div>
      </section>

      <CastleBoard cs={cs} g={g} clock={clock} art={art} me={me} sel={sel} onShow={showOnMap} />
      <CastleHero cs={cs} clock={clock} art={art} guide={guide} hist={hist} live={live} updMin={updMin} fac={fac} setFac={setFac} me={me} pick={pick} />
      <CastleBriefing cs={cs} g={g} clock={clock} art={art} me={me} hist={hist} pick={pick} onShow={showOnMap} guide={guide} />
    </div>
  );
}

/** A plain-words read of one castle for the detail card. */
function verdict(c: Castle, hostile: number, clock: number) {
  const s = softness(c), h = hoursSince(c.captured, clock);
  if (!c.account) return "Nobody owns this castle right now, and the in-game list leaves it out of its faction's count.";
  if (c.flags?.UnderAttack) return "Already under attack: someone is on it, expect it to change hands soon.";
  if (s > 0.6) return `Soft. ${c.commanders} commanders at ${Math.round(c.relative_strength * 100)}% strength${hostile ? "; a good attack target" : "; deep inside its own territory, so hard to reach"}.`;
  if (h < 24) return `Newly taken ${ago(h)} ago. Garrisons grow with time held, so this one is easier now than it will be tomorrow.`;
  if (c.commanders > 150) return `Heavily garrisoned (${c.commanders} commanders). Leave it unless you are bringing a large force.`;
  return `Moderate garrison. ${hostile ? `${hostile} hostile link${hostile > 1 ? "s" : ""}, so it sees fighting.` : "Safe behind its own lines."}`;
}

function Tip({ c, x, y, clock, hostile, why }: { c: Castle; x: number; y: number; clock: number; hostile: number; why: string }) {
  // keep the whole card inside the map and on screen: open left of or above the pointer when there is no room
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<[number, number, boolean]>([x + 14, y + 14, false]);
  useLayoutEffect(() => {
    const el = box.current!, host = el.offsetParent as HTMLElement, hb = host.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight, pad = 6;
    const minX = Math.max(0, -hb.left) + pad, minY = Math.max(0, -hb.top) + pad;
    const maxX = Math.min(hb.width, window.innerWidth - hb.left) - pad, maxY = Math.min(hb.height, window.innerHeight - hb.top) - pad;
    const left = x + 14 + w <= maxX ? x + 14 : x - 14 - w, top = y + 14 + h <= maxY ? y + 14 : y - 14 - h;
    setAt([Math.max(minX, Math.min(left, maxX - w)), Math.max(minY, Math.min(top, maxY - h)), true]);
  }, [x, y, c.index]);
  return (
    <div class="cm-tip gplate" ref={box} style={`left:${at[0]}px;top:${at[1]}px;visibility:${at[2] ? "visible" : "hidden"}`}>
      <h3>{title(c.index)}{nm(c.index) && <small> · #{c.index}</small>}</h3>
      <p class="g">Faction: <span style={`color:${COL[c.faction]}`}>{c.faction}</span></p>
      <p class="g">Owned by: <span class="own">{c.account || "No owner"}</span></p>
      <p class="g">Stationed commanders: <span>{c.commanders}</span></p>
      <p class="g pw">Enemy power: <span>≈{power(c).toLocaleString("en-US")}</span></p>
      <div class="sep" />
      <p>Strength <b>{Math.round(c.relative_strength * 100)}%</b> · held <b>{ago(hoursSince(c.captured, clock))}</b></p>
      <p>Hostile links <b class={hostile ? "bad" : "good"}>{hostile}</b></p>
      {why && <p class="why">{why}</p>}
      {c.flags?.UnderAttack && <p class="bad">Under attack</p>}
      {c.flags?.BloodMoon && <p class="bad">Blood Moon</p>}
    </div>
  );
}
