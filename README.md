# Exile Survival Kit

Farming and crafting guides for Path of Exile 2 1.0, built to replace community spreadsheets: structured strategy pages, craft flowcharts, filters, instant search (Ctrl+K overlay on every page) and live prices.

Live site: https://sin2akshay.github.io/exile-survival-kit/ (Pages source is GitHub Actions).

The home board and `/farming/` rank strategies by live prices (`src/lib/rank.ts`): the average of the three priciest regular drops. It is not profit per hour, since drop rates are unknown. Search also matches castle names and links to `/castles/?find=<name>`.

## Stack
Astro 7 (static) + MDX content + Preact islands + Pagefind. Prices load in the browser from [poe-market-helper](https://github.com/sin2akshay/poe-market-helper)'s Pages JSON (under /data/); if that fails the page shows the guide's own price or a dash.

## Bossing page
`/bosses/` (`src/components/BossBoard.tsx`, maths in `src/lib/bosses.ts`) prices every keyed boss: the cheapest way in, the average of chance times price over its drops, and a simulation of runs of 1 to 100 kills. Entry items, drops and chances are in `src/data/bosses.json`; currency and unique prices load live, with the figures of the `seen` date as fallback. Sources and gaps: `docs/kb/bosses.md`.

## Temporary build page
`/builds/knight-squire/` (`src/pages/builds/knight-squire.astro`) (Whirling Assault version first, aurabot as the alternative; the gear panel, item cards and buy list are in the page itself; `BuildSteps.astro`, `GemTable.astro`, `CraftSteps.astro`, `RichText.astro` and `src/lib/buildText.ts` help draw it) is reached by link only: it is not in the menu or site search. Other approaches are data in `src/data/squire-approaches.ts`, socket effects and prices in `src/data/squire-runes.json`. Item tooltips (`ItemTip.astro`) read `src/data/squire-items.json`: rare mods copied from each guide, unique roll ranges and base implicits from poe2db. Unique prices are written in the page (poe.ninja, 31 December 2026); rare items are not priced yet. Usage percentages are from poe.ninja builds (31 December 2026). Item art is in `public/img/items/`; delete the page, the art and those helpers together.

## Craft materials
A crafting guide lists what it uses in `materials:` frontmatter: `base` (the item you start from), `use` (currency slugs the main route needs, in order) and `maybe` (alternatives, fixes and optional finishers). The sidebar shows them with icons and live prices, and the build fails on a slug with no icon. A guide without its own `## References` heading gets its `sources` listed at the end.

## Craft profit figures
A crafting guide with published cost and sale figures declares `profit:` in its frontmatter (`fixed` Divines, `inputs` currencies repriced live, `sell` low and high, `per`, `note`, `seen`, and `untested: true` when a step has only been seen in a video). `src/lib/profit.ts` gives the verdict: "Profit" only when the lowest sale clears the cost by 20%. `/crafting/` shows the three best returns as cards, with every craft in a collapsed, sortable table without notes; the guide page shows the figures with the note.

## Orb icons
Write amounts as plain text ("40 Divines", "8 ex", "2 Chaos"). `src/middleware.ts` swaps the unit for the orb icon when pages are built (`src/lib/money.ts`). Text rendered by a Preact island must go through `<Money text={...} />`, since islands are skipped.

## Icon sizes
After adding or syncing icons run `python3 -I scripts/optimize-icons.py` (needs Pillow and pngquant; the "Fetch base icons" workflow runs it). It saves base item art as WebP, at most 430 px tall, and compresses currency PNGs to a 256-colour palette, keeping any icon that would visibly lose detail.

## Item tooltips
Hovering a currency icon, or the name beside it, shows the item's in-game tooltip (a tap on phones; a tap on a link still follows the link). One script covers every icon (`src/lib/item-tip.ts`), so a new page needs nothing. The text is in `src/data/item-tips.json`; after a patch or after adding icons run `python3 -I scripts/kb/build_tips.py` (poe2db item popups, plus the "Right click" line from RePoE).

## Reforge calculator
`<ReforgeCalc client:load pool="basic" />` prices a 3-into-1 reforge from live data. Pools and their odds are in `src/data/reforge.ts`; the maths is `src/lib/reforge.ts`. `<DestabCalc client:visible />` shows the live break-even rate for Core Destabilisers.

## Writing a guide
Add `src/content/farming/<slug>.mdx` or `src/content/crafting/<slug>.mdx`. The frontmatter is type-checked (see `src/content.config.ts`): sources are required, and `confidence` is `verified`, `consensus` or `draft`. Farming guides list what they can drop in `drops` (slug, group, `flag: chase` or `unconfirmed`, `priced`), which feeds the board, cards and the guide's price panel; `boons` lists permanent bonuses. In MDX use `<Currency slug="exalted" />`, `<CraftFlow>` with `<Step title icon>` and `<Branch>`, `<Callout>` and `<MasterGrid master lit={[[row,col],...]}>` (a master's 3 by 4 upgrade grid with picks marked). Write guides as direct steps, put credits and video timestamps under a `## References` heading at the bottom, and keep unverified flags short and neutral (style rules in `docs/kb/README.md`). Restate facts in your own words and cite sources; don't copy text.

## Commands
`npm run dev`, `npm run build` (builds the site and the search index), `npm run check`, `npm run check:guides`, `npm run icons` (see `docs/icons.md`).

