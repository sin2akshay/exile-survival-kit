import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";

interface Item { slug: string; name: string; icon: string }

/** Live price marquee. Names and icons render first, prices are added once the market data loads. Pauses on hover. */
export default function Ticker({ items }: { items: Item[] }) {
  const [p, setP] = useState<Prices | null>(null);
  const unit = useUnit();
  useEffect(() => { loadPrices().then(setP); }, []);
  const ago = p ? Math.max(0, Math.round((Date.now() / 1000 - p.fetchedAt) / 60)) : null;
  const one = (copy: number) => items.map((i) => {
    const v = p?.divine[i.slug];
    return <span class="tk" aria-hidden={copy ? "true" : undefined}><img src={i.icon} alt="" />{i.name} {v !== undefined && <em>{formatPrice(v, p!, unit)}</em>}</span>;
  });
  return (
    <div class="ticker" role="region" aria-label={`Live prices${ago !== null ? `, updated ${ago} minutes ago` : ""}`} title={ago !== null ? `Prices updated ${ago} min ago. Hover to pause.` : "Hover to pause"} style={`--n:${items.length}`}>
      <div class="track">{one(0)}{one(1)}</div>
    </div>
  );
}
