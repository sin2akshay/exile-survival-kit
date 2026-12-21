---
name: creator-sheet-1.0-league-strats
description: Setups from the published Google Sheet "PoE2 1.0" tab, plus what its screenshots show
---
# Creator sheet: PoE2 1.0 league strategy tab

Read 2026-12-21 from the published sheet shared by Akshay: <https://docs.google.com/spreadsheets/d/e/2PACX-1vSyu1v9Q_YJn6Jg0fpsD0iH1oqu2RjxHT5GEZK4hC_ERnvCLO4eAIAz3Eq6Cai63AuEokPwwxpK3QLj/pubhtml#gid=490903713>
Author not named in the sheet. Other tabs are older leagues (PoE2 0.5.5, 0.5, 0.4) and PoE1 (3.25 to 3.30), cost table, div card calculation. Only the "PoE2 1.0" tab (gid 490903713) is used. Not tested by us. Do not copy its text or rehost its images.

How to read it again: `pubhtml/sheet?headers=false&gid=490903713` returns the table HTML. Screenshots are floating images (`docs.google.com/sheets-images-rt/...=s2048`). The tab has only 8 filled rows. docs.google.com and `lh3` to `lh6.googleusercontent.com` must be allowed in the environment.

## Strategies on the tab (all dated December 2026)
1. **League start plan (day 1).** No tablets, no master, white or magic maps, Desert biome. Rush Expedition for the quest logbooks and take the currency-tile loot path when placing explosives. Atlas tree shared as a poe2db code (decoded below).
2. **Breach Hiveblood speed farm (day 1 to 3).** Zero setup. About 6,000 Hiveblood per map with 3 Breach tablets. Tablets: 3 or 4 Breach tablets with % Hiveblood, or Wombgift drop chance for sustain. Master Jado. Any 6-mod map, any biome (cities give the most Hiveblood per hour). Atlas branches: Breach tree (take Ornate unless another is more expensive), plus Currency, Amulet and Catalyst sub-trees. Warning on the sheet: Absent amulets are 10x rarer than last league, roughly 500,000 to 800,000 Hiveblood for one. Catalysts were rated much better than raw currency as of 18 Dec. The Amulet branch is preferred for Absent amulets and rare amulets with +3 gem mods or Spirit with res/defences. Linked video: <https://youtu.be/jnAFl7qWFs8>.
3. **High budget Abyss (Abyss Exile jewel and diamond farm).** 1 Unforeseen Abyss tablet plus 3 different tablets (Hilda gives 8% per tablet type). Mandatory mod +1 Rogue Exile. Extra: rarity, effectiveness, monster rarity, number of rare monsters, pack size, one extra map mod. Master Hilda. Buy 8-mod T15 maps with 30%+ monster rarity. Cities only (Vaal, then Faridun, then Ezomyte). Estimates: 1 jewel per 2 maps, 2 raw Divines per map (double with 200% Delirium), 1 Echo or Light omen per 11 to 13 maps (Light is 5x rarer). 21 Dec note: only worth it with 200% Delirium from a Grand Mirror. Tests: 5 Div per map loot for 1.5 Div cost; Grand Mirror Delirium test (18 Dec, 30 maps): 7 Div per map for 2.3 Div cost.
4. **Mid budget Abyss (omen and Fracturing Orb farm).** 3 Abyss tablets. Mandatory: increased rare monster % and monster rarity %. Extra: abyss depths %, abyssal modifiers, four-abyss chance, additional exile, extra rare monsters in abyss, one random map mod, one additional abyss. Master Jado. Buy 8-mod T15 maps with 30%+ monster rarity. Cleansed areas only (otherwise no Fracturing Orbs). Estimates: 1 Fracturing Orb per 2 to 3 maps, 1 raw Div per map, 1 Echo or Light per 9 to 11 maps. 30-map test: 3 Div per map for 0.5 Div cost.
5. **Low budget Abyss (depth omen rush).** 3 Abyss tablets. Mandatory: increased abyss depths %. Extra: as mid budget. Master Doryani. Buy 8-mod T15 maps with 25%+ monster effectiveness. Any biome: Desert, then Forest, then Grass. Estimates: 1 raw Div per 3 maps, 1 Echo or Light per 7 to 9 maps.
6. **All Abyss builds.** Atlas: Ulaman faction, increased omens %, abyss effectiveness per pit. Take all increased Rogue Exile nodes on the main Atlas tree (high budget) and use 4 tablets in cities. Clear every abyssal depth monster (omen chance there is very high with Ulaman). Open every abyssal coffer. At the end of the depths, let the Ulaman rare use its clone skill before killing it (marked very important). Patch note on the sheet: exiles may stand mid-abyss without becoming Lichborn.
7. **200% Delirium in one map (Grand Mirror).** Pushes the 10% Delirium to about 200% in a single map. 3 Expedition tablets; mandatory mods: 2 Buried Strongboxes plus monster rarity or number of rare monsters. Master Hilda. Map with 45%+ monster rarity, any Grand-Mirror-affected biome. Alchemy and Exalt the strongboxes.
8. **Map rushing (hideouts, citadels, Hive fort, Crux, Abyss omens).** Grand Projects are expensive and risky. Roughly 20 to 30 Div per hour from fragments plus Abyss omens. Tablets: 1 Abyss, 1 Expedition, 1 Delirium (Delirium only to make Grand Mirrors later, otherwise an Irradiated one). Mandatory mods: abyss depth % (Abyss), Surpassing Remnant % (Expedition), fracturing mirrors (Delirium), waystone drop chance (Irradiated). Master Doryani. 20%+ effectiveness maps, self alch and exalt. Rush towers to reveal fog areas. Keep at least 1 Breachstone and an Audience with the King in the inventory so the Atlas interactions show. Clear all of the Abyss to see if you get depths; for Expedition check the remnants and skip weak ones.

