import { useEffect, useMemo, useState } from "preact/hooks";

// Where the Castle snapshot workflow publishes (see .github/workflows/castles.yml). The sample is the fallback until it has run.
const DATA = "https://raw.githubusercontent.com/sin2akshay/exile-survival-kit/castle-data";

interface Castle { index: number; block_x: number; block_y: number; captured: string; faction: Faction; account: string; relative_strength: number; commanders: number; adjacent_castle_indices: number[]; flags?: { UnderAttack?: boolean; BloodMoon?: boolean } }
type Faction = "Maraketh" | "Ezomyte" | "Karui";
interface Ev { t: string; i: number; k: "capture" | "attack" | "bloodmoon"; from?: Faction; to?: Faction; by?: string; prev?: string }
interface Hist { castles: Record<string, { flips: number; last: string | null }>; events: Ev[]; series: ({ t: string } & Partial<Record<Faction, number>>)[]; since?: string }
interface Props { base: string; art: string; guide: string }

const FACTIONS: Faction[] = ["Maraketh", "Ezomyte", "Karui"];
const COL: Record<Faction, string> = { Maraketh: "#d9a73a", Ezomyte: "#5b9fe0", Karui: "#4fbf6a" };
const OV = [["strength", "Strength rings"], ["front", "Frontlines"], ["fresh", "Fresh captures"], ["attack", "Under attack"]] as const;
type OvKey = (typeof OV)[number][0];
const LISTS = ["Easy targets", "Under attack", "Captures", "Contested", "Holders"] as const;

