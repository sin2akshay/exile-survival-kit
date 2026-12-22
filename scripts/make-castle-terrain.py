"""Draws the Castles page's map background (public/img/castles/terrain.webp): our own illustration in the spirit of the in-game
world map (desert sand, forest, grey mountains, dark water). Not game art. Needs numpy and Pillow. Run: python3 scripts/make-castle-terrain.py"""
import numpy as np
from PIL import Image, ImageFilter

W, H = 2000, 1120
rng = np.random.default_rng(1989)

def fbm(octaves, base, persistence=0.5, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((H, W), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        gw, gh = base * 2 ** o + 2, int(base * 2 ** o * H / W) + 2
        g = r.random((gh, gw)).astype(np.float32)
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        out += np.asarray(img, np.float32) / 255 * amp; tot += amp; amp *= persistence
    return out / tot

def smooth_pre(x): return x
def norm(a): return (a - a.min()) / (a.max() - a.min())
base_h = norm(fbm(9, 3, 0.55, 1))
ridge = 1 - np.abs(norm(fbm(8, 4, 0.55, 11)) - 0.5) * 2   # ridged noise for mountain crests
h = norm(base_h * 0.75 + ridge * 0.25 * smooth_pre(base_h)) if False else norm(base_h + 0.35 * ridge * np.clip((base_h - 0.5) * 3, 0, 1))
m = norm(fbm(6, 3, 0.5, 2))            # moisture
tex = norm(fbm(3, 300, 0.6, 3))        # fine ground texture
tree = norm(fbm(2, 500, 0.7, 4))       # tree canopy speckle

def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
water = 1 - smooth(h, 0.30, 0.34)
mount = smooth(h, 0.62, 0.68)
forest = smooth(m + (tree - 0.5) * 0.12, 0.44, 0.50) * (1 - mount)
sand = (1 - forest) * (1 - mount)

C = lambda r, g, b: np.array([r, g, b], np.float32)
col = np.zeros((H, W, 3), np.float32)
sandc = C(150, 132, 96) * (0.8 + 0.4 * tex[..., None])
forc = C(36, 62, 38) * (0.55 + 0.9 * tree[..., None])
mouc = C(104, 108, 112) * (0.7 + 0.6 * tex[..., None])
col = sandc * sand[..., None] + forc * forest[..., None] + mouc * mount[..., None]
# lakes: dark teal, lighter near the shore
deep = C(14, 40, 46); shore = C(46, 92, 90)
wcol = deep + (shore - deep) * smooth(h, 0.22, 0.32)[..., None]
col = col * (1 - water[..., None]) + wcol * water[..., None]
# hillshade from the height map, light from the north west
gy, gx = np.gradient(h * 40)
shade = np.clip(0.95 - (gx + gy) * 2.4, 0.3, 1.7)
col *= (0.75 + 0.5 * shade)[..., None] * np.where(water > 0.5, 0.9, 1.0)[..., None]
# soft dark patches so the map is not one even tone, and a vignette
col *= (0.78 + 0.35 * norm(fbm(3, 2, 0.5, 9)))[..., None]
yy, xx = np.mgrid[0:H, 0:W]; v = ((xx / W - .5) ** 2 + (yy / H - .5) ** 2) * 2
col *= (1 - np.clip(v, 0, 1) * 0.75)[..., None]
col *= 0.78  # keep it dim so the castle badges and labels stand out
img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.4))
img.save("public/img/castles/terrain.webp", quality=74, method=6)
print("saved")
