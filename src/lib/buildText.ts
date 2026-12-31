// Turns {Name} in a build guide's text into its game icon (name on hover), or leaves the name when there is no art.
import { existsSync } from "node:fs";
import names from "../data/currency-names.json";
import { url, baseSlug, baseIconByName, currencyIcon, hasIcon } from "./site";

export const itemIcon = (n: string) => baseIconByName(n) ?? url(`/img/items/${baseSlug(n)}.webp`);
const byName = new Map(Object.entries(names as Record<string, string>).map(([slug, name]) => [name.toLowerCase(), slug]));
const short: Record<string, string> = { "orb of annulment": "annul", "chaos orb": "chaos", "exalted orb": "exalted", "vaal orb": "vaal" };
export const parts = (text: string) => text.split(/\{([^}]+)\}/).map((v, i) => {
  if (i % 2 === 0) return { text: v };
  const slug = short[v.toLowerCase()] ?? byName.get(v.toLowerCase());
  if (slug && hasIcon(slug)) return { text: v, src: currencyIcon(slug) };
  const own = v.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-");
  return existsSync(`public/img/items/${own}.webp`) ? { text: v, src: url(`/img/items/${own}.webp`) } : { text: v, bold: true };
});