const hoursSince = (t: string, now: number) => (now - Date.parse(t)) / 36e5;
const ago = (h: number) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} d`);
const name = (a: string) => a.split("#")[0];
const weak = (c: Castle) => Math.min(1, (1 - c.relative_strength) * 1.3 + Math.max(0, 1 - Math.log10(1 + c.commanders) / 2.4) * 0.5);

// The map keeps the game's own castle coordinates but nudges overlapping castles apart so every badge stays clickable.
function layout(cs: Castle[]) {
  const xs = cs.map((c) => c.block_x), ys = cs.map((c) => c.block_y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const home = new Map(cs.map((c) => [c.index, [7 + ((c.block_x - x0) / (x1 - x0)) * 86, 5 + ((y1 - c.block_y) / (y1 - y0)) * 44]]));
  const pos = new Map([...home].map(([k, v]) => [k, [...v]]));
  for (let it = 0; it < 400; it++) {
    for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) {
      const p = pos.get(cs[a].index)!, q = pos.get(cs[b].index)!;
      let dx = q[0] - p[0], dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 0.01;
      if (d < 4.9) { const f = (4.9 - d) / 4; dx /= d; dy /= d; p[0] -= dx * f; p[1] -= dy * f; q[0] += dx * f; q[1] += dy * f; }
    }
    for (const c of cs) { const p = pos.get(c.index)!, h = home.get(c.index)!; p[0] = Math.max(4, Math.min(96, p[0] + (h[0] - p[0]) * 0.01)); p[1] = Math.max(4, Math.min(50, p[1] + (h[1] - p[1]) * 0.01)); }
  }
  return pos;
}

export default function CastleMap({ base, art, guide }: Props) {
  const [now, setNow] = useState<{ data: Castle[]; meta: { last_update: string; fetched?: string } } | null>(null);
  const [hist, setHist] = useState<Hist | null>(null);
  const [live, setLive] = useState(false);
  const [ov, setOv] = useState<Record<OvKey, boolean>>({ strength: true, front: true, fresh: false, attack: true });
  const [fac, setFac] = useState<Faction | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null);
  const [tab, setTab] = useState<(typeof LISTS)[number]>("Easy targets");
  const [t0] = useState(() => Date.now());

  useEffect(() => {
    const get = (u: string) => fetch(u, { cache: "no-cache" }).then((r) => { if (!r.ok) throw 0; return r.json(); });
    get(`${DATA}/now.json`).then((d) => { setNow(d); setLive(true); }).catch(() => get(`${base}/data/castles-sample.json`).then(setNow).catch(() => {}));
    get(`${DATA}/history.json`).then(setHist).catch(() => {});
  }, []);

  const cs = now?.data ?? [];
  const by = useMemo(() => new Map(cs.map((c) => [c.index, c])), [now]);
  const pos = useMemo(() => (cs.length ? layout(cs) : new Map<number, number[]>()), [now]);
  if (!now) return <p class="cm-load">Loading castles…</p>;
  const clock = Date.parse(now.meta.fetched ?? now.meta.last_update) || t0;

  const counts = Object.fromEntries(FACTIONS.map((f) => [f, cs.filter((c) => c.faction === f).length])) as Record<Faction, number>;
  const holders = (f?: Faction) => { const m = new Map<string, Castle[]>(); for (const c of cs) if (!f || c.faction === f) m.set(name(c.account), [...(m.get(name(c.account)) ?? []), c]); return m; };
  const hostile = (c: Castle) => c.adjacent_castle_indices.filter((j) => by.get(j) && by.get(j)!.faction !== c.faction).length;
  const flips = (c: Castle) => hist?.castles[c.index]?.flips ?? 0;
  const attacked = cs.filter((c) => c.flags?.UnderAttack);
  const events = (hist?.events ?? []).filter((e) => e.k === "capture").slice(0, 12);
  const selC = sel !== null ? by.get(sel) : undefined;
  const updMin = Math.round((Date.now() - Date.parse(now.meta.last_update)) / 60000);

  const rows: { c: Castle; v: string }[] =
    tab === "Easy targets" ? [...cs].sort((a, b) => weak(b) - weak(a)).slice(0, 10).map((c) => ({ c, v: `${Math.round(c.relative_strength * 100)}% · ${c.commanders} cmdr` }))
    : tab === "Under attack" ? attacked.map((c) => ({ c, v: `${Math.round(c.relative_strength * 100)}% strength` }))
    : tab === "Contested" ? [...cs].sort((a, b) => hostile(b) - hostile(a) || flips(b) - flips(a)).slice(0, 10).map((c) => ({ c, v: `${hostile(c)} hostile${flips(c) ? ` · ${flips(c)} flips` : ""}` }))
    : [];

  const series = (hist?.series ?? []).slice(-72);
  const spark = (f: Faction) => {
    if (series.length < 2) return "";
    const vs = series.map((s) => s[f] ?? 0), lo = Math.min(...vs), hi = Math.max(...vs, lo + 1);
    return vs.map((v, i) => `${(i / (vs.length - 1)) * 100},${22 - ((v - lo) / (hi - lo)) * 20}`).join(" ");
  };

  return (
    <div class="cm">
      <section class="cm-fac">
        {FACTIONS.map((f) => {
          const h = holders(f);
          return (
            <button class={`cm-f ${fac === f ? "on" : ""}`} style={`--c:${COL[f]}`} onClick={() => setFac(fac === f ? null : f)} aria-pressed={fac === f}>
              <img src={`${art}/${f.toLowerCase()}-portrait.webp`} alt="" width="48" height="48" />
              <span class="n">{f}<small>{h.size} holders</small></span>
              <b>{counts[f]}</b>
              <i class="bar"><u style={`width:${(counts[f] / cs.length) * 100}%`} /></i>
            </button>
          );
        })}
        <div class="cm-meta">{cs.length} castles · {attacked.length} under attack · {live ? `updated ${updMin} min ago` : "sample snapshot"}</div>
      </section>

      <div class="cm-grid">
        <div>
          <div class="cm-chips" role="group" aria-label="Map overlays">
            {OV.map(([k, n]) => <button class={`chip ${ov[k] ? "on" : ""}`} aria-pressed={ov[k]} onClick={() => setOv({ ...ov, [k]: !ov[k] })}>{n}</button>)}
          </div>
          <div class="cm-frame">
            <div class="cm-stage" onMouseLeave={() => setTip(null)}>
              <img class="bg" src={`${art}/map-parchment.webp`} alt="" />
              <svg viewBox="0 0 100 54.2" role="img" aria-label="Map of the castles, coloured by faction">
                <defs><filter id="cmglow"><feGaussianBlur stdDeviation=".6" /></filter></defs>
                {cs.flatMap((c) => c.adjacent_castle_indices.filter((j) => j > c.index && by.has(j)).map((j) => {
                  const o = by.get(j)!, p = pos.get(c.index)!, q = pos.get(j)!, fr = o.faction !== c.faction && ov.front;
                  return <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={fr ? "#ff5a3a" : "#e8d8b0"} stroke-opacity={fr ? 0.85 : 0.28} stroke-width={fr ? 0.36 : 0.2} stroke-dasharray={fr ? "1 .5" : ".5 .6"} />;
                }))}
                {cs.map((c) => {
                  const p = pos.get(c.index)!, k = 0.95 + Math.min(0.35, Math.log10(1 + c.commanders) * 0.15), h = hoursSince(c.captured, clock);
                  const dim = fac && c.faction !== fac, r = 2.75, a = c.relative_strength * Math.PI * 2;
                  const hue = Math.round(120 * (1 - weak(c)));
                  return (
                    <g class="node" transform={`translate(${p[0]} ${p[1]}) scale(${k})`} opacity={dim ? 0.2 : 1} tabIndex={0} role="button" aria-label={`Castle ${c.index}, ${c.faction}, strength ${Math.round(c.relative_strength * 100)} percent`}
                      onClick={() => setSel(c.index)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(c.index)}
                      onMouseMove={(e) => { const b = (e.currentTarget as SVGGElement).ownerSVGElement!.getBoundingClientRect(); setTip({ i: c.index, x: e.clientX - b.left, y: e.clientY - b.top }); }}>
                      {ov.fresh && h < 24 && <circle r="4.6" fill="#ffd9a0" opacity={0.15 + 0.45 * (1 - h / 24)} filter="url(#cmglow)" />}
                      {ov.attack && c.flags?.UnderAttack && <circle class="ping" r="3" fill="none" stroke="#ff8a3a" stroke-width=".35" />}
                      {ov.strength && c.relative_strength < 0.85 && <>
                        <circle r={r} fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".7" />
                        <path d={`M0 ${-r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`} fill="none" stroke={`hsl(${hue} 70% 50%)`} stroke-width=".5" stroke-linecap="round" />
                      </>}
                      <circle r="2.4" fill={COL[c.faction]} opacity=".3" filter="url(#cmglow)" />
                      <circle r="1.95" fill="none" stroke={COL[c.faction]} stroke-width=".4" />
                      <image href={`${art}/castle.webp`} x="-2.5" y="-2.5" width="5" height="5" />
                      <image class="hov" href={`${art}/castle-hover.webp`} x="-2.5" y="-2.5" width="5" height="5" />
                      {sel === c.index && <circle r="3.3" fill="none" stroke="#fff" stroke-width=".3" />}
                    </g>
                  );
                })}
              </svg>
              {tip && by.get(tip.i) && <Tip c={by.get(tip.i)!} x={tip.x} y={tip.y} clock={clock} hostile={hostile(by.get(tip.i)!)} />}
            </div>
            <img class="frm" src={`${art}/worldmap-frame.webp`} alt="" />
          </div>
          <p class="cm-note">Positions follow GGG's castle coordinates, spread slightly where castles overlap. Ring colour is the owning faction; a gauge around a castle shows its strength (green weak to red strong).</p>
        </div>

        <aside class="cm-side">
          <div class="cm-box">
            <h2>{selC ? `Castle ${selC.index}` : "Castle details"}</h2>
            {selC ? <Detail c={selC} by={by} clock={clock} flips={flips(selC)} pick={setSel} guide={guide} /> : <p class="mute">Click a castle on the map or in a list.</p>}
          </div>
          <div class="cm-box">
            <div class="cm-tabs" role="tablist">{LISTS.map((l) => <button role="tab" class={tab === l ? "on" : ""} aria-selected={tab === l} onClick={() => setTab(l)}>{l}</button>)}</div>
            {tab === "Holders" ? (
              <ul class="cm-list">{[...holders().entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 10).map(([n, l]) => <li><span>{n}</span><em>{l.length} castles</em></li>)}</ul>
            ) : tab === "Captures" ? (
              events.length ? <ul class="cm-list">{events.map((e) => <li onClick={() => setSel(e.i)}><span style={`color:${COL[e.to!]}`}>Castle {e.i}</span><em>{e.from} to {e.to} · {ago(hoursSince(e.t, clock))} ago</em></li>)}</ul>
              : <p class="mute">The log fills as snapshots are saved every 15 minutes. Nothing recorded yet.</p>
            ) : rows.length ? (
              <ul class="cm-list">{rows.map(({ c, v }) => <li onClick={() => setSel(c.index)}><span style={`color:${COL[c.faction]}`}>Castle {c.index}</span><em>{v}</em></li>)}</ul>
            ) : <p class="mute">None right now.</p>}
          </div>
        </aside>
      </div>

      <section class="cm-trend">
        <h2>Faction trend <small>castles held, last {series.length > 1 ? `${Math.round(hoursSince(series[0].t, clock))} hours` : "hours (collecting)"}</small></h2>
        <div class="cm-spark">
          {FACTIONS.map((f) => (
            <div style={`--c:${COL[f]}`}><span>{f}</span><b>{counts[f]}</b>
              {series.length > 1 ? <svg viewBox="0 0 100 24" preserveAspectRatio="none"><polyline points={spark(f)} fill="none" stroke={COL[f]} stroke-width="1.6" vector-effect="non-scaling-stroke" /></svg> : <svg viewBox="0 0 100 24"><line x1="0" y1="12" x2="100" y2="12" stroke={COL[f]} stroke-opacity=".3" stroke-dasharray="2 3" /></svg>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Tip({ c, x, y, clock, hostile }: { c: Castle; x: number; y: number; clock: number; hostile: number }) {
  return (
    <div class="cm-tip" style={`left:${x + 14}px;top:${y + 14}px`}>
      <h3 style={`color:${COL[c.faction]}`}>Castle {c.index}</h3>
      <div class="sub">{c.faction} stronghold · {name(c.account)}</div>
      <p>Strength <b>{Math.round(c.relative_strength * 100)}%</b></p>
      <p>Commanders <b>{c.commanders}</b></p>
      <p>Held for <b>{ago(hoursSince(c.captured, clock))}</b></p>
      <p>Hostile neighbours <b class={hostile ? "bad" : "good"}>{hostile}</b></p>
      {c.flags?.UnderAttack && <p class="bad">Under attack</p>}
      {c.flags?.BloodMoon && <p class="bad">Blood Moon</p>}
    </div>
  );
}

function Detail({ c, by, clock, flips, pick, guide }: { c: Castle; by: Map<number, Castle>; clock: number; flips: number; pick: (i: number) => void; guide: string }) {
  const hue = Math.round(120 * (1 - weak(c)));
  return (
    <div class="cm-det">
      <p><b style={`color:${COL[c.faction]}`}>{c.faction}</b> · held by {name(c.account)}</p>
      <p class="mute">Held {ago(hoursSince(c.captured, clock))} · map block ({c.block_x}, {c.block_y}){flips ? ` · ${flips} flips recorded` : ""}</p>
      <div class="meter" title="Relative strength"><i style={`width:${c.relative_strength * 100}%;background:hsl(${hue} 70% 45%)`} /><span>{Math.round(c.relative_strength * 100)}% strength</span></div>
      <p>Commanders <b>{c.commanders}</b>{c.flags?.UnderAttack ? <> · <b class="bad">Under attack</b></> : null}{c.flags?.BloodMoon ? <> · <b class="bad">Blood Moon</b></> : null}</p>
      <p>Neighbours: {c.adjacent_castle_indices.filter((j) => by.has(j)).map((j) => <button class="lnk" style={`color:${COL[by.get(j)!.faction]}`} onClick={() => pick(j)}>#{j}</button>)}</p>
      <p><a href={guide}>Castle farming guide →</a></p>
    </div>
  );
}
