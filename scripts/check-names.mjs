// Fails on a near-miss spelling of an item name typed by hand in a guide (titles, summaries, step titles, text).
// Names shown with an icon come from src/data/currency-names.json; this holds hand-typed ones to the same list.
import { readFileSync, readdirSync } from "node:fs";

const names = Object.values(JSON.parse(readFileSync("src/data/currency-names.json", "utf8")));
const flat = (s) => s.toLowerCase().replace(/[^a-z]/g, "");
const real = new Set(names.map(flat));

function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
// Plurals ("Omens of Whittling", "Exalted Orbs") are not mistakes.
const singular = (w) => w.replace(/(Orb|Omen|Essence|Bone|Rune)s\b/g, "$1");

let bad = 0;
for (const dir of ["farming", "crafting"]) {
  for (const f of readdirSync(`src/content/${dir}`)) {
    readFileSync(`src/content/${dir}/${f}`, "utf8").split("\n").forEach((line, n) => {
      const words = singular(line.replace(/https?:\/\/\S+/g, "")).match(/[A-Za-z][A-Za-z']*|[^A-Za-z\s]+/g) ?? [];
      const seen = new Set();
      for (let i = 0; i < words.length; i++) {
        for (let len = 2; len <= 5 && i + len <= words.length; len++) {
          const part = words.slice(i, i + len);
          if (!/^[A-Z]/.test(part[0]) || !/^[A-Z]/.test(part.at(-1)) || part.some((w) => !/^[A-Za-z]/.test(w))) continue;
          const key = flat(part.join(""));
          if (/^(A|An|The)$/.test(part[0]) || key.length < 12 || real.has(key) || real.has(key.replace(/s$/, ""))) continue;
          // "the Audience with the King": the real name is "An Audience with the King"
          if (real.has("an" + key)) continue;
          const hit = names.find((x) => x.includes(" ") && Math.abs(flat(x).length - key.length) <= 2 && distance(flat(x), key) <= (key.length >= 16 ? 2 : 1));
          if (hit && !seen.has(hit)) { seen.add(hit); console.error(`${dir}/${f}:${n + 1}: "${part.join(" ")}" should be "${hit}"`); bad++; }
        }
      }
    });
  }
}
if (bad) process.exit(1);
console.log("item names in guides are spelled as in the game");
