import { expect, type Page, test } from "@playwright/test";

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

/** The words that reach over the side of the screen or of the box they are in. */
function cutOff(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const found: string[] = [];

    while (words.nextNode()) {
      const text = words.currentNode;
      const element = text.parentElement!;

      // A row of suggestions scrolls by itself, and hidden labels are not for the eye.
      if (!text.textContent?.trim() || element.closest(".hide, .suggestions, .bubble")) continue;

      range.selectNodeContents(text);

      const { left, right, width } = range.getBoundingClientRect();
      const box = element.closest(".card, .pane, .panel, li, a, main, dialog")!;
      const edge = box?.getBoundingClientRect().right ?? innerWidth;

      if (width > 0 && (left < 0 || right > Math.min(innerWidth, edge) + 1)) {
        found.push(text.textContent.trim());
      }
    }

    return found;
  });
}

for (const path of ["/", "/about/", "/story/", "/terminal/", "/game/"]) {
  test(`${path} cuts no word off with text at 200 percent`, async ({ page }) => {
    await page.goto(path);

    for (const size of SIZES) {
      await page.setViewportSize(size);
      expect(await cutOff(page), `${size.width}px`).toEqual([]);
    }
  });
}

test("the first screen and the bar hold their buttons with text at 200 percent", async ({
  page,
}) => {
  await page.goto("/");

  for (const size of SIZES) {
    await page.setViewportSize(size);

    const outside = await page.evaluate(() => {
      const hero = document.querySelector(".hero")!.getBoundingClientRect();
      const buttons = [...document.querySelectorAll(".bar a, .bar button, .hello a")];

      return buttons
        .filter((button) => {
          const { width, left, right, bottom } = button.getBoundingClientRect();
          const isLow = button.closest(".hello") !== null && bottom > hero.bottom;

          return width > 0 && (left < 0 || right > innerWidth + 1 || isLow);
        })
        .map((button) => button.className || button.textContent?.trim());
    });

    expect(outside, `${size.width}px`).toEqual([]);
  }
});

test("the menu does not scroll sideways with text at 200 percent", async ({ page }) => {
  await page.setViewportSize(SIZES[0]!);
  await page.goto("/");
  await page.getByRole("button", { name: "Menu", exact: true }).click();

  const over = await page.locator("dialog").evaluate((menu) => menu.scrollWidth - menu.clientWidth);

  expect(over).toBeLessThanOrEqual(0);
});
