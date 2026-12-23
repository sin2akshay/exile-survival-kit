// Ranks farming strategies by live prices. A strategy's "live value" is the average price of its three priciest
// regular drops (chase, unconfirmed and input items are left out by the caller). It is not profit per hour:
// drop rates are not known. Fewer than three priced drops means no value, so one lucky price can't top the list.
import { useEffect, useState } from "preact/hooks";
import { loadPrices, type Prices } from "./prices";

export const TOP_N = 3;
export function dropValue(slugs: string[], p: Prices | null | undefined): number | null {
  if (!p) return null;
  const v = [...new Set(slugs)].map((s) => p.divine[s]).filter((x) => x > 0).sort((a, b) => b - a);
  return v.length >= TOP_N ? v.slice(0, TOP_N).reduce((a, b) => a + b, 0) / TOP_N : null;
}
/** How old the price data is, in words. `stale` after two hours, because the feed is meant to be hourly. */
export function priceAge(fetchedAt: number, now = Date.now()) {
  const m = Math.max(0, Math.round((now / 1000 - fetchedAt) / 60));
  return { text: m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`, stale: m > 120 };
}
export function priceNote(p: Prices | null | undefined): { text: string; stale: boolean } {
  if (p === undefined) return { text: "Loading live prices…", stale: false };
  if (p === null) return { text: "Live prices are unavailable, so this is in tier order.", stale: true };
  const a = priceAge(p.fetchedAt);
  return { text: a.stale ? `Prices are ${a.text} old.` : `Prices updated ${a.text} ago.`, stale: a.stale };
}
/** undefined while loading, null if the price feed can't be read. */
export function usePrices() {
  const [p, setP] = useState<Prices | null | undefined>(undefined);
  useEffect(() => { loadPrices().then(setP); }, []);
  return p;
}
