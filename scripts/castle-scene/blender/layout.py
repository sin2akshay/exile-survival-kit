"""Spreads the 99 castles over a 1000 x 560 m world so each is a landmark with open land around it.
Writes layout.json: {index: [x, y]} in metres (x right, y up/away from camera) plus neighbours.
Usage: python layout.py <now.json> <out.json>"""
import json, math, sys
data = json.load(open(sys.argv[1]))
cs = data["data"] if isinstance(data, dict) and "data" in data else (data["castles"] if "castles" in data else data)
W, H = 1000.0, 560.0
xs = [c["block_x"] for c in cs]; ys = [c["block_y"] for c in cs]
x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
home = {c["index"]: [70 + (c["block_x"] - x0) / (x1 - x0) * (W - 140), 60 + (c["block_y"] - y0) / (y1 - y0) * (H - 120)] for c in cs}
pos = {k: v[:] for k, v in home.items()}
MIN = 64.0
ids = sorted(pos)
for it in range(900):
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            p, q = pos[a], pos[b]
            dx, dy = q[0] - p[0], q[1] - p[1]
            d = math.hypot(dx, dy) or 0.01
            if d < MIN:
                f = (MIN - d) / 3.0; dx /= d; dy /= d
                p[0] -= dx * f; p[1] -= dy * f; q[0] += dx * f; q[1] += dy * f
    for k in ids:
        p, h = pos[k], home[k]
        p[0] = max(45, min(W - 45, p[0] + (h[0] - p[0]) * 0.01))
        p[1] = max(45, min(H - 45, p[1] + (h[1] - p[1]) * 0.01))
mind = min(math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]) for i, a in enumerate(ids) for b in ids[i + 1:])
print("castles", len(ids), "min distance", round(mind, 1))
json.dump({"world": [W, H], "pos": {str(k): [round(v[0], 1), round(v[1], 1)] for k, v in pos.items()},
           "adj": {str(c["index"]): c["adjacent_castle_indices"] for c in cs}}, open(sys.argv[2], "w"))
