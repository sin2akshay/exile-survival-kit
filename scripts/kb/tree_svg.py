"""Draws a simulated Genesis Tree diagram (our own SVG) for a set of picked nodes.

  python3 -I scripts/kb/tree_svg.py <key> <out.svg>

Reads docs/kb/data/genesis-tree-1.0.json (poe2db tree data, positions computed from its
groups) and docs/kb/data/genesis-breach-picks.json (ordered node ids per tree key).
Picked nodes are numbered in pick order; the rest of the nearby tree is drawn dim.
"""
import json, sys, html
T = json.load(open("docs/kb/data/genesis-tree-1.0.json"))["nodes"]
P = json.load(open("docs/kb/data/genesis-breach-picks.json"))
key, out = sys.argv[1], sys.argv[2]
ids = P[key]; lit = set(ids)
xs = [T[i]["x"] for i in ids]; ys = [T[i]["y"] for i in ids]
M = 650
x0, x1, y0, y1 = min(xs) - M, max(xs) + M, min(ys) - M, max(ys) + M
W = 760.0; sc = W / (x1 - x0); H = (y1 - y0) * sc
f = lambda v, o: round((v - o) * sc, 1)
s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" role="img" aria-label="Genesis Tree picks">',
     '<rect width="100%" height="100%" fill="#080b10"/>']
inb = lambda i: x0 <= T[i]["x"] <= x1 and y0 <= T[i]["y"] <= y1
for a, n in T.items():
    for b in n["to"]:
        if a < b and inb(a) and inb(b) and not (a in lit and b in lit):
            s.append(f'<line x1="{f(n["x"],x0)}" y1="{f(n["y"],y0)}" x2="{f(T[b]["x"],x0)}" y2="{f(T[b]["y"],y0)}" stroke="#1d2633" stroke-width="2"/>')
for a in ids:
    for b in T[a]["to"]:
        if b in lit and a < b:
            s.append(f'<line x1="{f(T[a]["x"],x0)}" y1="{f(T[a]["y"],y0)}" x2="{f(T[b]["x"],x0)}" y2="{f(T[b]["y"],y0)}" stroke="#ffb02e" stroke-width="4" stroke-linecap="round"/>')
for i, n in T.items():
    if inb(i) and i not in lit:
        s.append(f'<circle cx="{f(n["x"],x0)}" cy="{f(n["y"],y0)}" r="{7 if n["notable"] else 4}" fill="#101a26" stroke="#2a3646" stroke-width="1.5"/>')
for k, i in enumerate(ids):
    n = T[i]; cx, cy = f(n["x"], x0), f(n["y"], y0); r = 17 if (n["notable"] or n["keystone"] or k == 0) else 13
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#2a1d08" stroke="#ffb02e" stroke-width="2.5"/>')
    s.append(f'<text x="{cx}" y="{cy+5}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="{15 if k else 12}" fill="#ffe2a8">{"Start" if k == 0 else k}</text>')
s.append("</svg>")
open(out, "w").write("\n".join(s))
