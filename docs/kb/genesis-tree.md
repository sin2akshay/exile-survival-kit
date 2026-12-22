# Genesis Tree (1.0)

Source: poe2db tree data, `https://poe2db.tw/data/the-genesis-tree/1.0/data_us.json` (fetched 2026-12-21). Page: https://poe2db.tw/the-genesis-tree/.

- `data/genesis-tree-1.0.json`: all 248 nodes with name, effect text, notable/keystone flag, computed position (`x`, `y`), neighbours (`to`) and, for choice nodes, the options (`choices`).
- `data/genesis-breach-picks.json`: ordered node ids picked in the creator sheet's three screenshots (`currency`, `catalysts`, `amulets`), each starting at its womb. Matched to the screenshots by fitting the tree's edges to the lit lines (the nodes line up exactly).
- `scripts/kb/tree_svg.py <key> <out.svg>` draws our own diagram of a set of picks (`public/img/trees/genesis-*.svg`, with hover and tap tooltips per node).

## Structure
Five womb start nodes: Currency (-728, 173), Amulet (1601, 78), Ring (-1704, 3076), Breachstone (182, 3169), Belt (1808, 3040). Each branch grows from its womb. Points available: 123 (poe2db).

## Picks used by the Breach Hiveblood farm (sheet, 2026-12-21)
Each is 15 nodes in pick order.
- **Currency (Divines and Collarbone):** 8x Additional Item Chance (20% surpassing chance of an extra item), Curse of the Abyss (2% Altered Collarbone), 3x more Additional Item Chance, 2x Increased Divine Orb Chance (50%), Nurture Divinity (100% more Divine Orbs).
- **Catalysts:** Additional Item Chance, 4x Catalyst Chance (15%), 5x Additional Duplicate Catalyst Chance (30% same type), 2x Additional Different Catalyst Chance (30%), Complete Refinement (can only Birth Catalysts), Jewel Catalyst Chance (4%), Enhanced Creation (10% Jewel Catalysts).
- **Amulets:** Modifier Level (min 20), Suffix Modifier Values (two extra rolls), Suffix Modifier Level (min 30), Resistance Modifier Level (min 40), 5x Additional Item Chance (10%), 2x Reduced Hiveblood Consumed (5%), Burn the Harvest and Potential Ignored (each: choose one amulet type that cannot be Birthed), Forms Beyond Understanding (10% Lament, Portent or Absent), Increased Absent Amulet Chance (100%).

Choice node options: Burn the Harvest excludes Crimson, Azure, Lunar or Bloodstone Amulets; Potential Ignored excludes Amber, Lapis, Jade or Stellar Amulets.

## Other notes
The master and Breach Atlas screenshots in the guide are the sheet author's (credited in the captions); the Breach Atlas tree nodes are not named (the Atlas tree data is `https://poe2db.tw/data/atlas-skill-tree/1.0/data_us.json`).
