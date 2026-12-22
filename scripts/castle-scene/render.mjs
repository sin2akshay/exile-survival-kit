// Renders the fixed-angle castle scene. Usage: node scripts/castle-scene/render.mjs <outdir> [width]
// Needs: `npx vite build -c scripts/castle-scene/vite.config.mjs` first (writes /tmp/render/scene.js), playwright, and python3 for a local server.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? "playwright");
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
const out = process.argv[2] ?? "public/img/castles", width = +(process.argv[3] ?? 3200), focus = process.argv[4] === undefined ? undefined : +process.argv[4], height = Math.round((width * 9) / 16);
mkdirSync("/tmp/render", { recursive: true });
copyFileSync("public/img/castles/terrain.webp", "/tmp/render/terrain.webp");
writeFileSync("/tmp/render/index.html", `<!doctype html><body style="margin:0"><script src="scene.js"></script></body>`);
const castles = JSON.parse(readFileSync("public/data/castles-sample.json", "utf8")).data;
const srv = spawn("python3", ["-m", "http.server", "4411", "-d", "/tmp/render"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width, height } }); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log("CON", m.text()));
await p.goto("http://localhost:4411/index.html");
const res = await p.evaluate((a) => window.renderScene(a), { castles, width, height, focus, known: { 18: "timber" } });
await p.locator("canvas").screenshot({ path: "/tmp/render/scene.png" });
writeFileSync(`${out}/scene-layout.json`, JSON.stringify({ width, height, proj: res.proj, style: res.style }));
await b.close(); srv.kill(); console.log("rendered", width, height);
