/**
 * Takes the pictures that a phone or a computer shows before it installs the site. Run it with
 * `pnpm screens` while `pnpm preview` runs, after a change of how the pages look.
 */
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const PHONE = { width: 412, height: 892 };
const COMPUTER = { width: 1280, height: 800 };

const SCREENS = [
  { name: "phone-home", path: "/", viewport: PHONE },
  { name: "phone-game", path: "/game/", viewport: PHONE, isRunning: true },
  { name: "phone-story", path: "/story/#chapter-10", viewport: PHONE },
  { name: "computer-home", path: "/", viewport: COMPUTER },
  { name: "computer-game", path: "/game/", viewport: COMPUTER, isRunning: true },
];

/** Long enough that the land has something to show, and shorter than a run without a jump. */
const RUN = 1700;

const base = process.argv[2] ?? "http://127.0.0.1:4321";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

for (const { name, path, viewport, isRunning = false } of SCREENS) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: viewport === PHONE ? 2 : 1,
    hasTouch: viewport === PHONE,
    colorScheme: "light",
  });

  await page.goto(new URL(path, base).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);

  if (isRunning) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(RUN);
  }

  await page.screenshot({
    path: fileURLToPath(new URL(`../public/images/screens/${name}.png`, import.meta.url)),
  });

  await page.close();
}

await browser.close();
