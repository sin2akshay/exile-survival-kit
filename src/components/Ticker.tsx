import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, type Prices } from "../lib/prices";

interface Item { slug: string; name: string; icon: string }

/** Live price strip. Renders names and icons first, adds prices once the market data loads. */
export default function Ticker({ items }: { items: Item[] }) {
  const [p, setP] = useState<Prices | null>(null);
  useEffect(() => { loadPrices().then(setP); }, []);
  return (
    <div class="ticker" aria-label="Live prices">
      {items.map((i) => {
        const v = p?.divine[i.slug];
        return (
          <span><img src={i.icon} alt="" />{i.name} {v !== undefined && <em>{formatPrice(v, p!.exPerDiv)}</em>}</span>
        );
      })}
      {p && <span class="meta">updated {Math.max(0, Math.round((Date.now() / 1000 - p.fetchedAt) / 60))} min ago</span>}
    </div>
  );
}
