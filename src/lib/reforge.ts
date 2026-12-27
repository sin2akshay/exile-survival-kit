import { verdict } from "./profit";

export interface Outcome { slug: string; odds: number; price: number }

/**
 * Three of one item reforge into one random item of the same pool.
 * A result worth less than a third of an average reforge goes back in, so it counts as that third.
 */
export function reforgeValue(outcomes: Outcome[]) {
  const cheapest = outcomes.reduce((a, b) => (b.price < a.price ? b : a));
  const cost = 3 * cheapest.price;
  let back = 0;
  for (let i = 0; i < 40; i++) back = outcomes.reduce((sum, o) => sum + o.odds * Math.max(o.price, back / 3), 0);
  return { cheapest, cost, back, keep: back / 3, verdict: verdict(cost, [back, back]) };
}
