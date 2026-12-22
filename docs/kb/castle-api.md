# Castle data (Conquerors of Wraeclast)

Source: GGG's public Endgame Castles endpoint, found in the 1.0.0 API update (https://www.pathofexile.com/developer/docs/reference). Checked 2026-12-22.

- `GET https://web.poecdn.com/api/endgame-castles/Conquerors%20of%20Wraeclast`: 200, no login or key, `cache-control: max-age=247`. No `access-control-allow-origin`, so browsers on other sites can't read it. `scripts/castles-snapshot.mjs` copies it (workflow `castles.yml`, every 15 minutes) to the `castle-data` branch.
- Shape: `{ data: Castle[], meta: { last_update } }`. Castle: `index`, `block_x`, `block_y` (map block, x from -22 to 21, y from 0 to 21), `captured` (ISO time of the last capture), `faction` (Maraketh, Ezomyte, Karui), `account` (holder, `Name#1234`), `relative_strength` (0 to 1), `commanders`, `adjacent_castle_indices`, `flags` (`UnderAttack`, `BloodMoon`; empty object when neither).
- 99 castles on 2026-12-22 (index 79 is absent; indexes run 0 to 99). Maraketh 41, Ezomyte 34, Karui 24.
- Current state only: no castle names, no rewards and no history. History (flip counts, capture log, hourly faction counts) comes from our own snapshots in `castle-data/history.json`.
- The Castles page's "easy target" score is ours: weaker `relative_strength` and fewer commanders rank higher. It is a rule of thumb, not a game value.

## Art (poe2db, from the game's UI files)
`cdn.poe2db.tw/image/Art/2DArt/UIImages/InGame/WorldMap/` has `BlankBackground` (map parchment), `WorldMapBorder` (frame, 4095 px, resized to 1600 px), `MapButtonCastle` and `MapButtonCastleHover`. `.../Conquerors/` has `PowerBarBg`, `PowerBarFillPlayer`, `PowerBarFillEnemy`, `IconPower` and the troop portraits used as faction medallions. The league emblem is `QuestIcons/Four/ConquerorsOfWar`. Local copies are in `public/img/castles/`.
