// Records the Warg landing page the same way the Cursor reference was recorded:
// 1600x1000, 60fps video, scrolling in pushes of about 1.3s with ease-in-out and 2 to 3s rests.
//
// Usage: node tools/record-landing.mjs http://localhost:3000 landing-qa/recording
// Needs: npm i -D playwright (use the preinstalled Chromium if your environment has one:
//        set CHROMIUM_PATH=/path/to/chrome). Video capture also needs: npx playwright install ffmpeg

import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

const url = process.argv[2] ?? "http://localhost:3000";
const outDir = process.argv[3] ?? "landing-qa/recording";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const context = await browser.newContext({
  viewport: { width: 1600, height: 1000 },
  deviceScaleFactor: 1,
  recordVideo: { dir: outDir, size: { width: 1600, height: 1000 } },
});
const page = await context.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(2000); // hero plays

// Smooth scroll by `distance` px over `ms` with ease-in-out, driven by rAF in the page.
async function push(distance, ms = 1300) {
  await page.evaluate(
    ([d, t]) =>
      new Promise((resolve) => {
        const start = window.scrollY;
        const t0 = performance.now();
        const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
        const step = (now) => {
          const p = Math.min(1, (now - t0) / t);
          window.scrollTo(0, start + d * ease(p));
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      }),
    [distance, ms],
  );
}

const total = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
let y = 0;
while (y < total) {
  const d = Math.min(760, total - y);
  await push(d);
  y += d;
  await page.waitForTimeout(2500); // rest so mockups can play, like the reference
}
await page.waitForTimeout(1500);
await context.close();
await browser.close();

const video = readdirSync(outDir).find((f) => f.endsWith(".webm"));
if (video) {
  renameSync(join(outDir, video), join(outDir, "warg-scroll.webm"));
  console.log(`Saved ${join(outDir, "warg-scroll.webm")}`);
} else {
  console.error("No video was written. If Playwright asked for ffmpeg, run: npx playwright install ffmpeg");
  process.exitCode = 1;
}
