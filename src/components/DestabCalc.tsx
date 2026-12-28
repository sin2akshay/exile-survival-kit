import Money from "./Money";
import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";
import { currencyIcon, currencyName } from "../lib/site";

// Prices in Divines on 28 Dec 2026, used when live prices are unavailable.
const THESES = [["guatelitzis-thesis", 103.4], ["jiquanis-thesis", 81.07], ["quipolatls-thesis", 9.64], ["citaqualotls-thesis", 0.86]] as const;
const DESTAB = 0.86;
const CORE = 0.04; // a cheap named soul core to use it on

/** What an ancient soul core has to drop at for Core Destabilisers to pay back. */
export default function DestabCalc() {
  const [live, setLive] = useState<Prices | null>(null);
  const unit = useUnit();
  useEffect(() => { loadPrices().then(setLive); }, []);
  const rates = live ?? { exPerDiv: 345, chaosPerDiv: 20 };
  const money = (d: number) => (d < 0 ? "-" : "") + formatPrice(Math.abs(d), rates, unit);
  const rows = THESES.map(([slug, fallback]) => ({ slug, price: live?.divine[slug] ?? fallback }));
  const average = rows.reduce((s, r) => s + r.price, 0) / rows.length;
  const cost = (live?.divine["core-destabiliser"] ?? DESTAB) + CORE;
  const need = cost / average;
  const age = live ? Math.max(0, Math.round((Date.now() / 1000 - live.fetchedAt) / 60)) : null;
  return (
    <div class="profit">
      <p>
        One try costs <b><Money text={money(cost)} /></b>. The average ancient core is worth <b><Money text={money(average)} /></b>. To break even, <b>{(need * 100).toFixed(1)}%</b> of tries must give one.
      </p>
      <div class="profit-scroll">
        <table>
          <thead><tr><th>Ancient cores per 100 tries</th><th>Average back per try</th><th>Profit per try</th></tr></thead>
          <tbody>
            {[1, 2].map((n) => (
              <tr key={n}>
                <td data-l="Ancient cores per 100">{n}</td>
                <td data-l="Back per try"><Money text={money((n / 100) * average)} /></td>
                <td data-l="Profit per try"><Money text={money((n / 100) * average - cost)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="cur-list">
        {rows.map((r) => <span class="cur" key={r.slug}><img src={currencyIcon(r.slug)} alt="" loading="lazy" /><span>{currencyName(r.slug)} <Money text={money(r.price)} /> </span></span>)}
      </p>
      <p class="meta">
        {age === null ? "Using prices from 28 Dec 2026." : `Live prices, ${age < 90 ? `${age} min` : `${Math.round(age / 60)} h`} old.`} Assumes the four ancient cores are equally likely and counts nothing for other results.
      </p>
    </div>
  );
}
