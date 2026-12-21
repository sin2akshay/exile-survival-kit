// Copies currency icons from a local checkout of poe-market-helper (which keeps
// GGG's art, fetched from the trade site's static metadata) into public/img/currency.
// Usage: node scripts/sync-icons.mjs [path-to-poe-market-helper/data/assets]
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const src = resolve(process.argv[2] ?? "../poe-market-helper/data/assets");
const manifest = JSON.parse(readFileSync(join(src, "manifest.json"), "utf8"));
const slugs = JSON.parse(readFileSync("src/data/currency-slugs.json", "utf8"));
const names = {};
let missing = [];
for (const slug of slugs) {
  const file = manifest.currency[slug];
  if (!file || !existsSync(join(src, file))) { missing.push(slug); continue; }
  copyFileSync(join(src, file), join("public/img/currency", `${slug}.png`));
  names[slug] = manifest.names[slug] ?? slug;
}
writeFileSync("src/data/currency-names.json", JSON.stringify(names, null, 1));
console.log(`copied ${Object.keys(names).length}, missing: ${missing.join(", ") || "none"}`);
