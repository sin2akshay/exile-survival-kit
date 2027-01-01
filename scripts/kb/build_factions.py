#!/usr/bin/env python3
"""Builds src/data/factions.json and the troop art from poe2db's faction pages.
Run: python3 -I scripts/kb/build_factions.py
Gold, Supplies, production and troop numbers come from poe2db. Which building needs which (NEEDS)
and the screenshot grid (GRID) are kept here; check both after a game patch."""
import json, re, pathlib, urllib.error, urllib.request
from bs4 import BeautifulSoup

FACTIONS = ["Ezomyte", "Maraketh", "Karui"]
ROOT = pathlib.Path(__file__).resolve().parents[2]

# building -> the building it needs first (from the game files, as listed by PoExile)
NEEDS = {}
def chain(*names):
    for a, b in zip(names, names[1:]): NEEDS[b] = a
chain("Barracks I", "Barracks II", "Barracks III"); chain("Iron Hall I", "Iron Hall II")
chain("Archery Range I", "Archery Range II", "Archery Range III"); chain("Tavern I", "Tavern II"); chain("Tavern I", "Adventurer's Guild")
chain("Mage Academy I", "Mage Academy II", "Thaumaturgic Wing"); chain("Draiocht Grove I", "Draiocht Grove II")
chain("Witchdoctor's Hut", "Occult Altar"); chain("Ritual Site I", "Ritual Site II", "Ritual Site III")
chain("Javelin Range I", "Javelin Range II"); chain("Spearfighter Garrison I", "Spearfighter Garrison II")
chain("Crimson Blade Hall I", "Crimson Blade Hall II"); chain("Kabala Clan Hatchery I", "Kabala Clan Hatchery II", "Kabala Spirit Lodge")
chain("Red Guard Barracks I", "Red Guard Barracks II"); chain("Lost Men Haven I", "Lost Men Haven II"); chain("Lost Men Haven I", "Mescaline Den")
chain("Trading Post I", "Trading Post II", "Trading Post III", "Trading Post IV", "Trading Post V")
chain("Fishing Village I", "Fishing Village II", "Fishing Village III"); chain("Naval Outpost I", "Naval Outpost II", "Naval Outpost III")
chain("Jade Quarry I", "Jade Quarry II", "Jade Quarry III"); chain("Jade Quarry I", "Jade Carver")
chain("Pā Stronghold I", "Pā Stronghold II", "Pā Stronghold III"); chain("Pā Bulwark I", "Pā Bulwark II", "Pā Bulwark III")
chain("Ancestral Shrine I", "Ancestral Shrine II"); chain("Ancestral Shrine I", "Sanctum of Hinekora"); chain("Forest of Tawhoa", "Volcano I", "Volcano II", "Temple of Ngamahu")

# columns of the in-game building window; None starts the lower row
GRID = {
 "Ezomyte": [["Barracks I","Barracks II","Barracks III"], ["Iron Hall I","Iron Hall II",None,"Cathedral"],
   ["Archery Range I","Archery Range II","Archery Range III",None,"Draiocht Grove I","Draiocht Grove II"],
   ["Tavern I","Tavern II",None,"Adventurer's Guild"], ["Mage Academy I","Mage Academy II",None,"Thaumaturgic Wing"],
   ["Clanless Thicket","Witchdoctor's Hut","Occult Altar",None,"Ritual Site I","Ritual Site II","Ritual Site III"]],
 # no screenshots of these two, so one column per family of buildings
 "Maraketh": [["Javelin Range I","Javelin Range II","Blasphemous Spire"], ["Spearfighter Garrison I","Spearfighter Garrison II","Dekharas Arsenal",None,"Red Guard Barracks I","Red Guard Barracks II"],
   ["Crimson Blade Hall I","Crimson Blade Hall II","Sekhema's Keep",None,"Chimera Rookery"], ["Kabala Clan Hatchery I","Kabala Clan Hatchery II","Kabala Spirit Lodge"],
   ["Lost Men Haven I","Lost Men Haven II","Mescaline Den"], ["Trading Post I","Trading Post II","Trading Post III","Trading Post IV","Trading Post V"]],
 "Karui": [["Fishing Village I","Fishing Village II","Fishing Village III",None,"Naval Outpost I","Naval Outpost II","Naval Outpost III"],
   ["Pā Stronghold I","Pā Stronghold II","Pā Stronghold III"], ["Pā Bulwark I","Pā Bulwark II","Pā Bulwark III"],
   ["Ancestral Shrine I","Ancestral Shrine II","Sanctum of Hinekora"], ["Forest of Tawhoa","Volcano I","Volcano II","Temple of Ngamahu"],
   ["Jade Quarry I","Jade Quarry II","Jade Quarry III","Jade Carver"]],
}
# buildings with no troop line: what they do
EFFECT = {"Ritual Site I": "Cultist Archers and Witches come 10% faster", "Ritual Site II": "Cultist Archers and Witches come 15% faster",
  "Ritual Site III": "Cultist Archers and Witches come 25% faster", "Red Guard Barracks II": "Training Heavy Infantry costs 50% less",
  "Jade Carver": "Jade upgrades cost 40% less", "Jade Quarry I": "Makes Jade, used to upgrade troops", "Jade Quarry II": "More Jade",
  "Jade Quarry III": "Even more Jade", "Spearfighter Garrison II": "Faridun Spearwomen come faster", "Pā Bulwark III": "Faster Ancestral Warriors, Karui Warriors and Hornbearers"}
