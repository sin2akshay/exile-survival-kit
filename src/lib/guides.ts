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
export const iconSlug = (d: Farm["data"]) => d.icon ?? d.drops[0]?.slug;
export const farmHref = (e: Farm) => url(`/farming/${e.id}/`);
