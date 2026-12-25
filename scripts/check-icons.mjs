// Fails if a slug used anywhere in a guide (frontmatter, <Step icon>, <Currency slug>) has no icon file. Run in CI (npm run check:icons).
import { readFileSync, readdirSync, existsSync } from "node:fs";
let bad = 0;
for (const dir of ["farming", "crafting"]) {
  for (const f of readdirSync(`src/content/${dir}`)) {
    const t = readFileSync(`src/content/${dir}/${f}`, "utf8");
    for (const m of t.matchAll(/(?:slug|icon)\s*[:=]\s*"?([a-z0-9-]+)"?/g)) {
      if (!existsSync(`public/img/currency/${m[1]}.png`)) { console.error(`${dir}/${f}: no icon for "${m[1]}"`); bad++; }
    }
  }
}
if (bad) process.exit(1);
console.log("all guide icons present");
