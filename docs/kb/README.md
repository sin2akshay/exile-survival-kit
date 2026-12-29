# Exile Survival Kit knowledge base

Read this first when writing or fixing a guide, so facts don't have to be fetched again. Every file says where its facts came from and when. If a fact isn't here, check the source, then add it here.

| File | What it holds | Source and date |
|---|---|---|
| `mods/<slot>.md` | Every normal prefix and suffix that can roll on each item slot, by family, with tiers as `item level: range` | RePoE fork `mods.json`, file dated 2026-12-24 (1.0.1). Regenerate with `scripts/kb/build_mods.py` |
| `warping-runes.md` | Socketable Warping runes (Katla's Gloom and others) that unlock extra mod pools; which rune goes in which slot | RePoE and poe2db, 2026-12-21 |
| `mod-rules.md` | Rules for reading the mod files, and the hard rules a guide must not break | RePoE and poe2db, 2026-12-21 |
| `crafting-currencies.md` | What each orb, essence, omen, bone and Forgemark does, with the gotchas we hit | poe2db pages read 2026-12-21, outputlag, allthings.how, pathofexile2wiki, creator notes |
| `crafting-methods.md` | The techniques behind the videos (cycling, short-sided bases, Putrefaction batch, catalyst slams), with odds and candidate crafts | Videos, poe2db weights, market prices, 2026-12-25 |
| `drop-sources.md` | What each farming strategy can drop, and what is unconfirmed | poe2db and creator videos, 2026-12-21 |
| `audit-2026-12-21.md` | Wrong claims found in the crafting guides on 2026-12-21, and their fixes | RePoE audit |
| `creator-sheet-1.0-league-strats.md` | The PoE2 1.0 tab of Akshay's published Google Sheet: day 1 plan (decoded Atlas tree), Breach Hiveblood, three Abyss budgets, Grand Mirror Delirium, map rushing, master grid positions, what the screenshots do not show | Published sheet, 2026-12-21 |
| `castle-render.md` | How the rendered castle map is made (Blender, layout rules, timings, brightness target) | Our own pipeline, 2026-12-22 |
| `castle-api.md` | GGG's castle endpoint: fields, limits, the snapshot job, and the poe2db art paths used on the Castles page | GGG API and poe2db, 2026-12-22 |
| `factions.md` | Faction buildings, troops, max costs, switching factions, what is unconfirmed | poe2db, poe2wiki, PoExile, 2026-12-23 |
| `patch-1.0.1.md` | What patch 1.0.1 changed that touches the guides, and what was checked and left alone | poe2db and vaal.tools patch notes, 2026-12-24 |
| `bosses.md` | Keyed bosses: entry items, where each drop chance came from, what is not counted | ConquestCapped, poe2wiki, drop log, 2026-12-29 |
| `sevira.md` | Sevira boss: entry cost, drop chances, whether she pays | poe2db, a drop log, a video, 2026-12-29 |
| `creator-notes/` | Notes from creator video transcripts (farming, atlas, crafting, investing) with video and timestamp | Research thread, 2026-12-21. The 95 videos without transcripts are not covered |

Not available from our environment: Maxroll, Reddit, YouTube pages, spreadsheets, and `www.pathofexile.com` (only the base-icon GitHub Action reaches it). poe2db is readable but some pages fail to load.

When a guide disagrees with this folder, trust the RePoE tiers for numbers and affix type, and trust poe2db for how a currency behaves.

Item cards: generate mod lines with `scripts/kb/mod_line.py` (reads RePoE `mods.json`) so wording, prefix/suffix and ranges match the tables.

## Writing style rules for guides (Akshay, 2026-12-21)
- **Never name creators anywhere on the site** (Akshay, 2026-12-27). A guide is a collection of data from many videos, not one person's: no names in titles, summaries, body, references, profit notes or file names, and no "the creator says". Video links are titled `Video: <topic>`. Who made which video is recorded only in `docs/sources.md` and the KB notes.
- Guide bodies are **direct, imperative steps**: "Socket Katla's Gloom", "Use a Perfect Essence of Battle". Never write "X says", "he uses", "per the video", "the source gives", or the creator's name in the body.
- **Credits, links and video timestamps go in a compact `## References` section at the bottom**, one line per source with the step it backs (for example "Steps 1 to 2: Video, [0:43](url)"). The frontmatter `sources` list stays too.
- **No meta commentary in the body** (Akshay, 2026-12-21): no notes about caption misspellings, "one creator's method", "part of the data is from the previous league", "this stays a draft", "unverified" or "reported" hedges. Use the correct names and state the steps. A draft badge on the guide is fine; the body does not explain it.
- Keep provenance (single-source flags, caption problems, stale data, what is unconfirmed) in the KB files and in the `## References` section only. Gameplay warnings that change what the reader does (cost, retries, risk) stay as short neutral callouts.
- Use game wording and the mod lines from `mods/` for cards. Restate in our own words and never copy text.
- `genesis-tree.md`: Genesis Tree data, branch picks used by the Breach farm, and how the diagrams are made (`data/` and `scripts/kb/tree_svg.py`).