for i, n in enumerate(["I","II","III","IV","V"]): EFFECT[f"Trading Post {n}"] = f"All troops come {10 if i < 3 else 20}% faster"

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read()
def art(url, sub):
    name = url.rsplit("/", 1)[1]
    p = ROOT / "public/img/factions" / sub / name
    if not p.exists(): p.write_bytes(get(url))
    return f"{sub}/{name}"

def full_art(url):
    """The tall portrait of the game's hire window; None where poe2db has only the round one."""
    if "SmallPortrait" not in url: return None
    try: return art(url.replace("SmallPortrait", "LargePortrait"), "troops")
    except urllib.error.HTTPError: return None

def parse_troops(cols):
    troops = {}
    for col in cols:
        name = col.select_one("span[data-hover]").get_text(strip=True)
        props = {}
        for p in col.select("div.property"):
            k, _, v = p.get_text(" ", strip=True).partition(":")
            props[k] = v.strip()
        # the card's small icons: kind of troop (Human, Melee...) and elemental weaknesses or resistances
        tags, resists = [], []
        for i in col.select("div.property")[0].select("img"):
            label = i.get("data-bs-title")
            if label: resists.append({"name": label, "icon": art(i["src"], "icons")})
            else: tags.append({"name": i["src"].rsplit("IconTag", 1)[1].split(".")[0], "icon": art(i["src"], "icons")})
        lines = []
        for m in col.select("div.explicitMod > div"):
            icon = m.find("img"); text = re.sub(r"\s+", " ", m.get_text(" ", strip=True))
            lines.append({"text": text, "icon": art(icon["src"], "icons") if icon else None})
        t = troops.setdefault(name, {"name": name, "tags": tags, "resists": resists, "power": int(props["Power"]), "life": int(props["Life"]), "damage": int(props["Damage"]),
              "gold": None, "outpost": None, "portrait": art(col.find("img")["src"], "troops"), "full": full_art(col.find("img")["src"]), "lines": lines, "from": None, "building": None, "perHour": 0})
        # the same troop is listed once per rank; only one of them carries the stronghold price
        if props.get("Bastion Cost"): t["gold"] = int(props["Bastion Cost"].split()[0])
        if props.get("Atlas Cost"): t["outpost"] = int(props["Atlas Cost"].split()[0])
    return troops

# abilities on the troop card that poe2db leaves out
EXTRA = {"Seraph of Blind Devotion": "Adjacent Allied Troops are reborn once"}

