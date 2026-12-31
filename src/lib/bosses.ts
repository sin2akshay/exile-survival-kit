// Boss profit maths: what one attempt costs, what it returns on average, and how a run of many attempts can go.
// Data: src/data/bosses.json (entry items, drops, chances). Prices are Divine Orbs.

export interface BossDrop { slug: string; p: number | null; kind: "always" | "pool" | "extra" }
export interface Boss {
  id: string; title: string; mechanic: string; face: string;
  entry: Record<string, number>[];
  drops: BossDrop[];
  basis: "log" | "community" | "old" | "unknown";
  note: string;
  sources: { title: string; url: string }[];
  guide?: string;
  ownCost?: boolean; // the entry item has no market price
  // A rare drop that only pays once per character, so it stays out of averages and bulk runs.
  jackpot?: { slug: string; becomes: string; note: string };
}
export interface BossItem { name: string; kind?: "c" | "u"; key?: string; fallback?: number }

export type Price = (slug: string) => number | null;

/** A drop at or below this chance is a jackpot: most short runs never see it. */
export const RARE = 0.05;

/** Cheapest way in. `null` when no entry option has a market price. */
export function entryCost(boss: Boss, price: Price) {
  let best: { cost: number; items: Record<string, number> } | null = null;
  for (const items of boss.entry) {
    const parts = Object.entries(items);
    if (!parts.length || parts.some(([s]) => price(s) === null)) continue;
    const cost = parts.reduce((sum, [s, n]) => sum + n * price(s)!, 0);
    if (!best || cost < best.cost) best = { cost, items };
  }
  return best;
}

/** The chance of each drop per kill. One item comes from the pool, so estimates adding past 100% are scaled down. */
export function chances(boss: Boss, edited: Record<string, number> = {}) {
  const raw = boss.drops.map((d) => ({ ...d, p: edited[d.slug] ?? d.p }));
  const pool = raw.reduce((s, d) => s + (d.kind === "pool" ? d.p ?? 0 : 0), 0);
  return raw.map((d) => ({ ...d, p: d.p === null ? null : d.kind === "pool" && pool > 1 ? d.p / pool : d.p }));
}

export function returns(drops: BossDrop[], price: Price) {
  let average = 0, common = 0;
  const lines = drops.map((d) => {
    const value = price(d.slug);
    const share = d.p === null || value === null ? 0 : d.p * value;
    average += share;
    if (d.p !== null && d.p > RARE) common += share;
    return { ...d, value, share };
  });
  return { lines, average, common };
}

// A fixed seed, so the same prices always show the same figures.
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays `kills` attempts many times over and reports how the runs ended, as profit in Divines. */
export function runs(drops: BossDrop[], price: Price, cost: number, kills: number, trials = 2000) {
  const rnd = random(1);
  const worth = (d: BossDrop) => price(d.slug) ?? 0;
  const known = drops.filter((d) => d.p !== null && d.p > 0);
  const sure = known.filter((d) => d.kind !== "pool" && d.p! >= 1).reduce((s, d) => s + worth(d), 0);
  const pool = known.filter((d) => d.kind === "pool").map((d) => [d.p!, worth(d)]);
  const extra = known.filter((d) => d.kind !== "pool" && d.p! < 1).map((d) => [d.p!, worth(d)]);
  const out = new Float64Array(trials);
  for (let t = 0; t < trials; t++) {
    let total = 0;
    for (let k = 0; k < kills; k++) {
      total += sure;
      if (pool.length) {
        let r = rnd();
        for (const [p, v] of pool) { if (r < p) { total += v; break; } r -= p; }
      }
      for (const [p, v] of extra) if (rnd() < p) total += v;
    }
    out[t] = total - cost * kills;
  }
  out.sort();
  let lost = 0;
  while (lost < trials && out[lost] < 0) lost++;
  const at = (q: number) => out[Math.min(trials - 1, Math.floor(q * trials))];
  return { loss: lost / trials, bad: at(0.1), typical: at(0.5), good: at(0.9) };
}

/** Judged on the average first, then on how often a run of the chosen size still ends behind. */
export function bossVerdict(cost: number, average: number, loss: number) {
  if (average < cost * 0.9) return { id: "bad", label: "Sell the key", rank: 2 };
  if (average <= cost * 1.1) return { id: "risky", label: "About break even", rank: 1 };
  if (loss > 0.35) return { id: "risky", label: "Gamble", rank: 1 };
  return { id: "good", label: "Worth running", rank: 0 };
}
