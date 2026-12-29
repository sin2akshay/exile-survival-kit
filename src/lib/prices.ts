// Browser-side live prices from the poe-market-helper static JSON (GitHub Pages).
// Values: `primary_value` is the price of one unit in Divine Orbs.
import { PRICE_API } from "./site";

import { useEffect, useState } from "preact/hooks";

export interface Prices {
  fetchedAt: number; // unix seconds
  divine: Record<string, number>;
  exPerDiv: number | null;
  chaosPerDiv: number | null;
}
export type Unit = "exalted" | "chaos" | "divine";
export interface Rates { exPerDiv: number | null; chaosPerDiv: number | null }
export const UNITS: { id: Unit; label: string; icon: string }[] = [
  { id: "exalted", label: "Exalted Orbs", icon: "exalted" },
  { id: "chaos", label: "Chaos Orbs", icon: "chaos" },
  { id: "divine", label: "Divine Orbs", icon: "divine" },
];
const KEY = "esk-price-unit";
export function getUnit(): Unit {
  try { const u = localStorage.getItem(KEY); if (u === "exalted" || u === "chaos" || u === "divine") return u; } catch {}
  return "divine";
}
export function setUnit(u: Unit) {
  try { localStorage.setItem(KEY, u); } catch {}
  window.dispatchEvent(new Event("esk-unit"));
}
/** The unit the reader picked, kept in sync across every price on the page. */
export function useUnit(): Unit {
  const [u, setU] = useState<Unit>("divine");
  useEffect(() => { setU(getUnit()); const f = () => setU(getUnit()); window.addEventListener("esk-unit", f); return () => window.removeEventListener("esk-unit", f); }, []);
  return u;
}

const feeds = new Map<string, Promise<any>>();
/** One market helper file, fetched once per page however many parts of it ask. */
export function feed(path: string): Promise<any> {
  let f = feeds.get(path);
  if (!f) feeds.set(path, (f = fetch(`${PRICE_API}/${path}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))));
  return f;
}

let cached: Promise<Prices | null> | null = null;

export function loadPrices(): Promise<Prices | null> {
  cached ??= (async () => {
    try {
      const [cur, sum] = await Promise.all([feed("currency/all.json"), feed("summary.json")]);
      const divine: Record<string, number> = {};
      for (const l of cur.lines as { item_id: string; primary_value: number }[]) divine[l.item_id] = l.primary_value;
      divine.divine = 1;
      divine["gemcutters-prism"] ??= divine.gcp; // the market feed uses the trade short name
      return { fetchedAt: cur.fetchedAt > 1e11 ? cur.fetchedAt / 1000 : cur.fetchedAt, divine, exPerDiv: sum.exaltedPerDivine ?? null, chaosPerDiv: sum.chaosPerDivine ?? null };
    } catch {
      return null;
    }
  })();
  return cached;
}

const trim = (n: number, d: number) => n.toFixed(d).replace(/\.?0+$/, "");
const num = (n: number) => (n >= 100 ? Math.round(n).toLocaleString("en") : n >= 10 ? trim(n, 1) : n >= 1 ? trim(n, 2) : n >= 0.01 ? trim(n, 3) : "<0.01");
/** Price of something worth `div` Divine Orbs, shown in the reader's chosen unit. */
export function formatPrice(div: number, rates: Rates, unit: Unit = "divine"): string {
  if (unit === "exalted" && rates.exPerDiv) return `${num(div * rates.exPerDiv)} ex`;
  if (unit === "chaos" && rates.chaosPerDiv) return `${num(div * rates.chaosPerDiv)} c`;
  if (div < 0.05 && rates.exPerDiv) return `${num(div * rates.exPerDiv)} ex`;
  return `${num(div)} div`;
}
