import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const PAGES = ["/", "/story/", "/terminal/", "/game/", "/not-here/"];
const WIDTHS = [320, 390, 768, 1024, 1440, 2560];

for (const path of PAGES) {
  for (const theme of ["light", "dark"] as const) {
    test(`${path} has no WCAG 2.2 AA violations in ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto(path);

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();

      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual(
        [],
      );
    });
  }

  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.goto(path);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });

      expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("boxes of one group share one height, whatever their text", async ({ page }) => {
  await page.goto("/");

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });

    for (const group of ["#about", "#projects"]) {
      const heights = await page.locator(`${group} li`).evaluateAll((boxes) => {
        return [...new Set(boxes.map((box) => Math.round(box.getBoundingClientRect().height)))];
      });

      expect(heights, `${group} at ${width}px`).toHaveLength(1);
    }
  }
});

/** How many boxes of GROUP stand in each row. */
const rowsOf = (page: Page, group: string) =>
  page.locator(`${group} li`).evaluateAll((boxes) => {
    const rows = new Map<number, number>();

    for (const box of boxes) {
      const top = Math.round(box.getBoundingClientRect().top);

      rows.set(top, (rows.get(top) ?? 0) + 1);
    }

    return [...rows.values()];
  });

test("no row has a hole on one side", async ({ page }) => {
  await page.goto("/");

  for (const [width, projects, values] of [
    [390, [1, 1, 1, 1, 1], [1, 1, 1, 1]],
    [820, [2, 2, 1], [2, 2]],
    [1440, [3, 2], [4]],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    expect(await rowsOf(page, "#projects"), `${width}px`).toEqual(projects);
    expect(await rowsOf(page, "#about"), `${width}px`).toEqual(values);

    // The last row stands in the middle.
    const sides = await page.locator("#projects ul").evaluate((list) => {
      const { left, right } = list.getBoundingClientRect();
      const boxes = [...list.children].map((box) => box.getBoundingClientRect());
      const last = boxes.filter(({ top }) => Math.abs(top - boxes.at(-1)!.top) < 1);

      return [last[0]!.left - left, right - last.at(-1)!.right];
    });

    expect(sides[0], `${width}px`).toBeCloseTo(sides[1]!, 0);
  }
});

test("everything can be read without scripts", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/story/");
  await expect(page.locator(".card")).toHaveCount(11);
  await expect(page.locator(".card").last()).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();

  await context.close();
});

test("the browser blocks nothing that the site needs", async ({ page }) => {
  const problems: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  await page.goto("/");
  await page.goto("/story/");

  expect(problems).toEqual([]);
});
