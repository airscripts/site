/**
 * Takes the pictures that other sites show beside a link, from the real pages. Run it with
 * `pnpm share` while `pnpm preview` runs, after a change of the logo, a title, or a landscape.
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const SIZE = { width: 1200, height: 630 };

const PICTURES = [
  { name: "home", path: "/", title: "Hey there!", text: "I'm Francesco known as Airscript." },
  { name: "story", path: "/story/#chapter-11", title: "My Story", text: "From an egg to today." },
  { name: "game", path: "/game/", title: "Pyro Run", text: "The volcano woke up. Run!" },
  { name: "terminal", path: "/terminal/", title: "Terminal", text: "Ask me anything." },
];

/** Everything but the picture of a page goes, and what is left fills the frame. */
const STYLE = `
  :root { --bar: 0px !important; }

  .bar, .hello, .bubble, .cards, .steps, .screen, .skip, .hero > button, .terminal .log,
  .edge { display: none !important; }

  .hero, .landscape, .story { height: 630px !important; min-height: 0 !important; }
  .hero { z-index: 9; }
  .terminal { justify-content: end; height: 315px !important; margin-top: 315px; }

  .shared { position: fixed; z-index: 99; inset: 56px auto auto 64px; }
  .shared b, .shared span { display: block; font-family: var(--font-pixel); font-weight: 400; }
  .shared b { font-size: 168px; line-height: 0.8; }
  .shared span { margin-top: 28px; font-size: 48px; line-height: 1; }
  .shared.light { color: #ffffff; }
  .shared-logo { position: fixed; z-index: 99; right: 0; bottom: 0; width: 132px; }
  .light + .shared-logo { inset: 40px 40px auto auto; }
`;

const base = process.argv[2] ?? "http://127.0.0.1:4321";
const drawing = await readFile(
  new URL("../../site-assets/brand/svg/airscript-app-icon.svg", import.meta.url),
  "base64",
);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

for (const { name, path, title, text } of PICTURES) {
  const page = await browser.newPage({
    // The page refuses styles that are not its own.
    bypassCSP: true,
    viewport: SIZE,
    colorScheme: name === "terminal" ? "dark" : "light",
    reducedMotion: "reduce",
  });

  await page.goto(new URL(path, base).href);
  await page.addStyleTag({ content: STYLE });

  await page.evaluate(
    ({ title, text, drawing, isLight }) => {
      const words = document.createElement("div");
      const logo = new Image();

      words.className = isLight ? "shared light" : "shared";
      words.innerHTML = "<b></b><span></span>";
      words.querySelector("b")!.textContent = title;
      words.querySelector("span")!.textContent = text;
      logo.className = "shared-logo";
      logo.src = `data:image/svg+xml;base64,${drawing}`;
      document.body.append(words, logo);
      dispatchEvent(new Event("resize"));

      return logo.decode();
    },
    { title, text, drawing, isLight: name === "terminal" },
  );

  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);

  await page.screenshot({
    path: fileURLToPath(new URL(`../public/images/share/${name}.png`, import.meta.url)),
  });

  await page.close();
}

await browser.close();
