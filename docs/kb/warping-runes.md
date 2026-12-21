---
name: warping-runes
description: Socketable runes that unlock extra mod pools or extra mods on equipment
---
# Warping runes (Augment sockets)

Sources: RePoE fork `base_items.json` (item descriptions and drop levels) and `mods.json` (the pools), read 2026-12-21; poe2db (Katla's Gloom page, stored copy dated 2026-12-17); poe2 wiki on Fextralife (Katla's Gloom). Corrected on 2026-12-21 after Akshay pointed out the mechanic. Earlier guides wrongly called these mods "desecrated-only".

A **Warping rune** is socketed into an empty **Augment Socket**. Katla's Gloom is worded "Gloves: Can roll Decay modifiers" (wiki, poe2db). Socketing it lets that mod pool roll on the item, alongside its normal mods. Most of these runes can't be removed or replaced once socketed. The wiki says Katla's Gloom can't go into Corrupted or Sanctified items (since patch 0.5.4). Drop level 65 and "found randomly" (wiki). poe2db showed it at about 1 Divine and 1,500 gold on 2026-12-17.

| Rune | Goes in | Unlocks | Replaceable |
|---|---|---|---|
| Katla's Gloom | Gloves | `decay` pool: ignite, bleed, poison and ailment magnitude, faster ailments, ailment duration, leech, wither, curse and exposure mods | No |
| Kolr's Hunt | Gloves | `marksman` pool: projectile damage, speed, mark effect, pierce, chain, fork, projectile and mark skill levels | No |
| Cadigan's Epiphany | Gloves | creates a jewel socket (RePoE description only) | No |
| Uhtred's Sidereus | Boots | `chronomancy` pool: movement speed 24-32% (with slow potency), sprint speed, dodge roll, cooldown speed, skill duration | No |
| Vorana's Carnage | Helmet | `berserking` pool: maximum rage, warcry mods, armour break, glory, combo | No |
| Thrud's Might | Weapon | `destruction` pool: physical, fire, cold, lightning, chaos, mana and elemental modifier effect | No |
| Medved's Tending | Body Armour | `soul` pool: life, mana and spirit percent, hybrid spirit or mana defences, resistance pairs with chaos | No |
| Serle's Triumph | Any equipment | an additional suffix (RePoE description; effect text not read) | No |
| Astrid's Creativity (Astri's) | Any equipment | an additional crafted mod | Yes, can be replaced by other Augment items |
| Aldur's Legacy | Kalguuran or Ezomyte unique | destroys the unique to create a new Rune | n/a |

All have drop level 65 in RePoE except where noted. Pool contents with tiers are in `mods/rune-pools.md` (generated). Tiers there are 45 and 75 for decay and marksman, 65 for soul and destruction.

## How guides should use this
- A mod that is not in a slot's normal table may come from one of these pools. Check `mods/rune-pools.md` before calling a mod "desecrated-only".
- The rune has to be socketed before you roll for its mods. The item needs an empty Augment Socket.
- Not verified: the exact effect text of every rune besides Katla's Gloom, the weights of pool mods against normal mods, and whether desecrated reveals draw from the unlocked pool.
