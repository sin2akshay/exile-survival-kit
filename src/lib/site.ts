import { existsSync } from "node:fs";
import names from "../data/currency-names.json";
import bases from "../data/bases.json";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
export const url = (p: string) => `${BASE}${p.startsWith("/") ? p : `/${p}`}`;
// The market helper publishes its JSON under /data/ (currency/all.json, summary.json). fetchedAt there is in milliseconds.
export const PRICE_API = "https://sin2akshay.github.io/poe-market-helper/data";
export const currencyIcon = (slug: string) => url(`/img/currency/${slug}.png`);
export const currencyName = (slug: string) =>
  (names as Record<string, string>)[slug] ?? slug.replace(/-/g, " ");
export const hasIcon = (slug: string) => slug in names;

// Base item art (public/img/bases/<slug>.webp) is fetched by the "Fetch base icons" workflow and shrunk by scripts/optimize-icons.py. Returns undefined until a file exists.
export const baseSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const baseIconByName = (name?: string) => {
  if (!name) return undefined;
  const slug = baseSlug(name);
  return existsSync(`public/img/bases/${slug}.webp`) ? url(`/img/bases/${slug}.webp`) : undefined;
};
export const guideBaseIcon = (id: string) => baseIconByName((bases as Record<string, string>)[id]);
