"""Draws a simulated Genesis Tree diagram (our own SVG) for a set of picked nodes.

  python3 -I scripts/kb/tree_svg.py <key> <out.svg>

Reads docs/kb/data/genesis-tree-1.0.json (poe2db tree data, positions computed from its
groups) and docs/kb/data/genesis-breach-picks.json (ordered node ids per tree key).
Picked nodes are numbered in pick order; the rest of the nearby tree is drawn dim.
"""
import json, re, sys, html
T = json.load(open("docs/kb/data/genesis-tree-1.0.json"))["nodes"]
P = json.load(open("docs/kb/data/genesis-breach-picks.json"))
key, out = sys.argv[1], sys.argv[2]
def cl(t): return re.sub(r"\[([^\]|]*)\|([^\]]*)\]", r"\2", re.sub(r"\[([^\]|]*)\]", r"\1", t))
SHORT = {
    "Additional Item Chance": lambda st: re.sub(r".*?(\d+)%.*", r"\1% chance to Birth an extra item", st),
    "Catalyst Chance": lambda st: "15% chance for Birthed Currency to be a Catalyst",
    "Additional Duplicate Catalyst Chance": lambda st: "30% chance of an extra Catalyst of the same type",
    "Additional Different Catalyst Chance": lambda st: "30% chance of an extra Catalyst of a different type",
    "Increased Divine Orb Chance": lambda st: "50% increased chance to Birth Divine Orbs",
    "Reduced Hiveblood Consumed": lambda st: "Birthing uses 5% less Hiveblood",
}
def effect(n):
    st = cl(n["stats"][0]) if n["stats"] else ""
    if n.get("choices") and "cannot be" in n["choices"][0]:
        opts = [re.sub(r"Birthed Items cannot be (\w+) Amulets", r"\1", c) for c in n["choices"]]
        return "Choose one amulet type that cannot be Birthed: " + ", ".join(opts)
    if n.get("choices"):
        mine = [c for c in n["choices"] if "Mnemonic" in c]
        if mine: return cl(re.sub(r"<[^>]+>", "", mine[0]))
    return SHORT[n["name"]](st) if n["name"] in SHORT else st
ids = P[key]; lit = set(ids)
xs = [T[i]["x"] for i in ids]; ys = [T[i]["y"] for i in ids]
M = 650
x0, x1, y0, y1 = min(xs) - M, max(xs) + M, min(ys) - M, max(ys) + M
W = 760.0; sc = W / (x1 - x0); H = (y1 - y0) * sc
f = lambda v, o: round((v - o) * sc, 1)
s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" role="group" aria-label="Genesis Tree picks. Select a node for its effect.">',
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
    eff = "Start node" if k == 0 else effect(n)
    label = f'{"Start" if k == 0 else k}. {n["name"]}'
    s.append(f'<g class="tn" tabindex="0" role="button" aria-label="{html.escape(label + ": " + eff)}" data-t="{html.escape(label)}" data-e="{html.escape(eff)}">')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r+6}" fill="transparent"/>')
    s.append(f'<circle class="nd" cx="{cx}" cy="{cy}" r="{r}" fill="#2a1d08" stroke="#ffb02e" stroke-width="2.5"/>')
    s.append(f'<text x="{cx}" y="{cy+5}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="{15 if k else 12}" fill="#ffe2a8" pointer-events="none">{"Start" if k == 0 else k}</text></g>')
s.append("</svg>")
open(out, "w").write("\n".join(s))
