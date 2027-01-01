# Factions (Conquerors of Wraeclast), checked 2026-12-23

Data: `src/data/factions.json` (`python3 -I scripts/kb/build_factions.py`).

- **Buildings and troops:** poe2db.tw/us/Ezomyte, /Maraketh, /Karui: Supplies cost, production per hour, Gold ("Bastion Cost"), outpost list price ("Atlas Cost"), Power, life, damage. Ezomyte Gold prices and Seraph rate match Akshay's Hire Units screenshot.
- **All 23 buildings:** Ezomyte 233,175, Maraketh 257,400, Karui 258,000 Supplies.
- **Prerequisites and matchups:** poexile.com/factions/army/ (read from game files). It also has campaign recruit spots per troop.
- **Switching:** poe2wiki (Conquerors_of_Wraeclast): "Betray" in the info menu, cooldown, not while your castle is attacked, castle moves with you with power and Commanders. Buildings have to be rebuilt after switching (confirmed by Akshay in game, 23-24 Dec 2026; poexile reported it too); Supplies kept (one creator); troops kept (one player). Cooldown: in-game screenshot 24 Dec 2026 12:12 IST, Maraketh the day after defecting from Ezomyte: "Available after 56:53:08", so likely 72 h (inferred; early guides say about 8 h, which this rules out).
- **Factions you can't join:** `src/data/other-troops.json`: 18 no-faction, 12 Sanguar, 5 Twilight Order (enemy only). Stats from poe2db's league page, campaign recruit spots from PoExile. Outpost price is the list price; 1.0.0c halved endgame Gold, so what the game charges is not verified.
- **Open:** building pictures and window layout for Maraketh and Karui (only Ezomyte seen).
- poe2wiki opens in the built-in browser on Akshay's PC; curl gets 403.

## Building pictures
From vaal.tools (`/mechanics/conquerors-of-wraeclast/`, 256x149, all 69 levels), saved by `scripts/kb/fetch_buildings.py`.
On 23 Dec 2026 its Supplies costs matched ours for all 69. poe2db and poe2wiki have no building art; wikily.gg has some but
its terms forbid copying. vaal.tools has no terms page; its robots.txt turns away AI crawlers, so only run the script by hand.
Faction picker art (`public/img/factions/towns/`) is cropped from the in-game "Choose your faction" window.
- **Seraph of Blind Devotion** also revives: its card says "Adjacent allied troops will be reborn" (pathofexile2.th.gl, poe2conquerors.com, wikily.gg). "Once" comes from vaal.tools' card only (Rebirth), read 2026-12-26; the Fridgely video says they revive and that more neighbours add to it. poe2db lists only Endurance. Added by `EXTRA` in build_factions.py. Other troops may have abilities poe2db leaves out; not audited.
- **Hotfix 9 (31 Dec 2026):** Execratus Poleaxe revives 80% (was 100%); one Bloodbound Archer no longer applies Siphoning Shot to every enemy. poe2db's league page still shows the old Poleaxe line, so `other-troops.json` was edited by hand. GGG says more army changes are coming.
