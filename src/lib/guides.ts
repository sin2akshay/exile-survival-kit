import type { CollectionEntry } from "astro:content";
import { currencyIcon, currencyName, url } from "./site";

export type Farm = CollectionEntry<"farming">;
export const TIER_ORDER = "SABC";
export const bySort = (a: Farm, b: Farm) =>
  TIER_ORDER.indexOf(a.data.tier) - TIER_ORDER.indexOf(b.data.tier) || a.data.title.localeCompare(b.data.title);

export interface DropIcon { src: string; label: string; flag?: "chase" | "unconfirmed" }

/** Icons for a strategy's drops: chase items first, unconfirmed ones last. */
export function dropIcons(d: Farm["data"]): DropIcon[] {
  const rank = (f?: string) => (f === "chase" ? 0 : f === "unconfirmed" ? 2 : 1);
  return d.drops
    .map((x, i) => ({ x, i }))
    .sort((a, b) => rank(a.x.flag) - rank(b.x.flag) || a.i - b.i)
    .map(({ x }) => ({
      src: currencyIcon(x.slug),
      label: (x.label ?? currencyName(x.slug)) + (x.flag === "unconfirmed" ? " (unconfirmed)" : ""),
      flag: x.flag,
    }));
}
/** Drops that count toward a strategy's live value: not chase or unconfirmed ones, and not items the run consumes. */
export const valueSlugs = (d: Farm["data"]) => d.drops.filter((x) => !x.flag && x.group !== "Used").map((x) => x.slug);
export const iconSlug = (d: Farm["data"]) => d.icon ?? d.drops[0]?.slug;
export const farmHref = (e: Farm) => url(`/farming/${e.id}/`);

export interface Meter { label: string; value: string; tone: "good" | "mid" | "bad" }
const LV = ["Low", "Medium", "High"];
const SP = ["Slow", "Medium", "Fast"];
const idx = (v: string) => ["low", "slow", "medium", "high", "fast"].includes(v) ? ({ low: 0, slow: 0, medium: 1, high: 2, fast: 2 } as Record<string, number>)[v] : 1;
const tone = (i: number, goodHigh: boolean): Meter["tone"] => ((goodHigh ? i : 2 - i) === 2 ? "good" : (goodHigh ? i : 2 - i) === 1 ? "mid" : "bad");
/** Labeled meters for investment, speed and risk. Low investment, low risk and fast are the good ends. */
export function meters(d: Farm["data"]): Meter[] {
  const i = idx(d.investment), sp = idx(d.speed), r = idx(d.risk);
  return [
    { label: "Invest", value: LV[i], tone: tone(i, false) },
    { label: "Speed", value: SP[sp], tone: tone(sp, true) },
    { label: "Risk", value: LV[r], tone: tone(r, false) },
  ];
}
