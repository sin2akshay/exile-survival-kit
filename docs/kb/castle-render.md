# Castle map render (Blender)

How `public/img/castles/scene/*` and `public/data/scene-layout.json` are made. Everything is in `scripts/castle-scene/blender/`.

Setup (not in the repo's package.json): `uv venv --python 3.13 /tmp/bl && uv pip install --python /tmp/bl/bin/python bpy` (about 1 GB), then `TEX=/tmp/tex sh fetch-textures.sh` (CC0 Poly Haven textures; poe2wiki is not needed).

Steps:
1. `python layout.py public/data/castles-sample.json /tmp/layout.json`: real block positions at 58 m per block, a fixed jitter, and a rule that two castles are at least 52 m apart sideways or 60 m in depth (camera view), so every castle has clear land. A few tight pairs are drawn smaller.
2. `QUAD=1 EXPO=0.3 SKY=0.85 SUN=2.3 TEX=/tmp/tex python fullmap.py /tmp/layout.json /tmp/full.png 8400 16`: builds terrain (numpy noise: lakes, dunes, ridges, forest), three castle styles with 3 variants each (palace on sand, fortress on grass, timber keep near ridges, castle 18 Valako always timber), props, trees (about 100k linked copies), then renders four quarters. Setup about 12 min, rendering about 45 min on 4 CPU cores. Valako is the approved timber look.
3. `python make-tiles.py /tmp/full.png /tmp/full.png.layout.json public`: stitches quarters, writes the overview and 4 x 8 tiles, and the castle pixel positions.

Lighting is a large soft sun plus bluish sky light, matched to the brightness of Akshay's in-game map screenshots (mean luminance about 0.22 to 0.27, near-neutral colour). Castle positions come from the endgame grid, so no castle claims to sit in a real Wraeclast region. The background art is our own render, not GGG art.

Lessons: Object-coordinate textures streak on vertical walls (use box projection); `evaluated_depsgraph` per height query is very slow (use a BVH); instanced masters must be joined before copying; the Cycles sky node changed names in Blender 5.

## Sprites over an empty terrain (0.30.0)
- Terrain: `NOCASTLES=1 QUAD=1 ... fullmap.py layout.json out.png 8400 16`, then `make-tiles.py`. Castles are only hidden, so their warm lights and flattened plateaus stay in the ground.
- Sprites: `CUTOUTS=1 CUTDIR=/tmp/cut ... fullmap.py layout.json x.png`, then `make-cutouts.py /tmp/cut layout.json public`. Each of the 9 models (3 styles x 3 variants) is rendered alone on a shadow catcher, same sun and sky, ortho camera at 50 degrees; the timber keep gets a 1.55x wider frame because it is tall. `cuts.json` holds each sprite's size, ground-origin pixel and metres per pixel.
- Page: sprite width is the body width x a boost that is big on the whole map (30-58 px, limited by the nearest neighbour) and eases to 1 by zoom 2.8; the node sits at the castle's foot and keeps one screen size.

## Fixes in 0.33.0
- Apply every part's transform before joining a model (`finish_master`), or the first part's rotation twists the whole castle.
- After `make-tiles.py`, run `grade-terrain.py public` once (colour grade and light pools, no render).
- `make-flame.py public` draws the flame images; brazier positions per sprite are in `cuts.json`.

## Spacing and terrain (0.38.0)
Order for a new landscape or new castle positions:
1. `spread.py layout.json public/data/scene-layout.json spread.json` spreads the castles over the whole picture.
2. Keep each castle's sprite style: copy the old `scene-layout.json` aside and pass it as `STYLES=<copy>`.
3. `NOCASTLES=1 QUAD=1 STYLES=... TEX=/tmp/tex EXPO=0.3 SKY=0.85 SUN=2.3 python fullmap.py spread.json terr.png 8400 16` (about 30 min on 4 cores).
4. `make-tiles.py terr.png terr.png.layout.json public`, then `grade-terrain.py public --light-only` once.
5. Bump the `?v=` on the scene files in `CastleMap.tsx`, or browsers mix old tiles with new positions.
A quick look first: width 1800, 6 samples, no `QUAD` (about 5 min).
