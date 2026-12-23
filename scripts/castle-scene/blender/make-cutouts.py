"""Crops the transparent castle renders (fullmap.py with CUTOUTS=1) into small webp sprites for the page.
Usage: python make-cutouts.py <cut dir> <layout.json> <public dir>
Writes public/img/castles/scene/cut/<name>.webp and cuts.json: sprite size and ground-origin pixel per sprite,
plus metres-per-pixel and viewBox units per metre so the page can place and size them."""
import sys, os, json, math
from PIL import Image
import numpy as np
cut, lay, pub = sys.argv[1:4]
meta = json.load(open(os.path.join(cut, "cutouts.json")))
WW, WH = json.load(open(lay))["world"]
out = os.path.join(pub, "img/castles/scene/cut"); os.makedirs(out, exist_ok=True)
RES, OS, ELEV = meta["res"], meta["os"], meta["elev"]
items = {}
for f in sorted(os.listdir(cut)):
    if not f.endswith(".png"): continue
    mpp = meta["oss"][f[:-4]] / RES
    oy_full = RES / 2 + 9 * math.cos(math.radians(ELEV)) / mpp      # ground origin sits below the frame centre (camera targets z=9)
    im = Image.open(os.path.join(cut, f)).convert("RGBA"); a = np.asarray(im)[..., 3]
    ys, xs = np.where(a > 6)
    l, t, r, b = xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5
    im.crop((l, t, r, b)).save(os.path.join(out, f[:-4] + ".webp"), quality=88, method=6)
    # body width (opaque pixels only) for sizing, excludes the soft shadow
    ys2, xs2 = np.where(a > 128)
    sinE, cosE = math.sin(math.radians(ELEV)), math.cos(math.radians(ELEV))
    fires = []
    for x, y, z, s in meta["fires"][f[:-4]]:
        px = RES / 2 + x / mpp; py = RES / 2 - (y * sinE + (z - 9) * cosE) / mpp
        fires.append([round(float(px - l), 1), round(float(py - t), 1), s])
    oy = oy_full - t
    items[f[:-4]] = {"top": float(oy - (ys2.min() - t)), "bot": float((ys2.max() - t) - oy), "fires": fires, "w": int(r - l), "h": int(b - t), "ox": float(RES / 2 - l), "oy": float(oy_full - t), "body": int(xs2.max() - xs2.min()), "mpp": mpp}
json.dump({"upm": 200 / (WW + 40), "cs": meta["cs"], "items": items}, open(os.path.join(out, "cuts.json"), "w"), separators=(",", ":"))
print(len(items), "sprites", json.dumps(items["palace0"]) if "palace0" in items else "")
