#!/usr/bin/env python3
"""Saves the stronghold building pictures (GGG's game art, as listed by vaal.tools) to public/img/factions/build/.
Also reports any building whose Supplies cost there differs from src/data/factions.json. Run with: python3 -I."""
import html, io, json, pathlib, re, time, unicodedata, urllib.request
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = "https://vaal.tools"
OUT = ROOT / "public/img/factions/build"

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "exile-survival-kit asset fetch"}), timeout=60) as r:
        return r.read()

def slug(name):
    plain = unicodedata.normalize("NFD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")

page = get(f"{SITE}/mechanics/conquerors-of-wraeclast/").decode()
data = json.loads((ROOT / "src/data/factions.json").read_text())
ours = {name: b for f in ("Ezomyte", "Maraketh", "Karui") for name, b in data[f]["buildings"].items()}
seen = {}
for row in re.finditer(r'<tr data-conquerors-row[^>]*data-entity-href="[^"]*/buildings/[^"]*"[^>]*data-sort-values="([^"]*)".*?src="(/images/conquerors/[^"]+\.webp)"', page, re.S):
    meta = json.loads(html.unescape(row[1]))
    seen[meta["name"]] = (row[2], sum(c["amount"] for c in meta.get("cost") or []))

missing = sorted(set(ours) - set(seen))
assert not missing, f"no picture for {missing}"
OUT.mkdir(parents=True, exist_ok=True)
for name, b in ours.items():
    path, cost = seen[name]
    if cost != (b["cost"] or 0):
        print("cost differs:", name, "ours", b["cost"], "vaal.tools", cost)
    im = Image.open(io.BytesIO(get(SITE + path))).convert("RGB")
    im.save(OUT / f"{slug(name)}.webp", quality=88)
    time.sleep(.3)
print(len(ours), "pictures saved;", "not on our page:", sorted(set(seen) - set(ours)))
