"""Draws the brazier flame the page puts on every castle (a still and a looping animation), with numpy noise.
Usage: python make-flame.py <public dir>"""
import sys, os
import numpy as np
from PIL import Image
W, H, N = 64, 112, 12
out = os.path.join(sys.argv[1], "img/castles/scene"); os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(4)
lat = rng.random((64, 64))


def noise(x, y):
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - xi, y - yi
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a = lat[yi % 64, xi % 64]; b = lat[yi % 64, (xi + 1) % 64]; c = lat[(yi + 1) % 64, xi % 64]; d = lat[(yi + 1) % 64, (xi + 1) % 64]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def frame(t):
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    u = (xx + 0.5) / W * 2 - 1; v = 1 - (yy + 0.5) / H          # v: 0 at the bottom, 1 at the top
    a = t / N * 2 * np.pi; ox, oy = np.cos(a) * 1.3, np.sin(a) * 1.3   # loop: the noise window moves in a circle
    n1 = noise(u * 2.2 + 10 + ox, v * 3.2 - t * 0 + 7 + oy); n2 = noise(u * 5 + 3 - oy, v * 6 + 11 + ox)
    u2 = u + (n1 - 0.5) * 1.1 * v + (n2 - 0.5) * 0.5 * v
    width = 0.78 * np.clip(v / 0.22, 0, 1) ** 0.5 * np.clip(1 - v, 0, 1) ** 0.9 + 1e-3
    body = np.clip(1 - np.abs(u2) / width, 0, 1) ** 0.6
    lick = np.clip(body * (1.25 - v * 0.6) + (n2 - 0.55) * 1.2 * v * body, 0, 1)
    stops = [0.0, 0.12, 0.35, 0.62, 0.85, 1.0]
    cols = np.array([[90, 8, 0], [170, 24, 0], [236, 78, 4], [255, 150, 20], [255, 214, 80], [255, 246, 200]], float)
    rgb = np.stack([np.interp(lick, stops, cols[:, i]) for i in range(3)], -1)
    alpha = np.clip(lick * 2.4, 0, 1) * np.clip((v - 0.0) / 0.05, 0, 1)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")


frames = [frame(t) for t in range(N)]
frames[0].save(os.path.join(out, "flame.png"))
frames[0].save(os.path.join(out, "flame.webp"), save_all=True, append_images=frames[1:], duration=80, loop=0, quality=80)
