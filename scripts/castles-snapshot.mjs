// Copies the live castle state from GGG's public endpoint and keeps a small history next to it.
// Usage: node scripts/castles-snapshot.mjs <dir> [league]  (dir holds now.json and history.json from the last run, and gets the new ones)
// The endpoint has no CORS header, so a browser can't read it; the Castles workflow runs this and publishes the result
// on the `castle-data` branch, which the site reads from raw.githubusercontent.com.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";

// SSF is a separate war; the workflow runs this again with its league name and its own folder.
const LEAGUE = process.argv[3] ?? "Conquerors of Wraeclast";
const API = `https://web.poecdn.com/api/endgame-castles/${encodeURIComponent(LEAGUE)}`;
const dir = process.argv[2] ?? "castle-data";
mkdirSync(dir, { recursive: true });

const read = (f, fallback) => (existsSync(`${dir}/${f}`) ? JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) : fallback);
const res = await fetch(API, { headers: { "User-Agent": "exile-survival-kit castle snapshot (fan site)" } });
if (!res.ok) throw new Error(`castle API answered ${res.status}`);
const body = await res.json();
const castles = body.data;
if (!Array.isArray(castles) || castles.length < 50) throw new Error("castle API returned an unexpected shape");
// A castle with no owner comes with a null account.
for (const c of castles) c.account ??= "";
const updated = body.meta?.last_update ?? new Date().toISOString();

const prev = read("now.json", null);
const hist = read("history.json", { castles: {}, events: [], series: [], since: updated });
const before = new Map((prev?.data ?? []).map((c) => [c.index, c]));
const T = new Date().toISOString();
const evs = [];
for (const c of castles) {
  const o = before.get(c.index);
  const h = (hist.castles[c.index] ??= { flips: 0, last: null });
  if (!o) continue;
  if (o.captured !== c.captured || o.faction !== c.faction) {
    h.flips++; h.last = c.captured;
    evs.push({ t: c.captured, i: c.index, k: "capture", from: o.faction, to: c.faction, by: c.account.split("#")[0], prev: o.account.split("#")[0] });
  }
  if (c.flags?.UnderAttack && !o.flags?.UnderAttack) evs.push({ t: T, i: c.index, k: "attack", to: c.faction });
  if (c.flags?.BloodMoon && !o.flags?.BloodMoon) evs.push({ t: T, i: c.index, k: "bloodmoon", to: c.faction });
}
hist.events = [...evs.sort((a, b) => b.t.localeCompare(a.t)), ...hist.events].slice(0, 400);

// One point per hour: castle count per faction, for the trend lines.
const counts = {};
for (const c of castles) if (c.account) counts[c.faction] = (counts[c.faction] ?? 0) + 1;
const last = hist.series.at(-1);
if (!last || Date.parse(T) - Date.parse(last.t) >= 55 * 60 * 1000) hist.series.push({ t: T, ...counts });
hist.series = hist.series.slice(-24 * 14);
hist.updated = T;

writeFileSync(`${dir}/now.json`, JSON.stringify({ data: castles, meta: { last_update: updated, fetched: T, league: LEAGUE } }));
writeFileSync(`${dir}/history.json`, JSON.stringify(hist));
console.log(`${castles.length} castles, ${evs.length} new events, ${hist.events.length} stored`);
