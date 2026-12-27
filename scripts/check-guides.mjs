// Compares the numbers on guide item cards with game data. Fails the build when they disagree.
// Run: npm run check:guides. Refresh the data with scripts/kb/build_facts.py after a game patch.
//
// For every ItemCard mod line it checks:
//  1. the rolled value sits inside the range printed next to it;
//  2. that range is a real one for that line (a mod tier, essence or desecrated mod);
//  3. a line with no range is not outside everything the game can roll;
//  4. "prefix" / "suffix" matches the side the line can actually be on.
// It also checks "Greater Essence of X" steps: the line that step adds must use that essence's range.
// A line the data cannot judge goes in scripts/check-guides.ignore.json with the reason.
import { readFileSync, readdirSync, existsSync } from "node:fs";

const facts = JSON.parse(readFileSync("src/data/mod-facts.json", "utf8"));
const essences = JSON.parse(readFileSync("src/data/essences.json", "utf8"));
const ignorePath = "scripts/check-guides.ignore.json";
const ignore = existsSync(ignorePath) ? JSON.parse(readFileSync(ignorePath, "utf8")) : [];

const NUM = /\((-?[\d.]+)\s*[-–—]\s*(-?[\d.]+)\)|(-?\d+(?:\.\d+)?)/g;
function split(line) {
  const ranges = [];
  const template = line.replace(NUM, (_, lo, hi, one) => {
    ranges.push([Number(lo ?? one), Number(hi ?? one)]);
    return "#";
  });
  return { template: template.trim().toLowerCase(), ranges };
}
// "(34–51) / (58–86)", "(13–20) to (23–34)", "(47–50)", "(3)" -> [[34,51],[58,86]]; prose such as "(top tier)" -> []
const parseRange = (text) => [...text.matchAll(/\(\s*(-?[\d.]+)(?:\s*(?:[-–—]|to)\s*(-?[\d.]+))?\s*\)/g)].map((m) => [Number(m[1]), Number(m[2] ?? m[1])]);
const same = (a, b) => a.length === b.length && a.every((r, i) => r[0] === b[i][0] && r[1] === b[i][1]);
const show = (ranges) => ranges.map(([lo, hi]) => (lo === hi ? `${lo}` : `${lo}-${hi}`)).join(" / ");

function checkMod(text, side, range) {
  const { template, ranges } = split(text);
  const rows = facts[template];
  const values = ranges.map((r) => r[0]);
  const stated = range ? parseRange(range) : [];
  const problems = [];
  if (stated.length && stated.length === values.length) {
    values.forEach((v, i) => {
      if (v < stated[i][0] || v > stated[i][1]) problems.push(`value ${v} is outside its own range ${show([stated[i]])}`);
    });
  }
  if (!rows) return problems; // wording the game data does not have (summaries, custom lines)
  if (stated.length && stated.length === values.length) {
    if (!rows.some(([r]) => same(r, stated))) problems.push(`no mod rolls ${show(stated)} for this line`);
  } else if (values.length) {
    values.forEach((v, i) => {
      const lows = rows.map(([r]) => r[i]?.[0]).filter((n) => n !== undefined);
      const highs = rows.map(([r]) => r[i]?.[1]).filter((n) => n !== undefined);
      if (lows.length && (v < Math.min(...lows) || v > Math.max(...highs))) problems.push(`value ${v} is outside every range (${Math.min(...lows)} to ${Math.max(...highs)})`);
    });
  }
  if (side === "prefix" || side === "suffix") {
    const sides = new Set(rows.map((r) => r[1]).filter(Boolean));
    if (sides.size === 1 && !sides.has(side)) problems.push(`is a ${[...sides][0]} in game, card says ${side}`);
  }
  return problems;
}

/** The essence line a step promises must carry that essence's range. */
function checkEssenceStep(step) {
  const names = [...step.matchAll(/<Currency slug="((?:greater-|lesser-|perfect-)?essence-of-[a-z-]+)"/g)].map((m) => m[1]);
  if (names.length !== 1) return [];
  const name = names[0].split("-").map((w) => (w === "of" || w === "the" ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
  const effects = essences[name];
  if (!effects) return [];
  const templates = Object.values(effects).map(split);
  const out = [];
  const lines = [...step.matchAll(/\{ t: "([^"]*)"/g)].map((m) => split(m[1]).template);
  if (lines.length && !lines.some((l) => templates.some((t) => t.template === l)))
    out.push({ text: name, problem: `card after this step shows none of the lines ${name} can add` });
  for (const m of step.matchAll(/\{ t: "([^"]*)"[^}]*?range: "([^"]*)"/g)) {
    const card = split(m[1]);
    const options = templates.filter((t) => t.template === card.template);
    const stated = parseRange(m[2]);
    if (options.length && stated.length === card.ranges.length && !options.some((o) => same(o.ranges, stated)))
      out.push({ text: m[1], problem: `${name} gives ${options.map((o) => show(o.ranges)).join(" or ")}, card says ${show(stated)}` });
  }
  return out;
}

let checked = 0;
const found = [];
for (const dir of ["crafting", "farming"]) {
  for (const file of readdirSync(`src/content/${dir}`)) {
    const source = readFileSync(`src/content/${dir}/${file}`, "utf8");
    const report = (line, text, problem) => {
      if (!ignore.some((i) => i.file === file && i.text === text)) found.push(`${dir}/${file}:${line} "${text}" ${problem}`);
    };
    source.split("\n").forEach((line, n) => {
      const video = line.match(/title: "([^"]*)", url: "https:\/\/(?:youtu\.be|www\.youtube\.com)/);
      if (video && !video[1].startsWith("Video: ")) report(n + 1, video[1], 'video sources are titled "Video: <topic>", never by creator');
      for (const m of line.matchAll(/\{ t: "([^"]*)"([^}]*)\}/g)) {
        checked++;
        const [, text, rest] = m;
        for (const p of checkMod(text, rest.match(/\bk: "([^"]*)"/)?.[1], rest.match(/\brange: "([^"]*)"/)?.[1])) report(n + 1, text, p);
      }
    });
    for (const m of source.matchAll(/<Step [\s\S]*?<\/Step>/g)) {
      const line = source.slice(0, m.index).split("\n").length;
      for (const e of checkEssenceStep(m[0])) report(line, e.text, e.problem);
    }
  }
}
if (found.length) {
  console.error(found.join("\n"));
  console.error(`\n${found.length} problem(s) in ${checked} item card lines.`);
  process.exit(1);
}
console.log(`${checked} item card lines agree with the game data`);
