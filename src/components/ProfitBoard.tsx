import Money from "./Money";
import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";
import { craftCost, verdict, type CraftProfit } from "../lib/profit";

export interface ProfitRow { title: string; href?: string; profit: CraftProfit }

type SortId = "best" | "profit" | "cheap";
const SORTS: [SortId, string][] = [["best", "Best return"], ["profit", "Biggest profit"], ["cheap", "Cheapest to start"]];

/** Cost against sale price for one or more crafts, repriced with the live currency rates. */
export default function ProfitBoard({ rows, compact = false }: { rows: ProfitRow[]; compact?: boolean }) {
  const [live, setLive] = useState<Prices | null>(null);
  const unit = useUnit();
  const [sort, setSort] = useState<SortId>("best");
  useEffect(() => { loadPrices().then(setLive); }, []);
  const rates = live ?? { exPerDiv: 312, chaosPerDiv: 24.5 };
  const money = (d: number) => (Math.abs(d) < 0.005 ? "0" : (d < 0 ? "-" : "") + formatPrice(Math.abs(d), rates, unit));
  const list = rows
    .map((r) => { const cost = craftCost(r.profit, live?.divine); const [lo, hi] = r.profit.sell; return { ...r, cost, v: r.profit.untested && verdict(cost, r.profit.sell).id === "good" ? { id: "risky", label: "Profit, untested", rank: 1 } : verdict(cost, r.profit.sell), ret: (lo - cost) / cost, lo, hi }; })
    .sort((a, b) => a.v.rank - b.v.rank || b.ret - a.ret);
  // A range in one currency names it once: "30 to 55 div".
  const span = (a: number, b: number) => {
    if (a === b) return money(a);
    const from = money(a), to = money(b), unit = to.slice(to.lastIndexOf(" "));
    return `${from.endsWith(unit) ? from.slice(0, -unit.length) : from} to ${to}`;
  };
  // The list is already in "best" order; the other two sorts keep it for ties.
  const sorted = sort === "best" ? list : [...list].sort((a, b) => (sort === "profit" ? b.lo - b.cost - (a.lo - a.cost) : a.cost - b.cost));
  const table = (
    <div class="profit-scroll">
      <table>
        <thead><tr><th>Craft</th><th>Cost</th><th>Sells for</th><th>Profit</th><th>Verdict</th></tr></thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.title}>
              <td>{r.href ? <a href={r.href}><Money text={r.title} /></a> : <Money text={r.title} />}{!compact && <small><Money text={`Per ${r.profit.per}. ${r.profit.note}`} /></small>}</td>
              <td data-l="Cost"><Money text={money(r.cost)} /></td>
              <td data-l="Sells for"><Money text={span(r.lo, r.hi)} /></td>
              <td data-l="Profit"><Money text={span(r.lo - r.cost, r.hi - r.cost)} /></td>
              <td><b class={`verdict ${r.v.id}`}>{r.v.label}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  const age = live ? Math.max(0, Math.round((Date.now() / 1000 - live.fetchedAt) / 60)) : null;
  return (
    <div class={compact ? "profit compact" : "profit"}>
      {compact ? (
        <>
          <div class="ptop">
            {list.slice(0, 3).map((r) => (
              <a key={r.title} class="pcard" href={r.href}>
                <b><Money text={r.title} /></b>
                <span class={`pgain ${r.v.id}`}><Money text={`+${span(r.lo - r.cost, r.hi - r.cost)}`} /></span>
                <small><Money text={`Costs ${money(r.cost)}, sells for ${span(r.lo, r.hi)}`} /></small>
              </a>
            ))}
          </div>
          <details>
            <summary>Compare all {list.length} crafts</summary>
            <div class="filters" role="group" aria-label="Sort crafts">
              <span>Sort</span>
              {SORTS.map(([id, label]) => <button type="button" key={id} class={`chip${sort === id ? " on" : ""}`} aria-pressed={sort === id} onClick={() => setSort(id)}>{label}</button>)}
            </div>
            {table}
          </details>
        </>
      ) : table}
      <p class="meta">
        {age === null ? "Using the prices written in the guides." : `Currency costs use live prices, ${age < 90 ? `${age} min` : `${Math.round(age / 60)} h`} old.`}{" "}
        Sale prices are asking prices or sales seen when the guide was written and do not update, so check the trade site first. Averages assume average luck.
      </p>
    </div>
  );
}
