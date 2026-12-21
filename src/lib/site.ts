import names from "../data/currency-names.json";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
export const url = (p: string) => `${BASE}${p.startsWith("/") ? p : `/${p}`}`;
export const PRICE_API = "https://sin2akshay.github.io/poe-market-helper";
export const currencyIcon = (slug: string) => url(`/img/currency/${slug}.png`);
export const currencyName = (slug: string) =>
  (names as Record<string, string>)[slug] ?? slug.replace(/-/g, " ");
export const hasIcon = (slug: string) => slug in names;
