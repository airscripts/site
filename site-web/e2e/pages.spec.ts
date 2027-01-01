import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const PAGES = ["/", "/about/", "/story/", "/terminal/", "/game/", "/not-here/"];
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

test("a page below 320 pixels scrolls and is not squeezed", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 640 });
  await page.goto("/");

  const box = await page.locator("body").boundingBox();

  expect(box?.width).toBe(320);
});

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

test("titles and texts of one row begin at the same height", async ({ page }) => {
  await page.goto("/");

  for (const width of [660, 768, 900, 1024, 1200, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });

    for (const group of ["#about", "#services"]) {
      const crooked = await page.locator(`${group} li`).evaluateAll((boxes) => {
        const rows = new Map<number, Set<string>>();

        for (const box of boxes) {
          const top = Math.round(box.getBoundingClientRect().top);

          const starts = ["h3", "p"].map((part) =>
            Math.round(box.querySelector(part)!.getBoundingClientRect().top - top),
          );

          // Only the titles count where a text has no box and follows its title.
          const seen = box.closest("#services") ? starts.slice(0, 1) : starts;

          rows.set(top, (rows.get(top) ?? new Set()).add(seen.join(" ")));
        }

        return [...rows.values()].filter((starts) => starts.size > 1).map((starts) => [...starts]);
      });

      expect(crooked, `${group} at ${width}px`).toEqual([]);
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
