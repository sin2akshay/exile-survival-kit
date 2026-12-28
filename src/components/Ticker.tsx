import Money from "./Money";
import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";

interface Item { slug: string; name: string; icon: string }

/** Live price marquee. Names and icons render first, prices are added once the market data loads. Pauses on hover. */
export default function Ticker({ items }: { items: Item[] }) {
  const [p, setP] = useState<Prices | null>(null);
  const unit = useUnit();
  useEffect(() => { loadPrices().then(setP); }, []);
  const ago = p ? Math.max(0, Math.round((Date.now() / 1000 - p.fetchedAt) / 60)) : null;
  // an orb priced in itself ("Divine 1 div", "Exalted 1 ex") tells the reader nothing, so leave it out
  const shown = items.filter((i) => !(p && p.divine[i.slug] !== undefined && ["divine", "exalted", "chaos"].includes(i.slug) && /^1 (div|ex|c)$/.test(formatPrice(p.divine[i.slug], p, unit))));
  const one = (copy: number) => shown.map((i) => {
    const v = p?.divine[i.slug];
    return <span class="tk" key={i.slug} aria-hidden={copy ? "true" : undefined}><img src={i.icon} alt="" />{i.name} {v !== undefined && <em><Money text={formatPrice(v, p!, unit)} /></em>}</span>;
  });
  return (
    <div class="ticker" role="region" aria-label={`Live prices${ago !== null ? `, updated ${ago} minutes ago` : ""}`} title={ago !== null ? `Prices updated ${ago} min ago. Hover to pause.` : "Hover to pause"} style={`--n:${shown.length}`}>
      <div class="track">{one(0)}{one(1)}</div>
    </div>
  );
}
