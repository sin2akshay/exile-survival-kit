import Money from "./Money";
import { useMemo, useState } from "preact/hooks";
import { formatPrice, useUnit } from "../lib/prices";
import { dropValue, priceNote, usePrices } from "../lib/rank";

export interface Icon { src: string; label: string; flag?: string }
export interface Meter { label: string; value: string; tone: string }
export interface Row { title: string; href: string; tier: string; blurb: string; invest: number; speed: number; risk: number; meters: Meter[]; build: string; icon: string; drops: Icon[]; incomplete?: boolean; methods?: { title: string; href: string }[]; valueSlugs: string[] }

const FILTERS: Record<string, [string, (r: Row) => boolean]> = {
  all: ["All", () => true],
  budget: ["Low investment", (r) => r.invest === 1],
  safe: ["Low risk", (r) => r.risk === 1],
  fast: ["Fast", (r) => r.speed === 3],
};

export default function BoardTable({ rows }: { rows: Row[] }) {
  const [f, setF] = useState("all");
  const [sort, setSort] = useState<"value" | "tier">("value");
  const p = usePrices(), unit = useUnit(), note = priceNote(p);
  const shown = useMemo(() => {
    const list = rows.filter(FILTERS[f][1]).map((r) => ({ r, v: dropValue(r.valueSlugs, p) }));
    // rows arrive in tier order; the sort is stable, so ties and unpriced strategies keep it
    return sort === "value" ? list.sort((a, b) => (b.v ?? -1) - (a.v ?? -1)) : list;
  }, [rows, f, p, sort]);
  return (
    <div>
      <div class="filters" role="group" aria-label="Filter strategies">
        <span>Show</span>
        {Object.entries(FILTERS).map(([k, [label]]) => (
          <button class={`chip ${f === k ? "on" : ""}`} aria-pressed={f === k} onClick={() => setF(k)}>{label}</button>
        ))}
        <span class="sortlbl">Sort by</span>
        {(["value", "tier"] as const).map((k) => <button class={`chip ${sort === k ? "on" : ""}`} aria-pressed={sort === k} onClick={() => setSort(k)}>{k === "value" ? "Live value" : "Tier"}</button>)}
      </div>
      <p class={`asof ${note.stale ? "stale" : ""}`} aria-live="polite">{note.text} Live value is the average price of a strategy's three priciest regular drops, not profit per hour.</p>
      <div class="legend"><span><i></i>Chase item, rare</span><span><i class="m"></i>Reported, not confirmed for 1.0</span></div>
      <table>
        <thead><tr><th>Strategy</th><th class="valhead">Tier, live value</th><th>What it can drop</th><th class="hide">Cost, speed and risk</th><th class="hide">Needs</th></tr></thead>
        <tbody>
          {shown.map(({ r, v }) => (
            <tr class="row" key={r.href}>
              <td><a class="who" href={r.href}>
                <div class={`tile sm ${r.tier}`}>{r.icon ? <img src={r.icon} alt="" /> : <span class="ph">?</span>}</div>
                <div><Money text={r.title} />{r.incomplete && <span class="wip">Not finished</span>}<small><Money text={r.blurb} /></small></div></a>
                {r.methods && r.methods.length > 0 && <div class="mlinks">{r.methods.map((m) => <a href={m.href}><Money text={m.title} /></a>)}</div>}</td>
              <td class="valcell"><span class={`tier ${r.tier}`}>{r.tier}</span><b class="val"><Money text={v !== null ? formatPrice(v, p!, unit) : "–"} /></b></td>
              <td>{r.drops.length ? (
                <div class="drops">{r.drops.slice(0, 6).map((d) => <div class={`dr ${d.flag ?? ""}`} title={d.label}><img src={d.src} alt={d.label} /></div>)}
                  {r.drops.length > 6 && <div class="dr more">+{r.drops.length - 6}</div>}</div>
              ) : <span class="none">Drop list not written yet</span>}</td>
              <td class="hide"><div class="meters">{r.meters.map((m) => <span class={`pm ${m.tone}`}><small>{m.label}</small> <Money text={m.value} /></span>)}</div></td>
              <td class="hide meta"><Money text={r.build} /></td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={5} class="meta">No strategies match.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