## Day 1 Atlas tree (decoded from the poe2db code)
Code: `AAAABgAAGCn5zym1rflC0WVUCEF2_Ubo5IncaWx_iTZJ46HLcZtzmJtON91cXAJyCkH_zPpdKwAA`, decoded with poe2db's data file `https://poe2db.tw/data/atlas-skill-tree/1.0/data_us.json` (format: int32 version=6, class, ascendancy, count, then 16-bit node hashes). 24 nodes, 123 total points available on the tree. Keystone choice nodes ("Select a bonus") do not store which option was picked.

- **Edict's Aftermath** (notable): 300% increased chance of Essences; Essence Monsters have 15% chance to have an additional Essence
- **Multi-Dimensional Lattice** (notable): Essence Monster Packs have a 50% increased chance to have an Additional Rare Monster; Rare Essence Monsters have a 40% increased chance of Monster Modifiers; Exalted Orbs may be used to add Essences to Essence Monsters, up to 1 additional Essences
- **Eons of Escalation** (notable): 1 Rare Monsters per Area are Duplicated; 10% increased Quantity of Waystones dropped by Map Bosses; Tablets also provide 10% increased Rarity of Items Dropped by Monsters from their mechanic; 75% increased Rare Monsters
- **Essence Dowsing** (keystone): 150% increased chance to find certain Essence types
- **Desert Adept** (notable): 100% increased chance of Essences in Desert Areas; Essences found in Desert Areas have 30% increased chance to be Perfect Essences; 20% increased Toughness of Monsters in Desert Areas; Rare Monsters in Desert Areas have doubled Effectiveness
- **Mutating Monsters** (notable): 10% increased Quantity of Waystones dropped by Map Bosses; +1 to maximum Monster Modifiers on Rare Monsters Each Monster Modifier grants at least 100% increased Rarity of Items Dropped; Rare Monsters have 65% increased chance of Monster Modifiers; 10% increased Quantity of Tablets found
- **The Journey Ahead** (keystone): Select between Pack Size, Effectiveness or Rarity
- **Nemesis Rising** (keystone): Select a bonus for Rare Monsters
- **Adaptive Biology** (notable): 10% increased Quantity of Waystones dropped by Map Bosses; +1 to maximum Monster Modifiers on Rare Monsters Each Monster Modifier grants at least 100% increased Rarity of Items Dropped; Rare Monsters have 65% increased chance of Monster Modifiers; 10% increased Quantity of Tablets found
- **Crystalline Overgrowth** (notable): 2% chance for minions of Essence Monsters to drop a random Greater Essence; 25% chance for Essence Monsters to have double Pack Size; 30% increased chance to find Perfect Essences; Minions of Essence Monsters are Empowered
- **Crystalline Patterns** (keystone): 150% increased chance to find certain Essence types
- **Overlord's Domain** (keystone): Add additional content to areas with Powerful Map Bosses
- **Cataclysm's Wake** (notable): Areas with Powerful Map Bosses have 20% chance to contain Corruption when entered; Rare Monsters in Corrupted Nexuses have a 35% increased chance of Monster Modifiers; Rare Monsters in Corruption Areas have a 65% increased chance of Monster Modifiers
- **Environment of the Exceptional** (notable): Your Tablets may be upgraded to Rare and have +1 Maximum Modifier; Weapons and Armour may be found as Exceptional Items; 15% increased Quantity of Waystones dropped by Map Bosses
- **Healing the Land** (notable): Cleansed Areas contain 8 additional packs of Cleansed Monsters; Cleansed Monsters have a chance to drop Fracturing Orbs
- **Mountain Mastery** (keystone): Select a bonus within Mountain Areas
- **Civil Turmoil** (notable): Rare Monster Packs in City Areas have a 75% increased chance to have an Additional Rare Monster; 6% increased Pack Size in City Areas; City Areas have 15% chance to be Abandoned and occupied by the Undead
- **Gathered Masses** (notable): Faridun Cities contain 1 additional Shrines; Shrines have 10% chance to be be Worshipped by a Rogue Exile; Shrines are Worshipped by at least one Rare Monster Pack
- **Matriarch's Power** (notable): 15% increased Quantity of Items dropped by Map Bosses; 12% increased Rarity of Items found; 5% increased effect of Explicit Modifiers on Tablets for each Tablet affecting Map area
- **Divine Power** (notable): Your Tablets may be upgraded to Rare and have +1 Maximum Modifier; 8% chance to not consume Tablet uses when opening Maps; 15% chance Anomaly Map Bosses drop an extra Lineage Support found in a different Anomaly Map
- **Patriarch's Power** (notable): 3% increased effect of Explicit Modifiers on your Waystones for each Tablet affecting Map area; 2% increased Rarity of Items Dropped by Monsters per Explicit Modifier on the Map; 18% increased Rarity of Items Dropped by Unique Monsters; Unique Monsters have 20% increased chance to drop Exceptional Items in your Maps
- **Water Adept** (notable): 100% increased chance of Shrines in Water Areas; Magic Monster Packs in Water Areas have a 25% chance to have an additional Modifier; 20% increased Magic Monsters in Water Areas; Shrines in Water Areas are Worshipped by 1 additional Packs of Monsters
- **Evolving Throngs** (keystone): Select a bonus for Magic Packs
- **Eons of Contamination** (notable): Irradiated Precursor Tablets may now be found; 5% increased Rarity of Items Dropped by Magic Monsters per Monster Modifier; 10% increased Quantity of Waystones dropped by Map Bosses; 110% increased Magic Monsters

