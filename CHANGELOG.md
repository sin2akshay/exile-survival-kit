# Changelog

## 0.3.0 (2026-12-21)
- New design: live price ticker, ranked strategy board with filters, and item-tile styling.
- "What it can drop" icon rows replace the single best-drop figure. Chase items get a purple frame; reported-but-unconfirmed drops (Mirror of Kalandra from Expedition) get a dashed frame.
- Drop data is now one list per strategy (`drops` with group, flag, price) used for cards, the board and the guide's drop panel.
- Ritual: Headhunter and Mageblood sources, King and Bodach drops. Grand Expedition: permanent boons, alloys, Emergent Augments.
- Crafting guides use an icon path with branch notes; the per-guide currency price list was removed.
- Source list updated with Mobalytics and Maxroll pages (stale, pre-1.0).

## 0.2.0 (2026-12-21)
- Farming guides: Ritual, Breach, Delirium and Simulacrum, Pinnacle boss rush, Trials, Castles and gold, Waystone crafting, Atziri's Temple (all marked draft where sources lack setup details).
- Crafting guides: Essences, Omens, Desecration, Fracturing, Crimson Iron and Forgemarks, Quality, sockets and runes.
- 30 more currency icons (72 total).

## 0.1.0 (2026-12-21)
- Astro 7 scaffold with MDX, Preact islands and Pagefind search, deployed to GitHub Pages by Action on push and nightly.
- Typed content collections for farming and crafting guides (tier, investment, speed, risk, sources, confidence, patch and check date).
- Components: strategy cards, filterable and sortable farming table, craft flowchart (steps and branches), currency icons with live price chips (market helper JSON, falls back to the guide's price, then a dash), callouts.
- First guides: Grand Expedition chest runs, Abyss and Rogue Exiles (draft), Rare crafting basics.
- 42 currency icons synced from poe-market-helper; docs for the source list and icon pipeline.

- Base-item icons: pipeline designed in docs/icons.md, not built (CDN hash needs a trade-API lookup).
