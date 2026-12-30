import { expect, test } from "@playwright/test";

const SIZES = [
  { width: 320, height: 780 },
  { width: 390, height: 780 },
  { width: 1280, height: 720 },
];

// Twice the usual size of 16 pixels, as somebody sets it in the browser.
test.use({
  launchOptions: {
    args: ["--blink-settings=defaultFontSize=32,defaultFixedFontSize=32"],
    executablePath: process.env.CHROME_PATH,
  },
});

test("nothing is cut off with text at 200 percent", async ({ page }) => {
  await page.goto("/");

  for (const size of SIZES) {
    await page.setViewportSize(size);

    const outside = await page.evaluate(() => {
      const hero = document.querySelector(".hero")!.getBoundingClientRect();
      const inBar = [...document.querySelectorAll(".bar a, .bar button")];
      const inHero = [...document.querySelectorAll(".hello h1 span, .hello a")];

      const isOut = (element: Element) => {
        const { width, left, right, bottom } = element.getBoundingClientRect();
        const isLow = inHero.includes(element) && bottom > hero.bottom;

        return width > 0 && (left < 0 || right > innerWidth + 1 || isLow);
      };

      return [...inBar, ...inHero]
        .filter((element) => isOut(element) || element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.className || element.textContent?.trim());
    });

    expect(outside, `${size.width}px`).toEqual([]);
  }
});
