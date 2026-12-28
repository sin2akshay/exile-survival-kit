# Castle data (Conquerors of Wraeclast)

Source: GGG's public Endgame Castles endpoint, found in the 1.0.0 API update (https://www.pathofexile.com/developer/docs/reference). Checked 2026-12-22.

- `GET https://web.poecdn.com/api/endgame-castles/Conquerors%20of%20Wraeclast`: 200, no login or key, `cache-control: max-age=247`. No `access-control-allow-origin`, so browsers on other sites can't read it. `scripts/castles-snapshot.mjs` copies it (workflow `castles.yml`, every 15 minutes) to the `castle-data` branch.
- Shape: `{ data: Castle[], meta: { last_update } }`. Castle: `index`, `block_x`, `block_y` (map block, x from -22 to 21, y from 0 to 21), `captured` (ISO time of the last capture), `faction` (Maraketh, Ezomyte, Karui), `account` (holder, `Name#1234`), `relative_strength` (0 to 1), `commanders`, `adjacent_castle_indices`, `flags` (`UnderAttack`, `BloodMoon`; empty object when neither).
- 99 castles on 2026-12-22 (index 79 is absent; indexes run 0 to 99). Maraketh 41, Ezomyte 34, Karui 24.
- Current state only: no castle names, no rewards and no history. History (flip counts, capture log, hourly faction counts) comes from our own snapshots in `castle-data/history.json`.
- The Castles page's "easy target" score is ours: weaker `relative_strength` and fewer commanders rank higher. It is a rule of thumb, not a game value.

## Art (poe2db, from the game's UI files)
`cdn.poe2db.tw/image/Art/2DArt/UIImages/InGame/WorldMap/` has `BlankBackground` (map parchment), `WorldMapBorder` (frame, 4095 px, resized to 1600 px), `MapButtonCastle` and `MapButtonCastleHover`. `.../Conquerors/` has `PowerBarBg`, `PowerBarFillPlayer`, `PowerBarFillEnemy`, `IconPower` and the troop portraits used as faction medallions. The league emblem is `QuestIcons/Four/ConquerorsOfWar`. Local copies are in `public/img/castles/`.

