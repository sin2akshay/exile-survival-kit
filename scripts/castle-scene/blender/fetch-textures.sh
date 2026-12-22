#!/bin/sh
# Downloads the CC0 Poly Haven textures used by valako.py into $TEX (default /tmp/tex).
TEX=${TEX:-/tmp/tex}; mkdir -p "$TEX"; cd "$TEX" || exit 1
for a in rock_boulder_cracked rock_face brick_wall_02 wood_plank_wall sandy_gravel_02 rocky_terrain_02 forest_ground_04 coast_sand_rocks_02; do
  for m in diff nor_gl rough; do
    curl -s -m 60 -o "${a}_$m.jpg" "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/$a/${a}_${m}_2k.jpg"
  done
done
