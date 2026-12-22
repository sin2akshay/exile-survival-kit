// Display helpers shared by the castle list and the battle briefing.
import names from "../data/castle-names.json";
import { softness, type Castle } from "./castles";

const NAMES = names as Record<string, string>;
/** Known name, or "<Faction> Castle" until the in-game name is confirmed (the number badge always identifies it). */
export const castleName = (c: Castle) => NAMES[String(c.index)] ?? `${c.faction} Castle`;
export const accountName = (a: string) => a.split("#")[0];
export const accountTag = (a: string) => (a.includes("#") ? `#${a.split("#")[1]}` : "");

/** Where on the map a castle lies, from its block coordinates (x -22 to 21, y 0 to 21, y grows northwards). */
export function sector(c: Castle) {
  const nx = (c.block_x + 22) / 43, ny = c.block_y / 21;
  const ns = ny > 0.66 ? "North" : ny < 0.34 ? "South" : "", ew = nx < 0.34 ? "west" : nx > 0.66 ? "east" : "";
  if (!ns && !ew) return "Heartland";
  return ns && ew ? `${ns}-${ew}` : ns || ew[0].toUpperCase() + ew.slice(1);
}

export type TierKey = "soft" | "guarded" | "fortress";
export type Tier = { k: TierKey; label: string };
/** Plain-words read of how hard a castle is to take, relative to the other castles right now: the softest quarter is Weak, the hardest quarter a Fortress. Ours, from strength and garrison; not a game value. */
export function tiers(cs: Castle[]) {
  const v = cs.map(softness).sort((a, b) => a - b), at = (p: number) => v[Math.min(v.length - 1, Math.floor(v.length * p))];
  const lo = at(0.25), hi = at(0.75);
  return (c: Castle): Tier => { const s = softness(c); return s >= hi ? { k: "soft", label: "Weak" } : s <= lo ? { k: "fortress", label: "Fortress" } : { k: "guarded", label: "Guarded" }; };
}
export const hue = (c: Castle) => Math.round(120 * (1 - softness(c)));
/** Garrison bar fill on a log scale, so 5 and 500 commanders are both readable. */
export const garrisonPct = (n: number) => Math.min(100, Math.max(5, (Math.log10(1 + n) / Math.log10(3001)) * 100));
export const pct = (c: Castle) => Math.round(c.relative_strength * 100);
export const full = (c: Castle) => c.relative_strength >= 0.97;