## Castle names (confirmed 2026-12-22)
The endpoint has no names; neither do RePoE, poe2db or poe2war's mirror of the endpoint. 18 Ezomyte names come from Akshay's screenshot of the in-game Faction Influence Panel (about 15:50 UTC). Method: match the row's owner and "Protected" count (the endpoint's `commanders`; a blank cell means 0) to the same faction and account in a fresh snapshot, falling back to commanders when one owner holds several castles. All 18 matched one castle each. They live in `src/data/castle-names.json` (index to name): 4 Shakari Refuge, 7 Khatal Keep, 8 Weylin Bastion, 14 Greatwolf Refuge, 18 Valako Manor, 19 Craiceann Acropolis, 20 Varashta Manor, 21 Rongokurai Keep, 24 Skothe Bastion, 25 Gull Acropolis, 28 Rigwald Palace, 33 Varashta Rampart, 34 Garukhan Hold, 37 Ngamahu Stronghold, 39 Rashi Manor, 41 Skothe Garrison, 44 Lani Hua Stronghold, 45 Halani Bastion, plus 93 Greatwolf Garrison (added 2026-12-22 from Akshay's hover-tooltip screenshot: Ezomyte, MrNonamer#0396, 74 commanders, the only castle matching in the live snapshot; it borders 4, 7, 31 and 42). Maraketh and Karui names still need the same screenshots. Never name a castle without a match like this.

Update 2026-12-23 (about 09:28 UTC): Akshay sent the whole Ezomyte list (32 castles). All 32 matched by owner and commander count, which adds Hinekora Hold 0, Khatal Bastion 6, Halani Stronghold 40, Rigwald Fortress 49, Gull Fortress 51, Tawhoa Manor 54, Rigwald Bastion 56, Lundara Rampart 57, Shakari Redoubt 60, Sione Manor 69, Lundara Refuge 71, Gull Keep 73, Ngamahu Manor 77, Craiceann Keep 78, Skothe Keep 81, Hrimnor Keep 86 (by elimination among LightningNorth's three) and Khatal Redoubt 97. Names stay with a castle when it changes hands.

## Power and rarity (estimates)
- The panel shows full power as 940,000 (2026-12-23 list; an earlier screenshot read as 910,000). `relative_strength x 940,000` came within about 5 percent of the shown power for the rows we checked (the snapshot was a few minutes later). The page shows it as an estimate.
- Rarity bonus: the panel showed 33% for 33 Ezomyte castles, so about 1% per castle. One data point; the page says "about".
- Panel row order and the "Only My Castles" tick are not in the endpoint.

## Power decay (measured 2026-12-23)
`relative_strength` snapshots from 22 and 23 December, comparing castles not captured in between:
- Castles with enemy neighbours moved by exactly +0.5 - 1.0 x (enemy neighbours) percentage points an hour (-0.5, -1.5, -2.5, -3.5, -5.5 seen).
- Freshly captured castles fit a start of 100%.
- Castles with no enemy neighbour heal faster the more commanders they have (about +0.05 points an hour each), but many border castles with commanders show no such boost. Unsettled; not claimed on the page.
- The same +0.5 / -1 rule is on poe2wiki. Mark of Silas drain rate: not known (poe2db gives the item text only).
- Item rarity: about 1% per castle the faction holds, after the faction questline (player reports via poexile.com/factions/guide/take-a-castle/; panel showed 33% at 33 castles). Holder gets more (said on stage before release, amount unknown). "Smaller factions get relatively more" is from conquestcapped.com without a source. A holder's rarity bonus screenshot would settle the holder amount.

## Maraketh names and full power (2026-12-23, about 17:10 UTC)
- All 40 Maraketh castles matched (owner and commander count). The in-game list runs in castle index order, which settled Lundara Keep (36) and Tukohama Palace (88).
- Full power by castles held, from the panel: 32 = 940,000, 33 = 910,000, 40 = 700,000, so 1,900,000 - 30,000 x held. This replaces the single 910,000 / 940,000 figure above. Not checked below 32 (Karui); a Karui list would settle it and give their names.

## Correction: Karui full power (2026-12-23, about 17:30 UTC)
- In-game card: Shakari Bastion (index 15, lazykilla123#5042, 20 commanders), Enemy Power 1,299,989 at strength 1.0, with Karui holding 29. The 1,900,000 - 30,000 x held line predicted 1,030,000, so it is wrong across factions.
- The page now uses one reading per faction (lib/castles.ts READ) plus 30,000 per castle of change, seen only on Ezomyte. Open: whether "Enemy Power" equals the list's Power, and each faction's real step.

## Castle count can change (2026-12-24)
GGG's feed went from 99 to 100 castles (index 99, Karui, linked to 41 and 29). public/data/scene-layout.json only had 99, and the map crashed. Never assume a fixed count; CastleMap places unlisted castles beside their neighbours.

## Maraketh list, 2026-12-24 about 06:00 UTC
36 castles, full power 820,000 (700,000 at 40, so 30,000 per castle on Maraketh too). Seven new names: 10, 42, 50, 64, 70, 79, 91.

## Leagues (2026-12-25)
The endpoint takes the league name: "Conquerors of Wraeclast", "SSF Conquerors of Wraeclast", "HC Conquerors of Wraeclast", "HC SSF Conquerors of Wraeclast" (all 200; HC SSF had 96 castles). Each is its own war with its own block coordinates and links, so index N is a different castle in each. The page shows trade and SSF; HC ones are not added. SSF shows the trade names by castle number (Akshay says the names are the same). By number, positions and links differ (8 of 100 positions and 10 links coincide), so verify with an SSF card.

## Ownerless castles (2026-12-27)
`account` can be null (castle 43, strength 0, since 2026-12-26 19:07 UTC). That crashed castles-snapshot.mjs, and the data froze for about 23 h while runs still reported success. The script now writes "". The in-game list does not count it (35 vs 36 in the feed).

## Readings, 2026-12-27
Maraketh 850,000 full with 35. Karui card: Skothe Garrison 1,262,934 (fits 1,300,000 full), needs a Siege Weapon and 841,956 power, exactly 2/3 (one card only). New names: 11 Skothe Palace, 94 Lani Hua Palace.

## Rongokurai Manor card (2026-12-28 about 14:20 UTC)
Index 72 (lazykilla123, 24 commanders, strength 1, linked only to 15). Enemy Power 1,600,002, needs Siege Weapon and 1,066,668 (2/3, second card; poexile.com reports the same). Karui held 28, yet earlier Karui cards fit 1,300,000 full (23 and 27 Dec). Unexplained: per-castle difference, viewer-dependent "Enemy Power", or a change. 1.0.1 patch notes mention no castle power change. A second Karui card from another castle would tell. READ.Karui left at 1,300,000.
