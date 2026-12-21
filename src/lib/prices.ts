// Browser-side live prices from the poe-market-helper static JSON (GitHub Pages).
// Values: `primary_value` is the price of one unit in Divine Orbs.
import { PRICE_API } from "./site";

export interface Prices {
  fetchedAt: number; // unix seconds
  divine: Record<string, number>;
  exPerDiv: number | null;
}

let cached: Promise<Prices | null> | null = null;

export function loadPrices(): Promise<Prices | null> {
  cached ??= (async () => {
    try {
      const [cur, sum] = await Promise.all([
        fetch(`${PRICE_API}/currency/all.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
        fetch(`${PRICE_API}/summary.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      ]);
      const divine: Record<string, number> = {};
      for (const l of cur.lines as { item_id: string; primary_value: number }[]) divine[l.item_id] = l.primary_value;
      divine.divine = 1;
      return { fetchedAt: cur.fetchedAt > 1e11 ? cur.fetchedAt / 1000 : cur.fetchedAt, divine, exPerDiv: sum.exaltedPerDivine ?? null };
    } catch {
      return null;
    }
  })();
  return cached;
}

export function formatPrice(div: number, exPerDiv: number | null): string {
  if (div >= 0.5 || !exPerDiv) return `${+div.toFixed(div >= 10 ? 0 : 2)} div`;
  const ex = div * exPerDiv;
  return `${+ex.toFixed(ex >= 10 ? 0 : 1)} ex`;
}
