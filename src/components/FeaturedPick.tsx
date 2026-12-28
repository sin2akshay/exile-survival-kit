import Money from "./Money";
import { dropValue, usePrices } from "../lib/rank";
import type { Row } from "./BoardTable";

/** The best low-risk strategy by live drop value. Shows the hand-picked one until prices load, or if they fail. */
export default function FeaturedPick({ rows, fallback }: { rows: Row[]; fallback: number }) {
  const p = usePrices();
  const best = rows.map((r) => ({ r, v: dropValue(r.valueSlugs, p) })).filter((x) => x.r.risk === 1 && x.v !== null).sort((a, b) => b.v! - a.v!)[0];
  const r = best?.r ?? rows[fallback];
  return (
    <a class="feat" href={r.href}>
      <span class="lbl">BEST LOW-RISK PICK</span>
      <div class={`tile lg ${r.tier}`}>{r.icon ? <img src={r.icon} alt="" /> : <span class="ph">?</span>}</div>
      <div><h3><Money text={r.title} /></h3><p><Money text={r.blurb} /></p>
        <div class="drops" style="margin-bottom:.7rem">{r.drops.slice(0, 4).map((d) => <div class={`dr ${d.flag ?? ""}`} title={d.label}><img src={d.src} alt={d.label} /></div>)}
          {r.drops.length > 4 && <div class="dr more">+{r.drops.length - 4}</div>}</div>
        <span class="btn">Open guide</span></div>
    </a>
  );
}
