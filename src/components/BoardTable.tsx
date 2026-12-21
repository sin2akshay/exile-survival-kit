import { useMemo, useState } from "preact/hooks";

export interface Icon { src: string; label: string; flag?: string }
export interface Row { title: string; href: string; tier: string; blurb: string; invest: number; speed: number; risk: number; build: string; icon: string; drops: Icon[] }

const dots = (n: number) => <span><b>{"●".repeat(n)}</b>{"○".repeat(3 - n)}</span>;
const FILTERS: Record<string, [string, (r: Row) => boolean]> = {
  all: ["All", () => true],
  budget: ["Low investment", (r) => r.invest === 1],
  safe: ["Low risk", (r) => r.risk === 1],
  fast: ["Fast", (r) => r.speed === 3],
};

export default function BoardTable({ rows }: { rows: Row[] }) {
  const [f, setF] = useState("all");
  const shown = useMemo(() => rows.filter(FILTERS[f][1]), [rows, f]);
  return (
    <div>
      <div class="filters" role="group" aria-label="Filter strategies">
        <span>Show</span>
        {Object.entries(FILTERS).map(([k, [label]]) => (
          <button class={`chip ${f === k ? "on" : ""}`} aria-pressed={f === k} onClick={() => setF(k)}>{label}</button>
        ))}
      </div>
      <div class="legend"><span><i></i>Chase item, rare</span><span><i class="m"></i>Reported, not confirmed for 1.0</span></div>
      <table>
        <thead><tr><th>Strategy</th><th>Tier</th><th>What it can drop</th><th class="hide">Invest / speed / risk</th><th class="hide">Needs</th></tr></thead>
        <tbody>
          {shown.map((r) => (
            <tr class="row">
              <td><a class="who" href={r.href}>
                <div class={`tile sm ${r.tier}`}>{r.icon ? <img src={r.icon} alt="" /> : <span class="ph">?</span>}</div>
                <div>{r.title}<small>{r.blurb}</small></div></a></td>
              <td><span class={`tier ${r.tier}`}>{r.tier}</span></td>
              <td>{r.drops.length ? (
                <div class="drops">{r.drops.slice(0, 6).map((d) => <div class={`dr ${d.flag ?? ""}`} title={d.label}><img src={d.src} alt={d.label} /></div>)}
                  {r.drops.length > 6 && <div class="dr more">+{r.drops.length - 6}</div>}</div>
              ) : <span class="none">–</span>}</td>
              <td class="hide dots">{dots(r.invest)} {dots(r.speed)} {dots(r.risk)}</td>
              <td class="hide meta">{r.build}</td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={5} class="meta">No strategies match.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
