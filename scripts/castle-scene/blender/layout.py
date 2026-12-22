"""(Real-position mode) Keeps the real block positions: 1 block = BLOCK metres, with a seeded jitter inside the block and a minimum-distance relaxation.
Old spreading mode below was replaced.
Spreads the 99 castles over a 1000 x 560 m world so each is a landmark with open land around it.
Writes layout.json: {index: [x, y]} in metres (x right, y up/away from camera) plus neighbours.
Usage: python layout.py <now.json> <out.json>"""
import json, math, sys
data = json.load(open(sys.argv[1]))
cs = data["data"] if isinstance(data, dict) and "data" in data else (data["castles"] if "castles" in data else data)
import random
BLOCK, JIT = 58.0, 6.0
DX, DY = 52.0, 60.0     # two castles must be >= DX apart sideways OR >= DY apart in depth (a clear strip of land, seen from the camera)
rnd = random.Random(1801)           # fixed seed: positions never change between renders
xs = [c["block_x"] for c in cs]; ys = [c["block_y"] for c in cs]
x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
PAD = 80.0
W, H = (x1 - x0) * BLOCK + 2 * PAD, (y1 - y0) * BLOCK + 2 * PAD
home = {c["index"]: [PAD + (c["block_x"] - x0) * BLOCK + rnd.uniform(-JIT, JIT), PAD + (c["block_y"] - y0) * BLOCK + rnd.uniform(-JIT, JIT)] for c in cs}
pos = {k: v[:] for k, v in home.items()}
ids = sorted(pos)
def violation(p, q):
    dx, dy = abs(q[0] - p[0]), abs(q[1] - p[1])
    return dx < DX and dy < DY
for it in range(1500):
    moved = 0
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            p, q = pos[a], pos[b]
            if not violation(p, q):
                continue
            moved += 1
            dx, dy = q[0] - p[0], q[1] - p[1]
            nx, ny = DX - abs(dx), DY - abs(dy)     # how far to move along each axis to clear
            if nx * 1.15 < ny:                      # cheaper to separate sideways (keeps rows, x is the compressed axis)
                s = 1 if dx >= 0 else -1; f = nx / 2 * 0.6
                p[0] -= s * f; q[0] += s * f
            else:
                s = 1 if dy >= 0 else -1; f = ny / 2 * 0.6
                p[1] -= s * f; q[1] += s * f
    for k in ids:
        p, h = pos[k], home[k]
        p[0] += (h[0] - p[0]) * 0.0015; p[1] += (h[1] - p[1]) * 0.0015
    if not moved:
        break
bad = sum(1 for i, a in enumerate(ids) for b in ids[i + 1:] if violation(pos[a], pos[b]))
print("overlapping pairs (camera view):", bad, "after", it + 1, "passes")
print("overlap pairs:", [(a, b) for i, a in enumerate(ids) for b in ids[i + 1:] if violation(pos[a], pos[b])])
W = max(W, max(p[0] for p in pos.values()) + PAD); H = max(H, max(p[1] for p in pos.values()) + PAD)
mind = min(math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]) for i, a in enumerate(ids) for b in ids[i + 1:])
print("castles", len(ids), "min distance", round(mind, 1))
json.dump({"world": [W, H], "pos": {str(k): [round(v[0], 1), round(v[1], 1)] for k, v in pos.items()},
           "adj": {str(c["index"]): c["adjacent_castle_indices"] for c in cs}}, open(sys.argv[2], "w"))
