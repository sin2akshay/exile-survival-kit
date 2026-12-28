import Money from "./Money";
import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";
import { reforgeValue } from "../lib/reforge";
import { REFORGE_POOLS } from "../data/reforge";
import { currencyIcon, currencyName } from "../lib/site";

/** Is a 3-into-1 reforge worth it at today's prices? */
export default function ReforgeCalc({ pool }: { pool: string }) {
  const [live, setLive] = useState<Prices | null>(null);
  const unit = useUnit();
  useEffect(() => { loadPrices().then(setLive); }, []);
  const p = REFORGE_POOLS.find((x) => x.id === pool);
  if (!p) return null;
  const rates = live ?? { exPerDiv: 355, chaosPerDiv: 24 };
  const money = (d: number) => (d < 0 ? "-" : "") + formatPrice(Math.abs(d), rates, unit);
  const rows = p.items.map((i) => ({ slug: i.slug, odds: i.odds, price: live?.divine[i.slug] ?? i.fallback })).sort((a, b) => b.price - a.price);
  const r = reforgeValue(rows);
  const [cls, label] =
    r.back <= r.cost ? ["bad", "Loss"]
    : r.verdict.id !== "good" ? ["risky", "Too thin"]
    : p.confirmed ? ["good", "Profit on old odds"] : ["risky", "Profit on paper, test first"];
  const age = live ? Math.max(0, Math.round((Date.now() / 1000 - live.fetchedAt) / 60)) : null;
  return (
    <div class="profit">
      <p>
        Buy <b>{currencyName(r.cheapest.slug)}</b> (cheapest now). One reforge costs <b><Money text={money(r.cost)} /></b> and returns <b><Money text={money(r.back)} /></b> on average:{" "}
        <b><Money text={money(r.back - r.cost)} /></b> a reforge. <b class={`verdict ${cls}`}>{label}</b>
      </p>
      <div class="profit-scroll">
        <table>
          <thead><tr><th>Result</th><th>Price</th><th>Odds</th><th>What to do</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.slug}>
                <td><span class="cur"><img src={currencyIcon(o.slug)} alt="" loading="lazy" /><span>{currencyName(o.slug)}</span></span></td>
                <td data-l="Price"><Money text={money(o.price)} /></td>
                <td data-l="Odds">{(o.odds * 100).toFixed(o.odds < 0.07 ? 0 : 1)}%</td>
                <td data-l="What to do">{o.price >= r.keep ? "Sell" : "Reforge again"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="meta">
        {age === null ? "Using prices from 27 Dec 2026." : `Live prices, ${age < 90 ? `${age} min` : `${Math.round(age / 60)} h`} old.`} <Money text={p.note} /> Buy and sell spread and the gold fee are not included.
      </p>
    </div>
  );
}
