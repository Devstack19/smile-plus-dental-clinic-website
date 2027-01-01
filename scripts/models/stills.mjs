/** Renders the still pictures shown before a 3D scene loads, and on devices that cannot show one. Run from the repository root: node scripts/models/stills.mjs <output folder> */
import { build } from "esbuild";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright"), out = process.argv[2] ?? "public/models"; mkdirSync(out, { recursive: true });
const js = (await build({ stdin: { contents: `import {mountLab} from "./src/components/three/lab-scene"; import {mountSculpture} from "./src/components/three/sculpture-scene"; window.lab=mountLab; window.sculpture=mountSculpture;`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "iife" })).outputFiles[0].text;
const s = createServer((q, r) => { if (q.url.startsWith("/models/")) { r.end(readFileSync("public" + q.url)); } else { r.setHeader("content-type", "text/html"); r.end(readFileSync("scripts/models/preview.html")); } }).listen(4399);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const all = [["sculpture", 0, 900, 1060], ["anatomy", 0, 900, 900], ["anatomy", 1, 900, 900], ...[0, 1, 2, 3, 4].map((i) => ["canal", i, 900, 900]), ...[0, 1, 2].map((i) => ["crown", i, 900, 900]), ...[0, 1, 2, 3].map((i) => ["implant", i, 900, 900])];
await Promise.all([0, 1, 2, 3].map(async (lane) => { for (const [name, step, w, h] of all.filter((_, i) => i % 4 === lane)) {
  const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on("pageerror", (e) => console.log(name, step, e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text()));
  await p.goto("http://localhost:4399/"); await p.addStyleTag({ content: `#b{width:${w}px;height:${h}px}` }); await p.addScriptTag({ content: js });
  const url = await p.evaluate(async ([name, step]) => { const c = document.querySelector("canvas"); c.addEventListener("webglcontextlost", () => console.error("context lost", name, step)); const t0 = performance.now(); await (name === "sculpture" ? window.sculpture(c, { still: true }) : window.lab(c, name, { step, still: true, place() {} })); let u = ""; for (let i = 0; i < 60 && u.length < 60000; i++) { await new Promise((r) => setTimeout(r, 250)); u = c.toDataURL("image/png"); } if (u.length < 60000) console.error("blank", name, step, document.visibilityState, c.width, c.height, Math.round(performance.now() - t0)); return u; }, [name, step]);
  writeFileSync(`${out}/${name}-${step}.png`, Buffer.from(url.split(",")[1], "base64")); await c.close();
} })); await b.close(); s.close();