## Screenshots in the sheet (15 unique images, not rehosted)
Floating images with no cell positions. Matched to rows by the master named on each panel and by repeats.
- Breach row: two purple Breach tree views (32 of 32 points; a 27 of 32 variant with three unselected outer nodes), three highlighted branches of the main Atlas tree labelled "RAW CURRENCY DIVS+COLLARBONE", "AMULETS" and "CATALYST", a blue three-arm tree with numbered nodes (1, 4, 1, 3, 1, 2), and the Jado's Spycraft panel.
- Abyss rows: one green ring tree (shown three times) with badges 3, 2, 4, 2, one Hilda's Hunting panel, one Jado's Spycraft panel, one Doryani's Science panel, and a large main-tree crop (shown three times).
- Delirium row: the same Hilda's Hunting panel as high-budget Abyss.
- Map rushing row: a Doryani's Science panel.
- Node names are not readable in any screenshot (icons and number badges only). Master panels are a 3 column by 4 row grid of 12 upgrade icons; the lit squares are the picks (positions below, counted left to right then top to bottom, 1 to 12). Names of the 12 upgrades per master were not found in poe2db or RePoE.

| Master | Used by | Lit positions (row,column) |
|---|---|---|
| Jado's Spycraft | Breach Hiveblood | (1,1) (2,3) (3,1) (4,3) |
| Jado's Spycraft | Mid budget Abyss | (2,3) (3,1) (3,2) (4,2) |
| Hilda's Hunting | High budget Abyss, 200% Delirium | (1,1) (2,1) (3,3) (4,2) |
| Doryani's Science | Low budget Abyss | (1,1) (2,1) (2,2) (3,3) |
| Doryani's Science | Map rushing | (1,1) (2,2) (3,2) (4,3) |

## Open gaps
- Node names for the Breach, Abyss, Delirium and main-tree screenshots (needs the poe2db tree share code for each, like the Day 1 code).
- Names of the master upgrades.
- Author and exact date of each row. The sheet dates are 18 to 21 Dec 2026.
