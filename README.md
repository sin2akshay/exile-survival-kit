# Exile Survival Kit

Farming and crafting guides for Path of Exile 2 1.0, built to replace creator spreadsheets: structured strategy pages, craft flowcharts, filters, search and live prices.

Live site: https://sin2akshay.github.io/exile-survival-kit/ (Pages source is GitHub Actions).

## Stack
Astro 7 (static) + MDX content + Preact islands + Pagefind. Prices load in the browser from [poe-market-helper](https://github.com/sin2akshay/poe-market-helper)'s Pages JSON; if that fails the page shows the guide's own price or a dash.

## Writing a guide
Add `src/content/farming/<slug>.mdx` or `src/content/crafting/<slug>.mdx`. The frontmatter is type-checked (see `src/content.config.ts`): sources are required, and `confidence` is `verified`, `consensus` or `draft`. Farming guides list what they can drop in `drops` (slug, group, `flag: chase` or `unconfirmed`, `priced`), which feeds the board, cards and the guide's price panel; `boons` lists permanent bonuses. In MDX use `<Currency slug="exalted" />`, `<CraftFlow>` with `<Step title icon>` and `<Branch>`, and `<Callout>`. Restate facts in your own words and cite sources; don't copy text.

## Commands
`npm run dev`, `npm run build` (builds the site and the search index), `npm run check`, `npm run icons` (see `docs/icons.md`).

## Docs
- `docs/sources.md`: 1.0 guide sources and known gaps
- `docs/icons.md`: icon pipeline and GGG fan-content note

Fan-made, not affiliated with Grinding Gear Games.
