# Icons: base items and currency

## Currency (done)
`npm run icons` copies GGG's currency art from a local checkout of poe-market-helper (`data/assets`, fetched once from the trade site's public static metadata) into `public/img/currency/<slug>.png` and writes `src/data/currency-names.json`. Add slugs to `src/data/currency-slugs.json` and re-run. `npm run icons` copies the originals back over the compressed files, so run `python3 -I scripts/optimize-icons.py` after it. Slugs are poe.ninja ids, the same ids the live price JSON uses, so icon and price match by key. Currently 42 icons (about 0.5 MB).

Unique item icons (Headhunter, Mageblood) were copied by hand from the market helper's `manifest.urls` (poe.ninja unique art) into `public/img/currency/`, with names added to `src/data/currency-names.json`. Currently 80 icons.

## Base items (done for the item guides)
- `src/data/bases.json` maps each item guide to one example base. `Fetch base icons` (Actions tab, manual run, `.github/workflows/base-icons.yml`) runs `scripts/fetch-base-icons.mjs` on GitHub's runners. It searches the public trade2 API for a normal item of that base (falling back to any non-unique item), downloads its `icon` from GGG's CDN, has `scripts/optimize-icons.py` turn it into `public/img/bases/<slug>.webp`, commits, and re-runs the deploy. One request every 7 seconds with a descriptive User-Agent, and it honours `Retry-After` (a rate limit once cost a 10 minute wait).
- Add a base by adding it to `bases.json` and running the workflow. Existing files are skipped. Pick common low or mid level bases: the lookup returned nothing for some rare endgame bases in Standard.
- Icons are used by item cards (`ItemCard` looks up its `base` name), the item guide header and the crafting list. Missing files simply don't render.
- Why this route: RePoE only gives `.dds` paths and the CDN URL contains a hash, so a hashless URL returns 404 (verified). Neither poe.ninja nor the market helper has base-type icons. The build sandbox can't reach `www.pathofexile.com`.

## Fan content
GGG's terms allow fan sites to show game art as long as the site is free, non-commercial and not presented as official, and the art stays GGG's. We keep the disclaimer and the fan content policy credit in the footer. Please confirm against GGG's current developer and fan-content policy before adding ads or donations.


## Tile art for item types
The crafting index tiles use bases listed in `src/data/tile-bases.json`, fetched by the same workflow. Add a base name there, add it as `icon` on the tile in `src/pages/crafting/index.astro`, and run the Action.
