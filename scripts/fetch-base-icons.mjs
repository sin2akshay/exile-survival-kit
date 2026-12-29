// Looks up one normal-rarity example of each base named in src/data/bases.json and src/data/tile-bases.json through the public trade2 API,
// then downloads its icon from GGG's CDN into public/img/bases/<slug>.png (optimize-icons.py turns it into .webp). Run by the "Fetch base icons"
// GitHub Action (the trade site is not reachable from the build sandbox). One request every few seconds,
// honouring Retry-After, with a descriptive User-Agent.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

const UA = "exile-survival-kit icon fetch (+https://github.com/sin2akshay/exile-survival-kit)";
const LEAGUE = process.env.LEAGUE || "Standard";
const GAP = 7000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slugify = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const names = [...new Set([...Object.values(JSON.parse(readFileSync("src/data/bases.json", "utf8"))), ...JSON.parse(readFileSync("src/data/tile-bases.json", "utf8"))])];
mkdirSync("public/img/bases", { recursive: true });

async function call(url, init = {}, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers ?? {}) } });
    if (res.status === 429) { const w = Number(res.headers.get("retry-after") ?? 30); console.log(`rate limited, waiting ${w}s`); await sleep((w + 2) * 1000); continue; }
    return res;
  }
  throw new Error("rate limited too many times");
}

const failed = [];
for (const name of names) {
  const out = `public/img/bases/${slugify(name)}.png`;
  if ((existsSync(out) || existsSync(out.replace(/png$/, "webp"))) && !process.env.FORCE) { console.log("have", name); continue; }
  try {
    let sj;
    for (const rarity of ["normal", "nonunique"]) {
      const q = { query: { status: { option: "any" }, type: name, filters: { type_filters: { filters: { rarity: { option: rarity } } } } }, sort: { price: "asc" } };
      const s = await call(`https://www.pathofexile.com/api/trade2/search/poe2/${encodeURIComponent(LEAGUE)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(q) });
      if (!s.ok) throw new Error(`search ${s.status}: ${(await s.text()).slice(0, 120)}`);
      sj = await s.json();
      if (sj.result?.length) break;
      console.log(`no ${rarity} results for ${name}`);
      await sleep(GAP);
    }
    if (!sj?.result?.length) throw new Error("no results");
    await sleep(GAP);
    const f = await call(`https://www.pathofexile.com/api/trade2/fetch/${sj.result[0]}?query=${sj.id}`);
    if (!f.ok) throw new Error(`fetch ${f.status}`);
    const item = (await f.json()).result?.[0]?.item;
    if (!item?.icon) throw new Error("no icon in result");
    const img = await call(item.icon, { headers: { Accept: "image/*" } });
    if (!img.ok) throw new Error(`image ${img.status}`);
    writeFileSync(out, Buffer.from(await img.arrayBuffer()));
    console.log("saved", name, "->", out);
  } catch (e) { console.log("FAILED", name, String(e.message ?? e)); failed.push(name); }
  await sleep(GAP);
}
console.log(failed.length ? `failed: ${failed.join(", ")}` : "all done");
if (failed.length === names.length) process.exit(1);