## Guide checks
Guides can link a trade search. The link carries the whole query (gzip, then base64url, after the league name in the `/trade2/search/poe2/` address). Weapon mods such as attack speed need the local stat id, not the general one, or the search finds nothing. For "one must-have modifier plus any extra", use an `and` group for the required ids and a `count` group with `value.min` 1 for the extras.

`npm run check:guides` compares every item card line with game data: the value sits in its printed range, the range is a real mod tier, essence or desecrated roll, the prefix or suffix label is right, and an essence step shows what that essence adds. It runs as a git pre-push hook (installed by `npm install`) and in the deploy action. It does not check prose. After a game patch, refresh the data with `python3 -I scripts/kb/build_facts.py <mods.min.json>` (file from repoe-fork.github.io/poe2; essences come from poe2db). A line the data cannot judge goes in `scripts/check-guides.ignore.json` as `{"file", "text", "why"}`.

## Castles page
`/castles/` is a live map of the Conquerors of Wraeclast castles (`src/components/CastleMap.tsx`, `src/styles/castles.css`). GGG's castle endpoint has no CORS header, so the `Castle snapshot` workflow (`.github/workflows/castles.yml`, every 15 minutes) runs `scripts/castles-snapshot.mjs`, which saves `now.json` and a small `history.json` (capture log, flip counts, hourly faction counts) on the orphan `castle-data` branch. The page (the map first, then the card list, faction standings and war report; the graph maths is in `src/lib/castles.ts`). The banner is `src/components/CastleHero.tsx`, the card list `src/components/CastleBoard.tsx` and the battle briefing `src/components/CastleBriefing.tsx` (shared bits in `CastleBits.tsx` and `src/lib/castle-view.ts`, styles in `src/styles/castle-board.css`) reads them from raw.githubusercontent.com and falls back to `public/data/castles-sample.json`. `?league=ssf` (the Trade / SSF switch) shows the SSF war, which the workflow saves under `ssf/`; SSF has its own map; it uses the trade castle names, matched by number. The "3D view" is a pre-rendered picture of the whole map (Blender Cycles, `scripts/castle-scene/blender/`, see `docs/kb/castle-render.md`) cut into zoom tiles in `public/img/castles/scene/`, with castle positions in `public/data/scene-layout.json`; the same rings, frontlines, tooltips and search sit on top of it. The "Game map" view is a heat map: faction-coloured glows, brighter with castle power, over `public/img/castles/terrain.webp` (our own illustration from `scripts/make-castle-terrain.py`). The 3D view opens zoomed in on the busiest front, with a minimap to move around; the Game map opens on the whole map. The search box above the map finds players, castle names and numbers and highlights every match. Castle names are only the ones confirmed against the game (`src/data/castle-names.json`). Details and art paths: `docs/kb/castle-api.md`.

## Factions page
`/factions/` covers the three Conquerors of Wraeclast factions: what it costs in Supplies to max each, every stronghold building and troop (a Buildings / Troops switch shows one at a time), and joining or betraying a faction (`src/pages/factions.astro`, `src/styles/factions.css`). Data and troop art come from poe2db through `python3 -I scripts/kb/build_factions.py` (writes `src/data/factions.json`, and `src/data/other-troops.json` for the no-faction, Sanguar and Twilight Order troops); building prerequisites and the window layout are kept in that script. Building pictures are GGG's art saved from vaal.tools by `python3 -I scripts/kb/fetch_buildings.py` (which also checks Supplies costs against it); the faction picker pictures are cropped from the in-game "Choose your faction" window. Card frames are our own SVG art (`scripts/kb/make_frames.py`); card names use Fontin SmallCaps (`public/fonts/`, by Jos Buivenga, exljbris; keep the notice in the CSS and the link on the page, and do not modify the file), with Alegreya SC for letters it lacks. Notes: `docs/kb/factions.md`.

## Docs
- `docs/sources.md`: 1.0 guide sources and known gaps
- `docs/icons.md`: icon pipeline and GGG fan-content note

Fan-made, not affiliated with Grinding Gear Games.

## Adding a game or league
Games and leagues live in `src/data/games.ts`. The header switcher and footer read from it, and every guide has a `game` field (default `poe2`). Only Path of Exile 2 has content. To add Path of Exile 1, add its leagues there, set `live: true`, give its guides `game: poe1`, and route them under `/poe1/` so existing PoE 2 links keep working.

## Crafting index tiles
The crafting page groups item guides by item type. Which tile lists a guide comes from its `itemTypes` frontmatter (matched case-insensitively against the tile names in `src/pages/crafting/index.astro`). To add an item type, add it to `GROUPS` there, with a base name for its art if one is in `src/data/bases.json`.

## Knowledge base
Farming guides with several methods list them in `methods:` frontmatter and use `<MethodPicker />` plus `<Method id="...">` sections (see `abyss-and-rogue-exiles.mdx`); each method gets an anchor and a link on the home board.

A long farming guide can set `contents: true` for an "On this page" list of its sections (sidebar on desktop, a folding list on phones). `NodeList.astro` draws Atlas and Master picks with their icons (`public/img/atlas/`, from poe2db), and `TabletCards.astro` draws one card per tablet type.

Write currency amounts in a guide as `<Worth client:visible d={136} />` (Divines) so they follow the currency toggle; give `items={{ slug: count }}` instead to price a basket live (`Worth.tsx`).

`docs/kb/` holds the facts guides are written from (mod tiers per slot, currency effects, drop sources, creator notes), each with its source and date. Start at `docs/kb/README.md`.
