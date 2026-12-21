// Fetches icons for named currency-type items (Forgemarks, Crimson Iron...) from the trade site's public static
// metadata, the same file the trade site loads. Names are listed in src/data/static-icons.json. Saves to
// public/img/currency/<slug>.png and records the display name in src/data/currency-names.json.
// Missing names are reported, not fatal. Run by the "Fetch base icons" workflow.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const UA = "exile-survival-kit icon fetch (+https://github.com/sin2akshay/exile-survival-kit)";
const slugify = (n) => n.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const wanted = JSON.parse(readFileSync("src/data/static-icons.json", "utf8"));
const res = await fetch("https://www.pathofexile.com/api/trade2/data/static", { headers: { "User-Agent": UA, Accept: "application/json" } });
if (!res.ok) { console.log("static data", res.status); process.exit(0); }
const groups = (await res.json()).result ?? [];
const all = new Map();
for (const g of groups) for (const e of g.entries ?? []) if (e.text && e.image) all.set(e.text.toLowerCase(), e);
console.log(`static entries: ${all.size}`);
const namesPath = "src/data/currency-names.json";
const names = JSON.parse(readFileSync(namesPath, "utf8"));
const missing = [];
for (const name of wanted) {
  const e = all.get(name.toLowerCase());
  const slug = slugify(name);
  if (!e) { missing.push(name); continue; }
  const out = `public/img/currency/${slug}.png`;
  if (!existsSync(out)) {
    const img = await fetch(`https://web.poecdn.com${e.image}`, { headers: { "User-Agent": UA } });
    if (!img.ok) { missing.push(`${name} (image ${img.status})`); continue; }
    writeFileSync(out, Buffer.from(await img.arrayBuffer()));
    console.log("saved", name);
  }
  names[slug] = name;
}
writeFileSync(namesPath, JSON.stringify(names, null, 1));
console.log(missing.length ? `not in static data: ${missing.join(", ")}` : "all found");
