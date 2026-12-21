---
name: mod-rules
description: How to read the mod files and the rules guides must obey
---
# Mod rules

Source: RePoE fork `mods.json` (last-modified 2026-12-21, PoE2 1.0) and poe2db, read 2026-12-21. The file includes 1.0 content (for example the Conqueror's Heart of Ice body armour mod, `ConquerorsBodyArmourHeartOfIce1`, a suffix at item level 65).

## Level gates can be bypassed this league
Some new currency in this league lets mods roll above an item's normal level gate. Akshay verifies level corrections by hand. Do not "fix" an item level or tier-by-level in a guide card from these tables alone. Fix prefix and suffix labels, wording and ranges that match no tier at all.

## Reading `mods/<slot>.md`
- A line is one mod **family**: `**Family** (stat id): ilvl: range; ilvl: range`. Each pair is a tier. Higher required item level means a better tier. Ranges are what the mod rolls between.
- Prefix and suffix are fixed per mod. An item has at most 3 prefixes and 3 suffixes (rare). A guide card must label each mod with the side its family is under.
- A bracketed tag like `[int_armour]` means the mod only rolls on that defence type: `str_armour` is an armour base, `dex_armour` evasion, `int_armour` energy shield, and the others are hybrids.
- The same effect can appear as separate families for different bases (for example spell skill levels have one-hand, two-hand and per-element families). Use the family listed for the item's own file.
- `Gain/increased/more` wording: stat ids ending `_final` are "more" multipliers (staff and wand spell damage are "more Spell Damage"). Others are "increased".

## Hard rules for guide cards
1. A card must not show a value below the lowest tier of its family (for example boots life starts at 10) or above the top tier. Item-level gates are not enforced, see above.
2. Prefix or suffix must match the list. Do not guess.
3. A mod missing from a slot's table may come from a **Warping rune pool** (`mods/rune-pools.md`, `warping-runes.md`), for example Decay mods on gloves with Katla's Gloom. Do not call it desecrated-only without checking. Essence-only, desecrated and Bloodmark mods are not marked in `mods.json` (`is_essence_only` is empty). They roll at their own item level rules, so say so in the card note rather than quoting a tier from these files. A mod that is not in the slot file may still be a valid essence or desecrated mod. Check poe2db before showing it.
4. Use game wording: "+N to Level of all Spell Skills", "N% increased Cast Speed", "+N to maximum Energy Shield", "N% to Fire Resistance" (shown with a plus sign in game: "+N% to Fire Resistance").
5. Mark every number on a card as an example roll. Ranges come from these files, not from a creator's memory.

## Facts verified from RePoE (2026-12-21)
- Movement speed on boots is a prefix: 10 / 15 / 20 / 25 / 30 / 35 percent at item levels 1 / 16 / 33 / 46 / 65 / 82.
- Spirit on amulets and body armour is a prefix (`base_spirit_from_equipment`). Amulet tiers: 30-33 at 16, 34-37 at 25, 38-42 at 33, 43-46 at 46, 47-50 at 54.
- Spell skill levels on an amulet are a suffix: +1 at 10, +2 at 41, +3 at 75.
- Staff spell damage is a prefix "more Spell Damage": 77-87 at 70 and 88-99 at 80. Wand: 47-51 at 70, 52-57 at 80.
- Staff cast speed is a suffix: 34-37 at 60, 38-42 at 70, 43-48 at 80. Amulet cast speed tops at 21-24 at 66.
- Bows: the "+N Level of all Projectile Skills" suffix is 2 at 36, 3 at 55, 4 at 81. Added physical damage is a prefix. Local attack speed is a suffix.
- Two-hand weapons: "+N Level of all Melee Skills" suffix is 3 at 36, 4 at 55, 5 at 81.
- Body armour: flat local Energy Shield (Resplendent) is 91-96 at item level 79, a prefix. Percent Energy Shield tops at 101-110 (Unfaltering, item level 75). Spirit tops at 57-61 at 78.
- Resistances: elemental top tier is 41-45 at item level 82; chaos top tier 24-27 at 81.
