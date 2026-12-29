"""Writes src/data/item-tips.json: the in-game tooltip of every item we have an icon for.

Usage: python3 -I scripts/kb/build_tips.py            (all icons)
       python3 -I scripts/kb/build_tips.py --missing  (only icons without a tooltip yet)

Text comes from the item popup on poe2db.tw; the "Right click ..." line from the RePoE fork's base_items.json. Run after a patch, or after adding icons.
Shape: {slug: {"n": name, "b": base type, "r": rarity, "g": [[[kind, text], ...], ...]}}; each inner list is
one block of the tooltip (the game draws a divider between blocks). In text, [word] marks a game keyword.
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from html.parser import HTMLParser

OUT = "src/data/item-tips.json"
# icons whose name is not the poe2db page name; None = not one item, so no tooltip
PAGES = {"waystone-tier-15": None, "precursor-tablet": None, "zarokh-lineage": None,
         **{f"uncut-skill-gem-{n}": "Uncut_Skill_Gem" for n in (17, 20)},
         **{f"uncut-spirit-gem-{n}": "Uncut_Spirit_Gem" for n in (4, 18, 20)}}
KINDS = {"property": "p", "requirements": "p", "implicitMod": "m", "explicitMod": "m", "secDescrText": "d",
         "descrText": "u", "enchantMod": "m",
         "FlavourText": "f"}
# internal stat ids poe2db prints on some gems, e.g. "is area damage [1]"
JUNK = re.compile(r"^[a-z0-9 ]+ \[\[?-?\d+\]?\]$")
BASES = "https://repoe-fork.github.io/poe2/base_items.min.json"

class Popup(HTMLParser):
    """Reads the first item popup on the page."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.done = [], False
        self.names, self.groups, self.line, self.rarity = [], [[]], None, ""
    def handle_starttag(self, tag, attrs):
        if self.done or tag in ("img", "input", "meta", "link", "hr"):
            return
        if tag == "br":
            if self.line: self.line[1] += "\n"
            return
        cls = (dict(attrs).get("class") or "").split()
        if not self.stack:
            if "newItemPopup" in cls:
                self.stack = [("popup", tag)]
                self.rarity = next((c[:-5].lower() for c in cls if c.endswith("Popup") and c != "newItemPopup"), "")
            return
        mark = None
        if "itemName" in cls:
            mark = "name"; self.names.append("")
        elif "separator" in cls:
            if self.groups[-1]: self.groups.append([])
        elif self.line is None and tag == "div":
            kind = next((KINDS[c] for c in cls if c in KINDS), None)
            if kind:
                mark = "line"; self.line = [kind, ""]
        if "KeywordPopups" in cls and self.line is not None:
            mark = "key"; self.line[1] += "["
        self.stack.append((mark, tag))
    def handle_endtag(self, tag):
        if self.done or not any(t == tag for _, t in self.stack):
            return
        while self.stack:
            mark, t = self.stack.pop()
            if mark == "key" and self.line is not None:
                self.line[1] += "]"
            if mark == "line" and self.line is not None:
                text = re.sub(r"[ \t\r]+", " ", self.line[1].replace("\u2014", "-"))
                text = "\n".join(l.strip() for l in text.split("\n") if l.strip())
                if text and not JUNK.match(text): self.groups[-1].append([self.line[0], text])
                self.line = None
            if t == tag:
                break
        if not self.stack:
            self.done = True
    def handle_data(self, data):
        if self.done or not self.stack:
            return
        if any(m == "name" for m, _ in self.stack):
            self.names[-1] += data
        elif self.line is not None:
            self.line[1] += data.replace("\n", " ")

def fetch(page):
    url = "https://poe2db.tw/us/" + urllib.parse.quote(page, safe="_()-,")
    req = urllib.request.Request(url, headers={"User-Agent": "guide-check"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8", "replace")

def main():
    names = json.load(open("src/data/currency-names.json"))
    slugs = sorted(f[:-4] for f in os.listdir("public/img/currency") if f.endswith(".png"))
    tips = json.load(open(OUT)) if os.path.exists(OUT) else {}
    failed = []
    with urllib.request.urlopen(urllib.request.Request(BASES, headers={"User-Agent": "guide-check"}), timeout=120) as r:
        bases = json.load(r).values()
    use = {}
    for item in bases:
        text = (item.get("properties") or {}).get("directions")
        if text: use.setdefault(item.get("name"), re.sub(r"\[(?:[^\]|]*\|)?([^\]]*)\]", r"\1", text).replace("\r", ""))
    for slug in slugs:
        if "--missing" in sys.argv and slug in tips:
            continue
        name = names.get(slug) or slug.replace("-", " ").title()
        page = PAGES.get(slug, name.replace("'", "").replace(" ", "_"))
        if page is None:
            continue
        try:
            p = Popup(); p.feed(fetch(page))
        except Exception as e:
            failed.append(f"{slug}: {e}")
            continue
        groups = [g for g in p.groups if g]
        # flavour text only when the item says nothing else
        if any(kind in "mdu" for g in groups for kind, _ in g):
            groups = [h for h in ([line for line in g if line[0] != "f"] for g in groups) if h]
        found = [n.strip() for n in p.names if n.strip()]
        if not found:
            failed.append(f"{slug}: no popup on {page}")
            continue
        if name in use and not any(kind == "u" for g in groups for kind, _ in g):
            groups.append([["u", use[name]]])
        if not groups:
            tips.pop(slug, None)
            continue
        tips[slug] = {"n": name if slug.startswith("uncut-") else found[0], **({"b": found[1]} if len(found) > 1 else {}), "r": p.rarity, "g": groups}
        time.sleep(0.2)
    json.dump(tips, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    print(f"{len(tips)} tooltips")
    print("\n".join(failed))

main()
