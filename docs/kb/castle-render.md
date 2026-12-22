# Castle map render (Blender)

How `public/img/castles/scene/*` and `public/data/scene-layout.json` are made. Everything is in `scripts/castle-scene/blender/`.

Setup (not in the repo's package.json): `uv venv --python 3.13 /tmp/bl && uv pip install --python /tmp/bl/bin/python bpy` (about 1 GB), then `TEX=/tmp/tex sh fetch-textures.sh` (CC0 Poly Haven textures; poe2wiki is not needed).

Steps:
1. `python layout.py public/data/castles-sample.json /tmp/layout.json`: real block positions at 58 m per block, a fixed jitter, and a rule that two castles are at least 52 m apart sideways or 60 m in depth (camera view), so every castle has clear land. A few tight pairs are drawn smaller.
2. `QUAD=1 EXPO=0.3 SKY=0.85 SUN=2.3 TEX=/tmp/tex python fullmap.py /tmp/layout.json /tmp/full.png 8400 16`: builds terrain (numpy noise: lakes, dunes, ridges, forest), three castle styles with 3 variants each (palace on sand, fortress on grass, timber keep near ridges, castle 18 Valako always timber), props, trees (about 100k linked copies), then renders four quarters. Setup about 12 min, rendering about 45 min on 4 CPU cores. Valako is the approved timber look.
3. `python make-tiles.py /tmp/full.png /tmp/full.png.layout.json public`: stitches quarters, writes the overview and 4 x 8 tiles, and the castle pixel positions.

Lighting is a large soft sun plus bluish sky light, matched to the brightness of Akshay's in-game map screenshots (mean luminance about 0.22 to 0.27, near-neutral colour). Castle positions come from the endgame grid, so no castle claims to sit in a real Wraeclast region. The background art is our own render, not GGG art.

Lessons: Object-coordinate textures streak on vertical walls (use box projection); `evaluated_depsgraph` per height query is very slow (use a BVH); instanced masters must be joined before copying; the Cycles sky node changed names in Blender 5.
