import { useEffect, useState } from "preact/hooks";
import { formatPrice, loadPrices } from "../lib/prices";

interface Props { slug: string; qty?: number; fallbackDivine?: number; exPerDivFallback?: number }

/** Live price chip. Server-renders the price written in the guide, then upgrades to the live one. */
export default function PriceChip({ slug, qty = 1, fallbackDivine, exPerDivFallback = 300 }: Props) {
  const [state, setState] = useState<{ text: string; live: boolean; title: string } | null>(null);
  useEffect(() => {
    loadPrices().then((p) => {
      const v = p?.divine[slug];
      if (p && v !== undefined) {
        const ago = Math.max(0, Math.round((Date.now() / 1000 - p.fetchedAt) / 60));
        setState({ text: formatPrice(v * qty, p.exPerDiv), live: true, title: `Live from poe.ninja via market helper, ${ago} min old` });
      }
    });
  }, [slug, qty]);
  if (state) return <span class="chip price" title={state.title}>{state.text}</span>;
  if (fallbackDivine === undefined) return <span class="chip price stale" title="Live price unavailable">–</span>;
  return <span class="chip price stale" title="Price written in the guide; live price unavailable">~{formatPrice(fallbackDivine * qty, exPerDivFallback)}</span>;
}
