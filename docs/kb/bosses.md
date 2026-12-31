---
name: bosses
description: Keyed bosses: entry items, drop chance sources and gaps (29 Dec 2026)
---
# Boss profit data (`src/data/bosses.json`)

The game publishes no drop chances. Read 2026-12-29:

| Boss | Chances from |
|---|---|
| Arbiter of Ash, Xesht, Bodach, Trialmaster, Kulemak, Zarokh | ConquestCapped boss guides, community estimates |
| Simulacrum, Tangmazu | ConquestCapped delirium rewards, community estimates |
| Olroth, Aberration | ConquestCapped Aberration guide, community estimates |
| King in the Mists | poe2wiki, logged on 0.3.0 (478 kills) |
| Arbiter of Divinity | poe2wiki, logged on 0.5.5 (1,000 kills) |
| Sevira | timesaver.gg log, 112 kills since 1.0.1 (see `sevira.md`) |

- poe2wiki.net opens only in the built-in browser on the PC, not from the cloud.
- Pool estimates that add past 100% are scaled to 100%.
- Not counted (chance unknown): King's omens, Trialmaster's Reliquary Key and Ixchel's Torment, Uhtred's Exodus, The Last Flame. No price: Catha's Brilliance, Morrigan's Insight, Split Personality, Djinn Barya.
- Not listed: Atziri (no tradable key).
- Uhtred (added 2026-12-31): no chances anywhere, so no verdict. Depleted Mana Rune is a quest drop, not tradable, once per character (poe2wiki, allthings.how, mobalytics); 10,000 Mana then Farrow gives Runeseeker's Call. Uhtred's Exodus, Augury and Omen drop from Olroth (poe2wiki, ConquestCapped, dadsofexile); Uhtred drops Rite, Constellation, Chalice and his Crest.
- Icons for new uniques come from the market helper's Pages `assets/` (the `icon` field of `items/all.json`); tooltips with `build_tips.py --missing`.
