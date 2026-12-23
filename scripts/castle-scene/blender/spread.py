"""Spreads the castles over the whole picture so there is land between them, keeping neighbours and regions recognisable.
Works in the page's map units (200 x 112) and writes the result back as world positions for fullmap.py.
Usage: python spread.py <layout.json from layout.py> <scene-layout.json from the last render> <out.json>"""
import json, math, sys
import numpy as np

lay = json.load(open(sys.argv[1])); scene = json.load(open(sys.argv[2]))["castles"]
ids = sorted(lay["pos"], key=int)
world = np.array([lay["pos"][k] for k in ids], float)
pic = np.array([[scene[k][0] * 200, scene[k][1] * 112] for k in ids], float)
A = np.c_[world, np.ones(len(ids))]
M = np.linalg.lstsq(A, pic, rcond=None)[0]          # world -> picture (the camera is orthographic)
lo, hi = np.array([11.0, 12.0]), np.array([189.0, 102.0])
home = lo + (pic - pic.min(0)) / (pic.max(0) - pic.min(0)) * (hi - lo)
pos = home.copy()
want = np.array([14.0, 12.6])                       # least distance between two castles, sideways / up-down
for it in range(3000):
    for i in range(len(ids)):
        d = (pos - pos[i]) / want
        r = np.hypot(d[:, 0], d[:, 1]); r[i] = 9
        for j in np.nonzero(r < 1)[0]:
            v = d[j] / max(r[j], 1e-3) * (1 - r[j]) * want * 0.22
            pos[i] -= v; pos[j] += v
    pos += (home - pos) * (0.006 if it < 2400 else 0.0)
    pos = np.clip(pos, lo, hi)
dist = [np.hypot(*((pos[j] - pos[i]) / want)) for i in range(len(ids)) for j in range(i + 1, len(ids))]
move = np.linalg.norm(pos - home, axis=1)
print("closest pair %.2f of target, mean move %.1f, max move %.1f" % (min(dist), move.mean(), move.max()))
new = np.linalg.solve(M[:2].T, (pos - M[2]).T).T
lay["pos"] = {k: [round(float(v[0]), 1), round(float(v[1]), 1)] for k, v in zip(ids, new)}
print("world x", new[:, 0].min().round(), new[:, 0].max().round(), "y", new[:, 1].min().round(), new[:, 1].max().round(), "of", lay["world"])
json.dump(lay, open(sys.argv[3], "w"))
