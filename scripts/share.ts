/**
 * Takes the picture that other sites show beside a link, from the real first screen. Run it with
 * `pnpm share` while `pnpm preview` runs, after a change of the greeting or the landscape.
 */
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

const page = await browser.newPage({
  // The page refuses styles that are not its own, and this picture hides a few things.
  bypassCSP: true,
  viewport: { width: 1200, height: 720 },
  colorScheme: "light",
  reducedMotion: "reduce",
});

await page.goto(process.argv[2] ?? "http://127.0.0.1:4321/");

await page.addStyleTag({
  content: ".bar, .hello a, .bubble { display: none !important; } :root { --bar: 0px !important; }",
});

await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);

// Down to the ground, without the edge of the next section.
const ground = await page.locator(".landscape").evaluate((canvas) => {
  return Math.floor(canvas.getBoundingClientRect().bottom);
});

await page.screenshot({
  path: fileURLToPath(new URL("../public/images/share.png", import.meta.url)),
  clip: { x: 0, y: ground - 630, width: 1200, height: 630 },
});

await browser.close();
