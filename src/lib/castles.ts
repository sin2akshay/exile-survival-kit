// Pure helpers for the Castles page: types, the "easy target" score and the graph insights computed from GGG's castle data.
export type Faction = "Maraketh" | "Ezomyte" | "Karui";
export interface Castle { index: number; block_x: number; block_y: number; captured: string; faction: Faction; account: string; relative_strength: number; commanders: number; adjacent_castle_indices: number[]; flags?: { UnderAttack?: boolean; BloodMoon?: boolean } }
export interface Ev { t: string; i: number; k: "capture" | "attack" | "bloodmoon"; from?: Faction; to?: Faction; by?: string; prev?: string }
export interface Hist { castles: Record<string, { flips: number; last: string | null }>; events: Ev[]; series: ({ t: string } & Partial<Record<Faction, number>>)[]; since?: string }

export const FACTIONS: Faction[] = ["Maraketh", "Ezomyte", "Karui"];
export const COL: Record<Faction, string> = { Maraketh: "#d9a73a", Ezomyte: "#5b9fe0", Karui: "#4fbf6a" };
export const hoursSince = (t: string, now: number) => Math.max(0, (now - Date.parse(t)) / 36e5);
export const ago = (h: number) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} d`);
export const holder = (a: string) => a.split("#")[0];
/** 0 (fortress) to 1 (wide open): low strength and few commanders. Our own rule of thumb, not a game value. */
export const softness = (c: Castle) => Math.min(1, (1 - c.relative_strength) * 1.3 + Math.max(0, 1 - Math.log10(1 + c.commanders) / 2.4) * 0.5);

export interface Graph { by: Map<number, Castle>; nb: (c: Castle) => Castle[] }
export const graph = (cs: Castle[]): Graph => {
  const by = new Map(cs.map((c) => [c.index, c]));
  return { by, nb: (c) => c.adjacent_castle_indices.map((j) => by.get(j)).filter((x): x is Castle => !!x) };
};

/** Connected blocks of one faction's castles (linked by neighbour lines), largest first. */
export function blocks(g: Graph, cs: Castle[], f: Faction, skip?: number): Castle[][] {
  const mine = cs.filter((c) => c.faction === f && c.index !== skip), seen = new Set<number>(), out: Castle[][] = [];
  for (const s of mine) {
    if (seen.has(s.index)) continue;
    const comp: Castle[] = [], st = [s]; seen.add(s.index);
    while (st.length) { const c = st.pop()!; comp.push(c); for (const n of g.nb(c)) if (n.faction === f && n.index !== skip && !seen.has(n.index)) { seen.add(n.index); st.push(n); } }
    out.push(comp);
  }
  return out.sort((a, b) => b.length - a.length);
}

/** Castles whose loss would cut part of their faction's block off from the rest, with how many castles get cut off. */
export function chokepoints(g: Graph, cs: Castle[]) {
  const out: { c: Castle; cut: number; block: number }[] = [];
  for (const f of FACTIONS) {
    const before = blocks(g, cs, f);
    for (const b of before) for (const c of b) {
      const after = blocks(g, cs, f, c.index).filter((x) => x.some((y) => b.includes(y)));
      if (after.length > 1) out.push({ c, cut: b.length - 1 - after[0].length, block: b.length });
    }
  }
  return out.filter((x) => x.cut > 0).sort((a, b) => b.cut - a.cut || softness(b.c) - softness(a.c));
}

/** Enemy castles linked to `me`'s castles, softest first. `links` is how many of my castles touch it. */
export function strikeTargets(g: Graph, cs: Castle[], me: Faction) {
  const seen = new Map<number, { c: Castle; links: number }>();
  for (const c of cs) if (c.faction === me) for (const n of g.nb(c)) if (n.faction !== me) { const e = seen.get(n.index) ?? { c: n, links: 0 }; e.links++; seen.set(n.index, e); }
  return [...seen.values()].sort((a, b) => softness(b.c) + 0.06 * b.links - (softness(a.c) + 0.06 * a.links));
}
/** My castles that touch an enemy, softest first: the ones to reinforce. */
export function exposed(g: Graph, cs: Castle[], me: Faction) {
  return cs.filter((c) => c.faction === me).map((c) => ({ c, foes: g.nb(c).filter((n) => n.faction !== me).length })).filter((x) => x.foes > 0).sort((a, b) => softness(b.c) - softness(a.c));
}

const BUCKETS: [string, number, number][] = [["First 6 h", 0, 6], ["6 to 24 h", 6, 24], ["1 to 3 days", 24, 72], ["Over 3 days", 72, 1e9]];
/** Commanders and strength by how long a castle has been held: shows how fast garrisons harden. */
export function garrison(cs: Castle[], now: number) {
  return BUCKETS.map(([label, lo, hi]) => {
    const l = cs.filter((c) => { const h = hoursSince(c.captured, now); return h >= lo && h < hi; });
    const med = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
    return { label, n: l.length, cmdr: med(l.map((c) => c.commanders)), str: l.length ? l.reduce((s, c) => s + c.relative_strength, 0) / l.length : 0 };
  });
}

/** Captures per 4-hour bin over the last 48 h, from each castle's latest capture time (a lower bound if a castle changed hands twice). */
export function momentum(cs: Castle[], now: number) {
  const bins = Array.from({ length: 12 }, () => ({ Maraketh: 0, Ezomyte: 0, Karui: 0 }) as Record<Faction, number>);
  for (const c of cs) { const h = hoursSince(c.captured, now); if (h < 48) bins[11 - Math.min(11, Math.floor(h / 4))][c.faction]++; }
  return bins;
}

export function holders(cs: Castle[]) {
  const m = new Map<string, Castle[]>();
  for (const c of cs) m.set(holder(c.account), [...(m.get(holder(c.account)) ?? []), c]);
  return [...m.entries()].map(([name, list]) => ({ name, list })).sort((a, b) => b.list.length - a.list.length);
}

/** The game shows 910,000 as full power; the endpoint's relative_strength looks like power / 910,000, so this is an estimate (about 1 to 3 percent off in the cases we checked). */
export const FULL_POWER = 910000;
export const power = (c: Castle) => Math.round(c.relative_strength * FULL_POWER);

export const MAP_W = 200, MAP_H = 112;
/** Map positions in a 200 x 112 space: the game's own castle coordinates, with overlapping castles spread apart so each has room. */
export function layoutCastles(cs: Castle[]) {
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
    for (const c of cs) { const p = pos.get(c.index)!, h = home.get(c.index)!; p[0] = Math.max(8, Math.min(MAP_W - 8, p[0] + (h[0] - p[0]) * 0.008)); p[1] = Math.max(8, Math.min(MAP_H - 10, p[1] + (h[1] - p[1]) * 0.008)); }
  }
  return pos;
}
