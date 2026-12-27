// Reforge pools: three of one item return one random item from the same pool. `fallback` = price in Divines on 2026-12-27.
export interface ReforgePool { id: string; title: string; note: string; confirmed: boolean; items: { slug: string; odds: number; fallback: number }[] }

export const REFORGE_POOLS: ReforgePool[] = [
  { id: "basic", title: "Basic soul cores", confirmed: true, note: "Odds from about 3,700 reforges in early access (Tenkiei, Jan 2025). Vizoma is new in 1.0 and assumed common.", items: [
    { slug: "soul-core-of-vizoma", odds: 0.0725, fallback: 0.0477 },
    { slug: "soul-core-of-tacati", odds: 0.0725, fallback: 0.2579 },
    { slug: "soul-core-of-opiloti", odds: 0.0725, fallback: 0.0631 },
    { slug: "soul-core-of-jiquani", odds: 0.0725, fallback: 0.8597 },
    { slug: "soul-core-of-zalatl", odds: 0.0725, fallback: 0.0737 },
    { slug: "soul-core-of-citaqualotl", odds: 0.0725, fallback: 0.1851 },
    { slug: "soul-core-of-puhuarte", odds: 0.0725, fallback: 0.071 },
    { slug: "soul-core-of-tzamoto", odds: 0.0725, fallback: 0.0597 },
    { slug: "soul-core-of-xopec", odds: 0.0725, fallback: 0.062 },
    { slug: "soul-core-of-azcapa", odds: 0.04, fallback: 1.34 },
    { slug: "soul-core-of-topotante", odds: 0.0725, fallback: 0.0628 },
    { slug: "soul-core-of-quipolatl", odds: 0.0725, fallback: 0.2185 },
    { slug: "soul-core-of-ticaba", odds: 0.0725, fallback: 0.0934 },
    { slug: "soul-core-of-atmohua", odds: 0.03, fallback: 0.1046 },
    { slug: "soul-core-of-cholotl", odds: 0.03, fallback: 0.0755 },
    { slug: "soul-core-of-zantipi", odds: 0.03, fallback: 0.108 },
  ] },
  { id: "catalysts", title: "Catalysts", confirmed: false, note: "No odds data. Every catalyst is assumed equally likely, which probably flatters the result.", items: [
    { slug: "adaptive-catalyst", odds: 0.0769, fallback: 0.0365 },
    { slug: "carapace-catalyst", odds: 0.0769, fallback: 0.0139 },
    { slug: "chayulas-catalyst", odds: 0.0769, fallback: 0.0338 },
    { slug: "eshs-catalyst", odds: 0.0769, fallback: 0.0388 },
    { slug: "flesh-catalyst", odds: 0.0769, fallback: 0.0594 },
    { slug: "necrotic-catalyst", odds: 0.0769, fallback: 0.0353 },
    { slug: "neural-catalyst", odds: 0.0769, fallback: 0.0278 },
    { slug: "reaver-catalyst", odds: 0.0769, fallback: 0.3347 },
    { slug: "sibilant-catalyst", odds: 0.0769, fallback: 0.1394 },
    { slug: "skittering-catalyst", odds: 0.0769, fallback: 0.043 },
    { slug: "tuls-catalyst", odds: 0.0769, fallback: 0.0373 },
    { slug: "uul-netols-catalyst", odds: 0.0769, fallback: 0.0158 },
    { slug: "xophs-catalyst", odds: 0.0769, fallback: 0.0727 },
  ] },
];
