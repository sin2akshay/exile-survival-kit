"""Colour grade for the terrain render, baked into the overview and tiles (no Blender needed):
deep cool green ground, blue-grey lit mountains, soft pools of light and shaded edges.
Usage: python grade-terrain.py <public dir>   (run once on fresh make-tiles.py output)"""
import sys, os, json
import numpy as np
from PIL import Image
pub = sys.argv[1]
scene = os.path.join(pub, "img/castles/scene")
lay = json.load(open(os.path.join(pub, "data/scene-layout.json")))["castles"]
rng = np.random.default_rng(11)
# light field on a small grid over the whole map (0..1 map coordinates, 200 x 112 aspect)
gy, gx = np.mgrid[0:225, 0:401]; fx, fy = gx / 400.0, gy / 224.0
light = np.full(fx.shape, 0.74)
pts = np.array([v[:2] for v in lay.values()])
dens = np.zeros(fx.shape)
for x, y in pts:
    dens += np.exp(-(((fx - x) * 1.79) ** 2 + (fy - y) ** 2) / (2 * 0.06 ** 2))
light += 0.34 * np.clip(dens / 5.0, 0, 1)
for _ in range(16):
    x, y, r, a = rng.random(), rng.random(), rng.uniform(0.05, 0.13), rng.choice([-0.2, 0.28])
    light += a * np.exp(-(((fx - x) * 1.79) ** 2 + (fy - y) ** 2) / (2 * r ** 2))
edge = np.minimum(np.minimum(fx, 1 - fx) * 1.79, np.minimum(fy, 1 - fy))
light *= 0.66 + 0.34 * np.clip(edge / 0.16, 0, 1)
LIGHT = Image.fromarray(np.clip(light * 160, 0, 255).astype(np.uint8))


LIGHT_ONLY = "--light-only" in sys.argv   # the render already has the colours; only add the light pools and shaded edges


def grade(path, x0, y0, x1, y1):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32) / 255
    l = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    snow = np.clip((l - 0.36) / 0.25, 0, 1)[..., None]
    warm = np.clip((a[..., 0] - a[..., 2] - 0.015) * 14, 0, 1)[..., None]          # olive/brown ground and rock
    water = np.clip((a[..., 2] - a[..., 0]) * 16, 0, 1)[..., None]
    ground = np.stack([l * 0.62, l * 1.08, l * 0.80], -1)                           # deep cool green
    out = a * (1 - 0.85 * warm) + ground * 0.85 * warm
    out = out * (1 - water * 0.35) + np.stack([l * 0.55, l * 0.98, l * 1.12], -1) * water * 0.35
    rock = np.stack([l * 1.22, l * 1.38, l * 1.62], -1)                             # lit blue-grey faces
    out = out * (1 - snow) + rock * snow
    out = np.clip((out - 0.17) * 1.22 + 0.165, 0, 1)                                # a little more contrast
    if LIGHT_ONLY:
        out = np.clip((a - 0.17) * 1.08 + 0.17, 0, 1)
    W, H = im.size
    m = LIGHT.transform((W, H), Image.EXTENT, (x0 * 400, y0 * 224, x1 * 400, y1 * 224), Image.BILINEAR)
    out *= (np.asarray(m, dtype=np.float32) / 160)[..., None]
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(path, quality=82, method=4)


grade(os.path.join(scene, "overview.webp"), 0, 0, 1, 1)
for r in range(4):
    for c in range(8):
        grade(os.path.join(scene, f"t_{r}_{c}.webp"), c / 8, r / 4, (c + 1) / 8, (r + 1) / 4)
print("graded")
