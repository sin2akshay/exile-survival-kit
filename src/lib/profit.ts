export interface CraftProfit {
  fixed: number;
  inputs: { slug: string; qty: number; fallback: number }[];
  sell: [number, number];
  per: string;
  untested?: boolean;
  note: string;
}

/** Average cost in Divines: the fixed part plus each currency at its live price (or the written one). */
export const craftCost = (p: CraftProfit, live?: Record<string, number>) =>
  p.inputs.reduce((sum, i) => sum + i.qty * (live?.[i.slug] ?? i.fallback), p.fixed);

/** Judged on the lowest sale price first: a craft is only "Profit" when the worst quoted sale clears the cost by 20%. */
export function verdict(cost: number, [lo, hi]: [number, number]) {
  if (lo >= cost * 1.2) return { id: "good", label: "Profit", rank: 0 };
  if (hi >= cost * 1.2) return { id: "risky", label: "Only on good rolls", rank: 1 };
  return { id: "bad", label: "Likely a loss", rank: 2 };
}
