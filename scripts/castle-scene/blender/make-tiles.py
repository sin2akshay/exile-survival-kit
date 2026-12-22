"""Cuts the whole-map render into web tiles for the Castles page.
Usage: python make-tiles.py <render.png> <render.png.layout.json> <public dir>
Writes <public>/img/castles/scene/overview.webp (2400 px wide), t_<row>_<col>.webp (4 rows x 8 cols)
and <public>/data/scene-layout.json ({castles: {index: [x 0..1, y 0..1, style]}})."""
import json, os, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, lay, pub = sys.argv[1:4]
im = Image.open(src).convert("RGB")
out = os.path.join(pub, "img/castles/scene"); os.makedirs(out, exist_ok=True)
ov = im.resize((2400, round(2400 * im.height / im.width)), Image.LANCZOS); ov.save(os.path.join(out, "overview.webp"), quality=80)
TR, TC = 4, 8
for r in range(TR):
    for c in range(TC):
        box = (c * im.width // TC, r * im.height // TR, (c + 1) * im.width // TC, (r + 1) * im.height // TR)
        im.crop(box).save(os.path.join(out, f"t_{r}_{c}.webp"), quality=80)
d = json.load(open(lay))
os.makedirs(os.path.join(pub, "data"), exist_ok=True)
json.dump({"castles": d["castles"]}, open(os.path.join(pub, "data/scene-layout.json"), "w"), separators=(",", ":"))
print("tiles written", im.size)
