// Live figures for a boss written into a guide, from the same data and maths as the Bossing page.
import data from "../data/bosses.json";
import { chances, returns, type Boss, type BossItem } from "./bosses";
import { feed } from "./prices";

const items = data.items as Record<string, BossItem>;
// Drop rates others report where they differ a lot from the logged ones.
const COMMUNITY: Record<string, Record<string, number>> = { sevira: { "pale-sovereigns-demand": 0.14, "belmunds-bane": 0.04, penance: 0.04 } };

/** Divine value of each unique drop, or nothing if the feed is unreachable. */
export async function uniquePrices(): Promise<Record<string, number> | undefined> {
  try {
    const uni = await feed("items/all.json");
    const by = new Map<string, number>(uni.lines.map((l: any) => [l.details_id, l.primary_value]));
    return Object.fromEntries(Object.entries(items).filter(([, it]) => it.kind === "u" && it.key && by.has(it.key)).map(([slug, it]) => [slug, by.get(it.key!)!]));
  } catch {
    return undefined;
  }
}

/** `boss` is "id:back", "id:back-community" or "id:sure" (back without the jackpot drops); `unique` is one drop. */
export function bossValue(boss?: string, unique?: string, currency?: Record<string, number>, uniques?: Record<string, number>): number {
  const price = (slug: string) => (items[slug]?.kind === "u" ? uniques?.[slug] : currency?.[items[slug]?.key ?? slug]) ?? items[slug]?.fallback ?? null;
  if (unique) return price(unique) ?? 0;
  const [id, what] = boss!.split(":");
  const b = (data.bosses as unknown as Boss[]).find((x) => x.id === id)!;
  const r = returns(chances(b, what === "back-community" ? COMMUNITY[id] : {}), price);
  return what === "sure" ? r.common : r.average;
}
