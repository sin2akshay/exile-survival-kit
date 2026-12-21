# Icons: base items and currency

## Currency (done)
`npm run icons` copies GGG's currency art from a local checkout of poe-market-helper (`data/assets`, fetched once from the trade site's public static metadata) into `public/img/currency/<slug>.png` and writes `src/data/currency-names.json`. Add slugs to `src/data/currency-slugs.json` and re-run. Slugs are poe.ninja ids, the same ids the live price JSON uses, so icon and price match by key. Currently 42 icons (about 0.5 MB).

Unique item icons (Headhunter, Mageblood) were copied by hand from the market helper's `manifest.urls` (poe.ninja unique art) into `public/img/currency/`, with names added to `src/data/currency-names.json`. Currently 80 icons.

## Base items (not done yet)
- [RePoE PoE2](https://repoe-fork.github.io/poe2/base_items.json) (8.8 MB, 5,921 entries, version 1.0.0.5.3) gives names, item class, tags, requirements, implicits and `visual_identity.dds_file` (for example `Art/2DItems/Weapons/TwoHandWeapons/Bows/Basetypes/Bow02.dds`). Those are game-file paths, not web images.
- GGG's CDN image URLs (`web.poecdn.com/gen/image/...`) carry a hash that cannot be derived from the .dds path, so RePoE alone can't produce them. Sources that do carry usable URLs: the trade API's item results (`icon` field, one anonymous query per base) and poe.ninja item data (already used by the market helper for uniques).
- Proposed pipeline: a script takes a curated list of bases we need, reads the stats from RePoE, looks up each base's icon URL via one trade2 query per base (rate-limit friendly, with a descriptive User-Agent), downloads to `public/img/bases/<slug>.png`, and commits them. Run by hand on a machine that can reach `www.pathofexile.com` and `web.poecdn.com`, not in CI.
- Verified 2026-12-21: building the CDN URL from the .dds path without the hash returns 404, so the hash lookup step is required. `web.poecdn.com` is now allowed in the Claude build environment, but `www.pathofexile.com` is not, so the lookup has to run elsewhere or that host has to be allowed too.

## Fan content
GGG's terms allow fan sites to show game art as long as the site is free, non-commercial and not presented as official, and the art stays GGG's. We keep the disclaimer in the footer and on About. Please confirm against GGG's current developer and fan-content policy before adding ads or donations.
