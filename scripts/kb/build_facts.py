"""Builds the game-data snapshot the guides are checked against (scripts/check-guides.mjs).

Usage: curl -o /tmp/mods.json https://repoe-fork.github.io/poe2/mods.min.json
       python3 -I scripts/kb/build_facts.py /tmp/mods.json

Writes src/data/essences.json (from poe2db.tw/us/Essence, also used to draw the essence table)
and src/data/mod-facts.json (every item, desecrated, alloy and essence mod line with its ranges).
"""
import html, json, re, sys, urllib.request

def fetch_essences():
    req = urllib.request.Request("https://poe2db.tw/us/Essence", headers={"User-Agent": "guide-check"})
    t = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "replace")
    t = re.sub(r"<(script|style)[\s\S]*?</\1>", "", t)
    t = re.sub(r"<br\s*/?>|</(div|p|tr|li|h\d)>", "\n", t)
    lines = [l.strip() for l in html.unescape(re.sub(r"<[^>]+>", "", t)).split("\n") if l.strip()]
    out, name = {}, None
    for l in lines:
        head = re.match(r"^((?:(?:Lesser|Greater|Perfect) )?Essence of [A-Za-z ]+?)\s*Stack Size", l)
        if head:
            name = head.group(1)
            out.setdefault(name, {})
            continue
        if "Stack Size" in l:  # the next item on the page is not an essence
            name = None
            continue
        if name and (effect := re.match(r"^([A-Z][A-Za-z ,]+?): (.*\d.*)$", l)):
            out[name].setdefault(effect.group(1), effect.group(2).replace("—", "-"))
        elif l.startswith(("Right click", "Shift click")):
            name = None
    return {k: v for k, v in out.items() if v}

NUM = r"\((-?[\d.]+)\s*[-—]\s*(-?[\d.]+)\)|(-?\d+(?:\.\d+)?)"

def plain(text):
    """'[Fire|Fire] [Resistance]' -> 'Fire Resistance'."""
    return re.sub(r"\[(?:[^\]|]*\|)?([^\]]*)\]", r"\1", text)

def split(line):
    """A mod line -> (template with # for numbers, [[low, high], ...])."""
    ranges = []
    def take(m):
        lo, hi = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(3))
        ranges.append([float(lo), float(hi)])
        return "#"
    return re.sub(NUM, take, line).strip().lower(), ranges

def main():
    mods = json.load(open(sys.argv[1]))
    facts = {}
    def add(line, side, source):
        template, ranges = split(line)
        if ranges:
            row = [ranges, side, source]
            rows = facts.setdefault(template, [])
            if row not in rows:
                rows.append(row)
    for key, m in mods.items():
        side, domain = m.get("generation_type"), m.get("domain")
        essence = key.startswith("Essence") and domain == "item"
        if not (essence or (domain in ("item", "desecrated") and side in ("prefix", "suffix"))):
            continue
        lines = [l for l in plain(m.get("text") or "").split("\n") if l]
        side = side if side in ("prefix", "suffix") else None
        for l in lines:
            add(l, side, "mod")
        if len(lines) > 1:  # hybrid mods are one line on a card
            add(", ".join(lines), side, "mod")
    essences = fetch_essences()
    if len(essences) < 60:
        sys.exit(f"only {len(essences)} essences parsed; poe2db layout changed?")
    for effects in essences.values():
        for text in effects.values():
            for l in text.split(" | "):
                add(l, None, "essence")
    json.dump(essences, open("src/data/essences.json", "w"), indent=1, sort_keys=True)
    json.dump(facts, open("src/data/mod-facts.json", "w"), separators=(",", ":"), sort_keys=True)
    print(f"{len(essences)} essences, {len(facts)} mod lines")

main()
