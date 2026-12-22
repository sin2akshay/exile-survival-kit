"""Cuts the whole-map render into web tiles for the Castles page.
Usage: python make-tiles.py <render.png> <render.png.layout.json> <public dir>
Writes <public>/img/castles/scene/overview.webp (2400 px wide), t_<row>_<col>.webp (4 rows x 8 cols)
and <public>/data/scene-layout.json ({castles: {index: [x 0..1, y 0..1, style]}})."""
import json, os, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, lay, pub = sys.argv[1:4]
if not os.path.exists(src) and os.path.exists(src[:-4] + "_00.png"):   # quarters from fullmap.py QUAD=1: stitch 2 x 2
    stem = src[:-4]; q = [[Image.open(f"{stem}_{r}{c}.png").convert("RGB") for c in range(2)] for r in range(2)]
    im = Image.new("RGB", (q[0][0].width + q[0][1].width, q[0][0].height + q[1][0].height))
    for r in range(2):
        for c in range(2):
            im.paste(q[r][c], (c * q[0][0].width, r * q[0][0].height))
else:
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
