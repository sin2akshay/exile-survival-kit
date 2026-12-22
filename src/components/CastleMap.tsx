import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { HeightBy } from "./Castle3D";
import names from "../data/castle-names.json";
import { COL, FACTIONS, ago, blocks, chokepoints, exposed, garrison, graph, holder, holders, hoursSince, momentum, power, softness, strikeTargets, type Castle, type Faction, type Hist } from "../lib/castles";

// Where the Castle snapshot workflow publishes (see .github/workflows/castles.yml). The sample is the fallback until it has run.
const DATA = "https://raw.githubusercontent.com/sin2akshay/exile-survival-kit/castle-data";
interface Props { base: string; art: string; guide: string }
const OV = [["strength", "Strength gauges"], ["front", "Frontlines"], ["fresh", "Fresh captures"], ["attack", "Under attack"]] as const;
type OvKey = (typeof OV)[number][0];
const W = 200, H = 112;
const nm = (i: number) => (names as Record<string, string>)[String(i)];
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

export default function CastleMap({ base, art, guide }: Props) {
  const [now, setNow] = useState<{ data: Castle[]; meta: { last_update: string; fetched?: string } } | null>(null);
  const [hist, setHist] = useState<Hist | null>(null);
  const [live, setLive] = useState(false);
  const [ov, setOv] = useState<Record<OvKey, boolean>>({ strength: true, front: true, fresh: false, attack: true });
  const [me, setMe] = useState<Faction | null>(null);
  const [fac, setFac] = useState<Faction | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null);
  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "owner" | "power" | "cmdr" | "held">("power");
  const [asc, setAsc] = useState(false);
  const [lf, setLf] = useState<Faction | null>(null);
  const [mode, setMode] = useState<"2d" | "3d">("2d");
  const [C3, setC3] = useState<any>(null);
  const [heightBy, setHeightBy] = useState<HeightBy>("garrison");
  const [win, setWin] = useState<24 | 168>(24);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ pts: Map<number, [number, number]>; moved: number; d0: number; v0: typeof view } | null>(null);

  useEffect(() => {
    try { const s = localStorage.getItem("ck-castle-faction"); if (s && FACTIONS.includes(s as Faction)) setMe(s as Faction); } catch {}
    const get = (u: string) => fetch(u, { cache: "no-cache" }).then((r) => { if (!r.ok) throw 0; return r.json(); });
    get(`${DATA}/now.json`).then((d) => { setNow(d); setLive(true); }).catch(() => get(`${base}/data/castles-sample.json`).then(setNow).catch(() => {}));
    get(`${DATA}/history.json`).then(setHist).catch(() => {});
  }, []);
  useEffect(() => { if (mode === "3d" && !C3) import("./Castle3D").then((m) => setC3(() => m.default)).catch(() => setMode("2d")); }, [mode]);
  const pick = (f: Faction | null) => { setMe(f); try { f ? localStorage.setItem("ck-castle-faction", f) : localStorage.removeItem("ck-castle-faction"); } catch {} };

  const cs = now?.data ?? [];
  const g = useMemo(() => graph(cs), [now]);
  const pos = useMemo(() => (cs.length ? layout(cs) : new Map<number, number[]>()), [now]);

  // Zoom around a point (svg units), clamped so the map never leaves the frame.
  const zoomAt = (cx: number, cy: number, f: number) => setView((v) => {
    const k = Math.max(1, Math.min(6, v.k * f)), r = k / v.k;
    return clampView({ k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r });
  });
  const clampView = (v: { k: number; x: number; y: number }) => ({ k: v.k, x: Math.min(0, Math.max(W - W * v.k, v.x)), y: Math.min(0, Math.max(H - H * v.k, v.y)) });
  const toSvg = (e: { clientX: number; clientY: number }) => { const b = svgRef.current!.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H] as const; };
  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const on = (e: WheelEvent) => { e.preventDefault(); const [x, y] = toSvg(e); zoomAt(x, y, e.deltaY < 0 ? 1.18 : 1 / 1.18); };
    el.addEventListener("wheel", on, { passive: false }); return () => el.removeEventListener("wheel", on);
  }, [now]);
  const down = (e: PointerEvent) => { const d = (drag.current ??= { pts: new Map(), moved: 0, d0: 0, v0: view }); d.pts.set(e.pointerId, [e.clientX, e.clientY]); d.v0 = view; d.moved = 0; if (d.pts.size === 2) { const [a, b] = [...d.pts.values()]; d.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const move = (e: PointerEvent) => {
    const d = drag.current; if (!d || !d.pts.has(e.pointerId)) return;
    const prev = d.pts.get(e.pointerId)!; d.pts.set(e.pointerId, [e.clientX, e.clientY]);
    const b = svgRef.current!.getBoundingClientRect();
    if (d.pts.size === 2) { const [p, q] = [...d.pts.values()]; const dist = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d.d0) { const [cx, cy] = toSvg({ clientX: (p[0] + q[0]) / 2, clientY: (p[1] + q[1]) / 2 }); zoomAt(cx, cy, dist / d.d0); d.d0 = dist; } d.moved = 99; return; }
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved > 6) setView((v) => clampView({ k: v.k, x: v.x + (dx / b.width) * W, y: v.y + (dy / b.height) * H }));
  };
  const up = (e: PointerEvent) => { const d = drag.current; if (!d) return; d.pts.delete(e.pointerId); if (!d.pts.size) setTimeout(() => { if (drag.current && !drag.current.pts.size) drag.current = null; }, 0); };
  const click = (i: number) => { if (!drag.current || drag.current.moved <= 6) setSel(i); };

  if (!now) return <p class="cm-load">Loading castles…</p>;
  const clock = Date.parse(now.meta.fetched ?? now.meta.last_update) || Date.now();
  const counts = Object.fromEntries(FACTIONS.map((f) => [f, cs.filter((c) => c.faction === f).length])) as Record<Faction, number>;
  const hold = holders(cs);
  const hostile = (c: Castle) => g.nb(c).filter((n) => n.faction !== c.faction).length;
  const attacked = cs.filter((c) => c.flags?.UnderAttack);
  const updMin = Math.round((Date.now() - Date.parse(now.meta.fetched ?? now.meta.last_update)) / 60000);
  const targets = me ? strikeTargets(g, cs, me) : [];
  const targetSet = new Set(targets.slice(0, 8).map((t) => t.c.index));
  const mine = me ? exposed(g, cs, me) : [];
  const fallbackTargets = cs.filter((c) => hostile(c) > 0).sort((a, b) => softness(b) - softness(a)).slice(0, 6).map((c) => ({ c, links: hostile(c) }));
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
      <section class="cm-top">
        <div class="cm-fac">
          {FACTIONS.map((f) => (
            <button class={`cm-f ${fac === f ? "on" : ""}`} style={`--c:${COL[f]}`} onClick={() => setFac(fac === f ? null : f)} aria-pressed={fac === f} title="Click to spotlight this faction on the map">
              <img src={`${art}/${f.toLowerCase()}-portrait.webp`} alt="" width="52" height="52" />
              <span class="n">{f}<small>{new Set(cs.filter((c) => c.faction === f).map((c) => holder(c.account))).size} holders · {grabbed[f]} taken in 24 h</small></span>
              <b>{counts[f]}</b>
              <i class="bar"><u style={`width:${(counts[f] / cs.length) * 100}%`} /></i>
            </button>
          ))}
        </div>
        <div class="cm-me" role="group" aria-label="Your faction">
          <span>I fight for</span>
          {FACTIONS.map((f) => <button class={me === f ? "on" : ""} style={`--c:${COL[f]}`} aria-pressed={me === f} onClick={() => pick(me === f ? null : f)}>{f}</button>)}
          <em>{me ? `Targets are ${me} neighbours' weak spots` : "Pick one to get your own attack and defence lists"}</em>
        </div>
      </section>

      <section class="cm-war" aria-label="War report">
        <div class="hd">
          <div>
            <p class="eyebrow">War report</p>
            <h2>{lead ? `${lead} ${war[lead].took - war[lead].lost >= 0 ? "gained" : "lost"} ${Math.abs(war[lead].took - war[lead].lost)} castles` : `${topGrab} took the most castles, ${grabbed[topGrab]} in the last 24 hours`}</h2>
            <p class="lede">{haveWar ? `${evs.length} castles changed hands in the last ${win === 24 ? "24 hours" : "7 days"}${evs.length > 1 ? `, one every ${ago((Math.min(win, tracked || win) / evs.length))}` : ""}.` : `${grabbedAll} castles were last captured in the last 24 hours (${FACTIONS.map((f) => `${f} ${grabbed[f]}`).join(", ")}). Who lost them, and the net gain, fill in from our own saved snapshots${tracked ? ` (tracking for ${ago(tracked)})` : " (tracking starts with the first snapshot)"}.`}</p>
          </div>
          <div class="win" role="group" aria-label="Time window"><button class={win === 24 ? "on" : ""} onClick={() => setWin(24)}>24 hours</button><button class={win === 168 ? "on" : ""} onClick={() => setWin(168)}>7 days</button></div>
        </div>
        <div class="cm-wf">{FACTIONS.map((f) => (
          <div style={`--c:${COL[f]}`}><span class="f">{f}</span><b>{counts[f]}</b>
            <span class="d">{haveWar ? <>took <em>{war[f].took}</em> · lost <em>{war[f].lost}</em> · net <em class={war[f].took - war[f].lost >= 0 ? "good" : "bad"}>{war[f].took - war[f].lost >= 0 ? "+" : ""}{war[f].took - war[f].lost}</em></> : <>{grabbed[f]} taken in 24 h</>}</span>
          </div>
        ))}</div>
      </section>

      <section class="cm-bleed">
        <div class="cm-bar">
          <div class="cm-chips" role="group" aria-label="Map overlays">
            {OV.map(([k, n]) => <button class={`chip ${ov[k] ? "on" : ""}`} aria-pressed={ov[k]} onClick={() => setOv({ ...ov, [k]: !ov[k] })}>{n}</button>)}
          </div>
          <div class="cm-mode" role="group" aria-label="View">
            <button class={mode === "2d" ? "on" : ""} aria-pressed={mode === "2d"} onClick={() => setMode("2d")}>2D map</button>
            <button class={mode === "3d" ? "on" : ""} aria-pressed={mode === "3d"} onClick={() => setMode("3d")}>3D view</button>
            {mode === "3d" && <label>Tower height <select value={heightBy} onChange={(e) => setHeightBy((e.target as HTMLSelectElement).value as HeightBy)}><option value="garrison">Garrison (commanders)</option><option value="strength">Strength</option><option value="softness">Softness (easy targets tall)</option></select></label>}
          </div>
          <div class="cm-meta">{cs.length} castles · {attacked.length} under attack · {live ? `updated ${updMin} min ago` : "sample snapshot"}</div>
        </div>
        <div class="cm-map" onMouseLeave={() => setTip(null)}>
          {mode === "3d" ? (C3 ? <C3 cs={cs} pos={pos} g={g} art={art} clock={clock} heightBy={heightBy} sel={sel} fac={fac} targets={targetSet} mine={me} ov={ov} labelFor={(c: Castle) => nm(c.index) ?? `#${c.index}`} onSelect={setSel} onHover={(i: number | null, x: number, y: number) => setTip(i === null ? null : { i, x, y })} /> : <p class="cm-load3">Loading the 3D view…</p>) : null}
          <svg style={mode === "3d" ? "display:none" : ""} ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of the castles, coloured by faction"
            onPointerDown={down as any} onPointerMove={move as any} onPointerUp={up as any} onPointerCancel={up as any} onDblClick={(e: any) => { const [x, y] = toSvg(e); zoomAt(x, y, 1.8); }}>
            <defs><filter id="cmglow"><feGaussianBlur stdDeviation="1.2" /></filter><radialGradient id="cmvig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0" /><stop offset="100%" stop-color="#000" stop-opacity=".65" /></radialGradient></defs>
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              <image href={`${art}/terrain.webp`} x="0" y="0" width={W} height={H} preserveAspectRatio="none" />
              {cs.flatMap((c) => c.adjacent_castle_indices.filter((j) => j > c.index && g.by.has(j)).map((j) => {
                const o = g.by.get(j)!, p = pos.get(c.index)!, q = pos.get(j)!, fr = o.faction !== c.faction && ov.front;
                return <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={fr ? "#ff5a3a" : "#e8d8b0"} stroke-opacity={fr ? 0.95 : 0.5} stroke-width={fr ? 0.7 : 0.4} stroke-dasharray={fr ? "2 1" : "1 1.2"} />;
              }))}
              {cs.map((c) => {
                const p = pos.get(c.index)!, h = hoursSince(c.captured, clock), dim = fac && c.faction !== fac;
                const k = 0.92 + Math.min(0.3, Math.log10(1 + c.commanders) * 0.13), r = 3.9, a = c.relative_strength * Math.PI * 2, hue = Math.round(120 * (1 - softness(c)));
                const tg = targetSet.has(c.index), mineHere = me && c.faction === me;
                return (
                  <g class="node" transform={`translate(${p[0]} ${p[1]}) scale(${k})`} opacity={dim ? 0.18 : 1} tabIndex={0} role="button" aria-label={`Castle ${c.index}, ${c.faction}, strength ${Math.round(c.relative_strength * 100)} percent, ${c.commanders} commanders`}
                    onClick={() => click(c.index)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(c.index)}
                    onMouseMove={(e) => { const b = (e.currentTarget as SVGGElement).ownerSVGElement!.getBoundingClientRect(); setTip({ i: c.index, x: e.clientX - b.left, y: e.clientY - b.top }); }}>
                    {ov.fresh && h < 24 && <circle r="6.6" fill="#ffd9a0" opacity={0.18 + 0.5 * (1 - h / 24)} filter="url(#cmglow)" />}
                    {ov.attack && c.flags?.UnderAttack && <circle class="ping" r="4" fill="none" stroke="#ff8a3a" stroke-width=".6" />}
                    {tg && <circle r="6.2" fill="none" stroke="#ffe08a" stroke-width=".7" stroke-dasharray="1.6 1.2" class="spin" />}
                    {ov.strength && c.relative_strength < 0.97 && <>
                      <circle r={r} fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1" />
                      <path d={`M0 ${-r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`} fill="none" stroke={`hsl(${hue} 72% 50%)`} stroke-width=".85" stroke-linecap="round" />
                    </>}
                    <circle r="3.3" fill={COL[c.faction]} opacity=".32" filter="url(#cmglow)" />
                    <circle r="2.78" fill="none" stroke={COL[c.faction]} stroke-width={mineHere ? 0.9 : 0.6} />
                    <image href={`${art}/castle.webp`} x="-3.5" y="-3.5" width="7" height="7" />
                    <image class="hov" href={`${art}/castle-hover.webp`} x="-3.5" y="-3.5" width="7" height="7" />
                    {sel === c.index && <circle r="5" fill="none" stroke="#fff" stroke-width=".5" />}
                    <text y="6.4" text-anchor="middle" class="lbl">{view.k >= 2.2 && nm(c.index) ? nm(c.index) : c.index}</text>
                  </g>
                );
              })}
            </g>
            <rect width={W} height={H} fill="url(#cmvig)" pointer-events="none" />
          </svg>
          {mode === "2d" && <div class="cm-zoom">
            <button aria-label="Zoom in" onClick={() => zoomAt(W / 2, H / 2, 1.4)}>+</button>
            <button aria-label="Zoom out" onClick={() => zoomAt(W / 2, H / 2, 1 / 1.4)}>−</button>
            <button aria-label="Reset view" onClick={() => setView({ k: 1, x: 0, y: 0 })}>⌂</button>
          </div>}
          <p class="cm-hint">{mode === "3d" ? "Drag to rotate, scroll or pinch to zoom, right-drag to pan, click a castle for details" : "Scroll or pinch to zoom, drag to pan, click a castle for details"}</p>
          {tip && g.by.get(tip.i) && <Tip c={g.by.get(tip.i)!} x={tip.x} y={tip.y} clock={clock} hostile={hostile(g.by.get(tip.i)!)} />}
          {selC && (
            <div class="cm-det">
              <button class="x" aria-label="Close" onClick={() => setSel(null)}>×</button>
              <h3 style={`color:${COL[selC.faction]}`}>{title(selC.index)}</h3>
              <p class="sub">{selC.faction} · held by {holder(selC.account)}</p>
              <div class="meter"><i style={`width:${selC.relative_strength * 100}%;background:hsl(${Math.round(120 * (1 - softness(selC)))} 70% 42%)`} /><span>{Math.round(selC.relative_strength * 100)}% strength</span></div>
              <p>Commanders <b>{selC.commanders}</b> · held <b>{ago(hoursSince(selC.captured, clock))}</b></p>
              <p>Linked to {g.nb(selC).map((n) => <button class="lnk" style={`color:${COL[n.faction]}`} onClick={() => setSel(n.index)}>#{n.index}</button>)}</p>
              <p class="read">{verdict(selC, hostile(selC), clock)}</p>
              {hist?.castles[selC.index]?.flips ? <p class="mute">{hist.castles[selC.index].flips} captures recorded since tracking began</p> : null}
              <p><a href={guide}>Castle farming guide →</a></p>
            </div>
          )}
        </div>
        <div class="cm-legend"><span><i style="background:#e0b341" />Maraketh</span><span><i style="background:#5b9fe0" />Ezomyte</span><span><i style="background:#4fbf6a" />Karui</span><span class="g"><i />Gauge: strength (green soft, red strong)</span><span class="f"><i />Red dashes: two factions meet</span>{me && <span class="t"><i />Gold ring: strike target for {me}</span>}</div>
      </section>

      <section class="cm-list" aria-label="Castle list">
        <div class="lh">
          <div><p class="eyebrow">Faction influence</p><h2>All castles</h2></div>
          <div class="lc">
            {FACTIONS.map((f) => <button class={lf === f ? "on" : ""} style={`--c:${COL[f]}`} aria-pressed={lf === f} onClick={() => setLf(lf === f ? null : f)}>{f} · {counts[f]}</button>)}
            <input type="search" placeholder="Search name or owner" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} aria-label="Search castles" />
          </div>
        </div>
        <p class="ln">Rarity bonus is about 1% per castle held (the game shows 33% for Ezomyte's 33): {FACTIONS.map((f) => `${f} ${rarity(f)}%`).join(", ")}. {named} of {cs.length} castle names are known so far; the rest show their number. Power is an estimate: strength × 910,000.</p>
        <div class="lt" role="table">
          <div class="tr th" role="row">
            {([["name", "Castle name"], ["owner", "Owner"], ["power", "Power"], ["cmdr", "Protected"], ["held", "Held"]] as const).map(([k, n]) => <button class={sortBy === k ? "on" : ""} onClick={() => sortTo(k)}>{n}{sortBy === k ? (asc ? " ▲" : " ▼") : ""}</button>)}
          </div>
          <div class="body">{rows.map((c) => (
            <div class={`tr ${sel === c.index ? "sel" : ""}`} role="row" tabIndex={0} onClick={() => setSel(c.index)} onKeyDown={(e) => e.key === "Enter" && setSel(c.index)}>
              <span class="nm" style={`--c:${COL[c.faction]}`}>{title(c.index)}{nm(c.index) ? "" : ""}</span>
              <span class="ow">{c.account}</span>
              <span class="pw" style={`color:${c.relative_strength > 0.97 ? "#e8e0cc" : "hsl(" + Math.round(120 * (1 - softness(c))) + " 60% 62%)"}`}>≈{power(c).toLocaleString("en-US")}</span>
              <span class="pr">{c.commanders ? `x${c.commanders.toLocaleString("en-US")}` : ""}</span>
              <span class="hd">{ago(hoursSince(c.captured, clock))}</span>
            </div>
          ))}{!rows.length && <p class="mute">No castle matches.</p>}</div>
        </div>
      </section>

      <section class="cm-ins">
        <h2>What the data says</h2>
        <div class="cm-cards">
          <article class="card wide">
            <h3>{me ? `Strike next, as ${me}` : "Softest castles on a frontline"}</h3>
            <p class="means">{me ? `Enemy castles linked to one of yours, softest first. Gold rings on the map.` : "Pick your faction above to see only the castles you can actually reach."}</p>
            <ul class="rows">{strike.map(({ c, links }) => (
              <li onClick={() => { setSel(c.index); }}><b style={`color:${COL[c.faction]}`}>#{c.index} {c.faction}</b>
                <span>{Math.round(c.relative_strength * 100)}% strength · {c.commanders} commanders · held {ago(hoursSince(c.captured, clock))}{me ? ` · touches ${links} of yours` : ""}</span></li>
            ))}</ul>
          </article>
          {me && (
            <article class="card">
              <h3>Defend first</h3>
              <p class="means">Your own castles that border an enemy and have the thinnest garrisons.</p>
              <ul class="rows">{mine.slice(0, 5).map(({ c, foes }) => <li onClick={() => setSel(c.index)}><b style={`color:${COL[c.faction]}`}>#{c.index}</b><span>{Math.round(c.relative_strength * 100)}% · {c.commanders} cmdr · {foes} hostile link{foes > 1 ? "s" : ""}</span></li>)}{!mine.length && <li><span>None of your castles touch an enemy.</span></li>}</ul>
            </article>
          )}
          <article class="card">
            <h3>Garrisons harden with time</h3>
            <p class="means">Median commanders by how long a castle has been held. Hit new captures before they fill up.</p>
            <div class="hbars">{gar.map((x) => (
              <div><span>{x.label}</span><i><u style={`width:${Math.max(3, (Math.sqrt(x.cmdr) / Math.sqrt(garMax)) * 100)}%`} /></i><b>{x.cmdr}</b><small>{x.n} castles</small></div>
            ))}</div>
          </article>
          <article class="card">
            <h3>Who is taking castles</h3>
            <p class="means">Latest capture of every castle, in 4-hour steps over the last 48 hours. A castle taken twice shows once.</p>
            <svg class="mom" viewBox="0 0 120 50" preserveAspectRatio="none">{mom.map((b, i) => { let y = 48; return FACTIONS.map((f) => { const h = (b[f] / momMax) * 44; y -= h; return <rect x={i * 10 + 1} y={y} width="8" height={h} fill={COL[f]} />; }); })}</svg>
            <div class="axis"><span>48 h ago</span><span>now</span></div>
            <p class="foot">{FACTIONS.map((f) => `${f} ${grabbed[f]}`).join(" · ")} taken in the last 24 h</p>
          </article>
          <article class="card">
            <h3>Chokepoints</h3>
            <p class="means">Castles whose loss would cut part of a faction's linked block off from the rest.</p>
            <ul class="rows">{choke.map(({ c, cut, block }) => <li onClick={() => setSel(c.index)}><b style={`color:${COL[c.faction]}`}>#{c.index} {c.faction}</b><span>cuts off {cut} of {block} castles · {Math.round(c.relative_strength * 100)}% strength</span></li>)}{!choke.length && <li><span>No single castle splits a block right now.</span></li>}</ul>
          </article>
          <article class="card">
            <h3>Territory blocks</h3>
            <p class="means">How connected each faction is. Scattered outposts have no neighbours to lean on.</p>
            <ul class="rows plain">{FACTIONS.map((f) => { const b = blocks(g, cs, f); const lone = b.filter((x) => x.length === 1).length; return <li><b style={`color:${COL[f]}`}>{f}</b><span>largest block {b[0]?.length ?? 0} of {counts[f]} · {b.length} blocks · {lone} lone castles</span></li>; })}</ul>
          </article>
          <article class="card">
            <h3>Who holds the map</h3>
            <p class="means">{hold[0].name} holds {hold[0].list.length} castles. The top five players hold {topShare} of {cs.length}; {singles} players hold exactly one.</p>
            <ul class="rows plain">{hold.slice(0, 6).map((h) => <li><b>{h.name}</b><span>{h.list.length} castles · {[...new Set(h.list.map((c) => c.faction))].join(", ")}</span></li>)}</ul>
          </article>
          <article class="card">
            <h3>Under attack and oldest strongholds</h3>
            <p class="means">{attacked.length ? "Fights happening now." : "No castle is flagged under attack right now."}</p>
            <ul class="rows plain">{attacked.map((c) => <li onClick={() => setSel(c.index)}><b class="bad">#{c.index} {c.faction}</b><span>{Math.round(c.relative_strength * 100)}% strength</span></li>)}
              {oldest && <li onClick={() => setSel(oldest.index)}><b style={`color:${COL[oldest.faction]}`}>#{oldest.index} {oldest.faction}</b><span>untouched for {ago(hoursSince(oldest.captured, clock))}, {oldest.commanders} commanders</span></li>}</ul>
          </article>
          <article class="card wide">
            <h3>Trend and capture log</h3>
            <p class="means">Saved every 15 minutes. These fill in as snapshots build up.</p>
            <div class="cm-spark">{FACTIONS.map((f) => <div style={`--c:${COL[f]}`}><span>{f}</span><b>{counts[f]}</b>{series.length > 1 ? <svg viewBox="0 0 100 24" preserveAspectRatio="none"><polyline points={spark(f)} fill="none" stroke={COL[f]} stroke-width="1.6" vector-effect="non-scaling-stroke" /></svg> : <svg viewBox="0 0 100 24"><line x1="0" y1="12" x2="100" y2="12" stroke={COL[f]} stroke-opacity=".3" stroke-dasharray="2 3" /></svg>}</div>)}</div>
            <ul class="rows plain">{events.length ? events.map((e) => <li onClick={() => setSel(e.i)}><b style={`color:${COL[e.to!]}`}>#{e.i}</b><span>{e.from} to {e.to} · {ago(hoursSince(e.t, clock))} ago{e.by ? ` · ${e.by}` : ""}</span></li>) : <li><span>No captures recorded yet.</span></li>}</ul>
          </article>
        </div>
      </section>
    </div>
  );
}

/** A plain-words read of one castle for the detail card. */
function verdict(c: Castle, hostile: number, clock: number) {
  const s = softness(c), h = hoursSince(c.captured, clock);
  if (c.flags?.UnderAttack) return "Already under attack: someone is on it, expect it to change hands soon.";
  if (s > 0.6) return `Soft. ${c.commanders} commanders at ${Math.round(c.relative_strength * 100)}% strength${hostile ? "; a good attack target" : "; deep inside its own territory, so hard to reach"}.`;
  if (h < 24) return `Newly taken ${ago(h)} ago. Garrisons grow with time held, so this one is easier now than it will be tomorrow.`;
  if (c.commanders > 150) return `Heavily garrisoned (${c.commanders} commanders). Leave it unless you are bringing a large force.`;
  return `Moderate garrison. ${hostile ? `${hostile} hostile link${hostile > 1 ? "s" : ""}, so it sees fighting.` : "Safe behind its own lines."}`;
}

function Tip({ c, x, y, clock, hostile }: { c: Castle; x: number; y: number; clock: number; hostile: number }) {
  return (
    <div class="cm-tip" style={`left:${x + 14}px;top:${y + 14}px`}>
      <h3>{title(c.index)}{nm(c.index) && <small> · #{c.index}</small>}</h3>
      <p class="g">Faction: <span style={`color:${COL[c.faction]}`}>{c.faction}</span></p>
      <p class="g">Owned by: <span class="own">{c.account}</span></p>
      <p class="g">Stationed commanders: <span>{c.commanders}</span></p>
      <p class="g pw">Enemy power: <span>≈{power(c).toLocaleString("en-US")}</span></p>
      <div class="sep" />
      <p>Strength <b>{Math.round(c.relative_strength * 100)}%</b> · held <b>{ago(hoursSince(c.captured, clock))}</b></p>
      <p>Hostile links <b class={hostile ? "bad" : "good"}>{hostile}</b></p>
      {c.flags?.UnderAttack && <p class="bad">Under attack</p>}
      {c.flags?.BloodMoon && <p class="bad">Blood Moon</p>}
    </div>
  );
}
