import Money from "./Money";
import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";

interface Props { slug: string; qty?: number; fallbackDivine?: number; exPerDivFallback?: number }

/** Live price chip. Server-renders the price written in the guide, then upgrades to the live one. */
export default function PriceChip({ slug, qty = 1, fallbackDivine, exPerDivFallback = 300 }: Props) {
  const [live, setLive] = useState<Prices | null>(null);
  const unit = useUnit();
  useEffect(() => { loadPrices().then(setLive); }, []);
  const v = slug === "divine" ? 1 : live?.divine[slug];
  if (live && v !== undefined) {
    const ago = Math.max(0, Math.round((Date.now() / 1000 - live.fetchedAt) / 60));
    return <span class="chip price" title={`Live from poe.ninja via market helper, ${ago} min old`}><Money text={formatPrice(v * qty, live, unit)} /></span>;
  }
  if (fallbackDivine === undefined) return <span class="chip price stale" title="Live price unavailable">–</span>;
  return <span class="chip price stale" title="Price written in the guide; live price unavailable"><Money text={`~${formatPrice(fallbackDivine * qty, { exPerDiv: exPerDivFallback, chaosPerDiv: exPerDivFallback / 12 }, unit)}`} /></span>;
}
