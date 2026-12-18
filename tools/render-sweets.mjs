// Renders the sweet-counter stills from the /studio page (run `next dev` first).
// Usage: node tools/render-sweets.mjs [baseUrl]
import { chromium } from "playwright";
import { writeFileSync, mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3200";
const ids = ["jalebi", "gulab-jamun", "laddu", "rasmalai", "mixture", "kara-boondi"];
mkdirSync("assets-src/sweets", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu"] });
const p = await b.newPage({ viewport: { width: 800, height: 800 } });
for (const id of ids) {
  await p.goto(`${base}/studio?s=${id}`);
  await p.waitForFunction(() => document.body.dataset.done === "1", null, { timeout: 120000 });
  const url = await p.evaluate(() => document.querySelector("canvas").toDataURL("image/png"));
  writeFileSync(`assets-src/sweets/${id}.png`, Buffer.from(url.split(",")[1], "base64"));
  console.log("rendered", id);
}
await b.close();
