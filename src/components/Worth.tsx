import { useEffect, useState } from "preact/hooks";
import Money from "./Money";
import { formatPrice, loadPrices, useUnit, type Prices } from "../lib/prices";

interface Props {
  d?: number; // a dated amount in Divines, or the part of a basket with no live price
  items?: Record<string, number>; // currency slug -> how many, priced live
  fallback?: number; // Divines to show for a basket until live prices load
  per?: number; // divide by this, for a per-hour figure
}

/** An amount of currency written in a guide, shown in the unit picked at the top of the site. */
export default function Worth({ d = 0, items, fallback, per = 1 }: Props) {
  const [live, setLive] = useState<Prices | null>(null);
  const unit = useUnit();
  useEffect(() => { loadPrices().then(setLive); }, []);
  let total: number | undefined = d;
  if (items) {
    const parts = Object.entries(items).map(([slug, n]) => { const v = slug === "divine" ? 1 : live?.divine[slug]; return v === undefined ? undefined : v * n; });
    total = live && parts.every((p) => p !== undefined) ? d + parts.reduce<number>((a, b) => a + b!, 0) : fallback;
  }
  if (total === undefined) return <>–</>;
  return <span class="worth"><Money text={formatPrice(total / per, live ?? { exPerDiv: 346, chaosPerDiv: 19.4 }, unit)} /></span>;
}
