# Factions (Conquerors of Wraeclast), checked 2026-12-23

Data: `src/data/factions.json` (`python3 -I scripts/kb/build_factions.py`).

- **Buildings and troops:** poe2db.tw/us/Ezomyte, /Maraketh, /Karui: Supplies cost, production per hour, Gold ("Bastion Cost"), outpost list price ("Atlas Cost"), Power, life, damage. Ezomyte Gold prices and Seraph rate match Akshay's Hire Units screenshot.
- **All 23 buildings:** Ezomyte 233,175, Maraketh 257,400, Karui 258,000 Supplies.
- **Prerequisites and matchups:** poexile.com/factions/army/ (read from game files). It also has campaign recruit spots per troop.
- **Switching:** poe2wiki (Conquerors_of_Wraeclast): "Betray" in the info menu, cooldown, not while your castle is attacked, castle moves with you with power and Commanders. poexile: buildings are wiped (player reports, not confirmed by GGG); Supplies kept (one creator); troops kept (one player). Cooldown length unknown.
- **Factions you can't join:** `src/data/other-troops.json`: 18 no-faction, 12 Sanguar, 5 Twilight Order (enemy only). Stats from poe2db's league page, campaign recruit spots from PoExile. Outpost price is the list price; 1.0.0c halved endgame Gold, so what the game charges is not verified.
- **Open:** building pictures and window layout for Maraketh and Karui (only Ezomyte seen).
- poe2wiki opens in the built-in browser on Akshay's PC; curl gets 403.

## Building pictures (Maraketh, Karui)
poe2db and poe2wiki have none (checked 23 Dec 2026). wikily.gg has in-game building art (256x149) on each building page
(`wikily.gg/path-of-exile-2/conquerors/<building>`), but its terms of service forbid copying its images, so they are not used
unless Akshay decides otherwise. Until then the cards show a wide crop of the troop portrait.
