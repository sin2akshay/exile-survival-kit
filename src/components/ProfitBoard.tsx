import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";
import { craftCost, verdict, type CraftProfit } from "../lib/profit";

export interface ProfitRow { title: string; href?: string; profit: CraftProfit }

/** Cost against sale price for one or more crafts, repriced with the live currency rates. */
export default function ProfitBoard({ rows }: { rows: ProfitRow[] }) {
  const [live, setLive] = useState<Prices | null>(null);
  const unit = useUnit();
  useEffect(() => { loadPrices().then(setLive); }, []);
  const rates = live ?? { exPerDiv: 312, chaosPerDiv: 24.5 };
  const money = (d: number) => (Math.abs(d) < 0.005 ? "0" : (d < 0 ? "-" : "") + formatPrice(Math.abs(d), rates, unit));
  const list = rows
    .map((r) => { const cost = craftCost(r.profit, live?.divine); const [lo, hi] = r.profit.sell; return { ...r, cost, v: r.profit.untested && verdict(cost, r.profit.sell).id === "good" ? { id: "risky", label: "Profit, untested", rank: 1 } : verdict(cost, r.profit.sell), ret: (lo - cost) / cost, lo, hi }; })
    .sort((a, b) => a.v.rank - b.v.rank || b.ret - a.ret);
  const age = live ? Math.max(0, Math.round((Date.now() / 1000 - live.fetchedAt) / 60)) : null;
  return (
    <div class="profit">
      <div class="profit-scroll">
        <table>
          <thead><tr><th>Craft</th><th>Cost</th><th>Sells for</th><th>Profit</th><th>Verdict</th></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.title}>
                <td>{r.href ? <a href={r.href}>{r.title}</a> : r.title}<small>Per {r.profit.per}. {r.profit.note}</small></td>
                <td data-l="Cost">{money(r.cost)}</td>
                <td data-l="Sells for">{r.lo === r.hi ? money(r.lo) : `${money(r.lo)} to ${money(r.hi)}`}</td>
                <td data-l="Profit">{r.lo === r.hi ? money(r.lo - r.cost) : `${money(r.lo - r.cost)} to ${money(r.hi - r.cost)}`}</td>
                <td><b class={`verdict ${r.v.id}`}>{r.v.label}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="meta">
        {age === null ? "Using the prices written in the guides." : `Currency costs use live prices, ${age < 90 ? `${age} min` : `${Math.round(age / 60)} h`} old.`}{" "}
        Sale prices are asking prices or sales seen when the guide was written and do not update, so check the trade site first. Averages assume average luck.
      </p>
    </div>
  );
}