out = {}
for f in FACTIONS:
    s = BeautifulSoup(get(f"https://poe2db.tw/us/{f}"), "html.parser")
    troops = parse_troops(s.select("#Troops div.col"))
    buildings = {}
    for col in s.select("#Buildings div.col"):
        box = col.select_one("div.flex-grow-1")
        name = box.find(string=True, recursive=False).strip()
        divs = box.find_all("div", recursive=False)
        cost = int(divs[0].get_text(" ", strip=True).split(":")[1])
        b = {"name": name, "cost": cost, "needs": NEEDS.get(name), "troop": None, "kind": "economy", "effect": EFFECT.get(name)}
        span = box.select_one("span[data-hover]")
        if span:
            b["troop"] = span.get_text(strip=True)
            add = re.search(r"\+(\d+)", span.parent.get_text(" ", strip=True))
            text = box.get_text(" ", strip=True)
            t = troops[b["troop"]]
            if add:
                b["kind"] = "speed" if "Increases the production" in text else "recruit"
                b["perHour"] = int(add.group(1)); t["perHour"] += b["perHour"]
                if b["kind"] == "recruit": t["building"] = name
            else:
                b["kind"] = "train"; t["building"] = name
                src = re.search(r"Allows (?:your )?(.+?) to be", text) or re.search(r"Allows (Druids) to lead your (.+?)\.", text)
                if src:
                    raw = src.group(src.lastindex)
                    t["from"] = next((n for n in troops if raw in (n, n + "s", n.replace("man", "men"), n.replace("woman", "women"), n + "es")), None)
                    assert t["from"], (name, raw)
        elif name.startswith(("Ritual Site", "Spearfighter Garrison II", "Pā Bulwark III")): b["kind"] = "speed"
        buildings[name] = b
    for name, text in EXTRA.items():
        if name in troops: troops[name]["lines"].insert(0, {"text": text, "icon": troops[name]["lines"][0]["icon"]})
    grid = GRID[f]
    listed = [n for c in grid for n in c if n]
    assert sorted(listed) == sorted(buildings), (f, set(listed) ^ set(buildings))
    out[f] = {"troops": list(troops.values()), "buildings": buildings, "grid": grid}
    print(f, len(buildings), "buildings", len(troops), "troops", sum(b["cost"] for b in buildings.values()), "supplies")
(ROOT / "src/data/factions.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")

# Troops of factions nobody can join: stats from poe2db's league page, where to recruit them from PoExile
league = parse_troops(BeautifulSoup(get("https://poe2db.tw/us/Conquerors_of_Wraeclast_league"), "html.parser").select("#Troops div.col"))
pox = BeautifulSoup(get("https://poexile.com/factions/army/"), "html.parser")
text = re.sub(r"\s+", " ", (pox.find("main") or pox).get_text(" ", strip=True))
own = {t["name"] for f in out.values() for t in f["troops"]}
others = [t for n, t in league.items() if n not in own]
start = text.index("Troops of no faction 18")
section = text[start:text.index("Your stronghold Buildings cost")]
# each card starts "<name> [tags ·] <n> Power"
heads = {}
for t in others:
    m = re.search(re.escape(t["name"]) + r" (?:(?:Human|Beast|Undead|Lightweight|Gargantuan|Melee|Ranged) · )+\d+ Power", section)
    if m: heads[t["name"]] = m.start()
order = sorted(heads, key=heads.get)
for t in others:
    n = t["name"]
    portrait = t["portrait"]
    t["group"] = "twilight" if t["outpost"] is None else "sanguar" if n not in heads or heads[n] > section.index("Sanguar troops 12") else "neutral"
    t["campaign"] = []; t["ranks"] = None
    if n not in heads: continue
    later = [heads[o] for o in order if heads[o] > heads[n]]
    card = section[heads[n]:min(later, default=len(section))]
    t["campaign"] = [{"mission": a, "count": int(b), "where": c.strip()} for a, b, c in
                     re.findall(r"Campaign: (.+?), (\d+) troops(?:, ((?:in|after the mission) .+?))?(?= Campaign:| Veterancy)", card)]
    ranks = re.search(r"Veterancy (Regular(?:, Veteran and Elite)?)", card)
    t["ranks"] = ranks.group(1) if ranks else None
assert len(order) == 30, len(order)
# Hotfix 1.0.1 #9 (31 Dec 2026): the league page still shows the old line
for t in others:
    if t["name"] == "Execratus Poleaxe":
        for line in t["lines"]:
            if line["text"] == "Not removed from army on death": line["text"] = "80% chance to revive if slain in a battle"
(ROOT / "src/data/other-troops.json").write_text(json.dumps(others, ensure_ascii=False, indent=1) + "\n")
print({g: sum(t["group"] == g for t in others) for g in ("neutral", "sanguar", "twilight")})
