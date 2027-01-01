import { expect, type Page, test } from "@playwright/test";

const LAST = 11;

const chapter = (page: Page) => page.locator(".card.shown h2");

/** Longer than a step takes, during which further gestures have no effect. */
const settle = (page: Page) => page.waitForTimeout(1000);

test("each button leads one chapter on, and back again", async ({ page }) => {
  await page.goto("/story/");
  await expect(chapter(page)).toHaveText("Born In Puglia");
  await expect(page.getByRole("button", { name: "Back" })).toBeHidden();

  await page.getByRole("button", { name: "Hatch" }).click();
  await expect(chapter(page)).toHaveText("The First Screen");
  await expect(page.getByRole("status")).toContainText("The First Screen");

  await page.getByRole("button", { name: "Back" }).click();
  await expect(chapter(page)).toHaveText("Born In Puglia");
});

test("one turn of the wheel is one step, however far it turns", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no wheel");

  await page.goto("/story/");
  await page.mouse.move(400, 400);

  for (let turn = 0; turn < 6; turn += 1) await page.mouse.wheel(0, 240);

  await settle(page);
  await expect(chapter(page)).toHaveText("The First Screen");
});

test("each swipe on a trackpad is a step, although it begins slowly", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "phones have no trackpad");

  await page.goto("/story/");
  await page.mouse.move(400, 400);

  for (const title of ["The First Screen", "A Direction At Eight"]) {
    for (const by of [1, 2, 6, 20, 40, 30, 12, 4, 1]) await page.mouse.wheel(0, by);

    await settle(page);
    await expect(chapter(page)).toHaveText(title);
  }
});

test("a swipe is one step for whoever asked for less motion, too", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no trackpad");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/story/");
  await page.mouse.move(400, 400);

  for (const by of [1, 1, 2, 5, 12, 26, 48, 70, 60, 40, 20, 8, 2]) await page.mouse.wheel(0, by);

  await settle(page);
  await expect(chapter(page)).toHaveText("The First Screen");
});

test("keys lead through the whole story to its last chapter", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto("/story/");

  for (let step = 1; step < LAST; step += 1) {
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(`#chapter-${step + 1}`)).toHaveClass(/\bshown\b/);
    await settle(page);
  }

  await expect(page.getByRole("link", { name: "Say Hello" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeHidden();
});

test("a chapter has its own address", async ({ page }) => {
  await page.goto("/story/#chapter-5");
  await expect(chapter(page)).toHaveText("Seated In The Air");

  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/#chapter-6$/);
});

test("the card and the picture never overlap, or the chapters stay a list", async ({ page }) => {
  for (const [width, height, isLocked] of [
    [360, 640, true],
    [390, 780, true],
    [768, 1024, true],
    [1280, 800, true],
    [2560, 1300, true],
    [844, 390, false],
    [320, 480, false],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/story/");

    const story = page.locator("#story");

    if (isLocked) {
      await expect(story).toHaveClass(/\blocked\b/);

      const card = (await page.locator(".card.shown").boundingBox())!;
      const steps = (await page.locator(".steps").boundingBox())!;

      expect(card.y + card.height + 100).toBeLessThan(steps.y);
      expect(Math.abs(card.x + card.width / 2 - width / 2)).toBeLessThan(1);
    } else {
      await expect(story).not.toHaveClass(/\blocked\b/);
      await expect(page.locator(`#chapter-${LAST} h2`)).toBeVisible();
    }
  }
});

test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a step changes the picture at once and then stands still", async ({ page }) => {
    await page.goto("/story/");

    const picture = () =>
      page.locator("#story canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

    const before = await picture();

    await page.getByRole("button", { name: "Hatch" }).click();
    await expect(chapter(page)).toHaveText("The First Screen");

    const after = await picture();

    expect(after).not.toBe(before);
    await page.waitForTimeout(300);
    expect(await picture()).toBe(after);
  });
});

for (const index of [2, 5, 8, 10]) {
  test(`chapter ${index + 1} stays when the screen changes`, async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/story/");

    const heading = page.getByRole("heading", { level: 2 }).nth(index);
    const name = await heading.textContent();

    await heading.evaluate((element) => {
      element.closest(".card")!.scrollIntoView({ behavior: "instant" });
    });

    await settle(page);

    // A phone in landscape hides its address bar, which makes the screen a little higher.
    await page.setViewportSize({ width: 844, height: 420 });
    await expect(heading).toBeInViewport();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(chapter(page)).toHaveText(name!);

    await page.setViewportSize({ width: 844, height: 390 });
    await expect(heading).toBeInViewport();
  });
}

for (const index of [1, 4, 6, 10]) {
  test(`a link opens chapter ${index + 1} in the list`, async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(`/story/#chapter-${index + 1}`);
    await page.evaluate(() => document.fonts.ready);
    await settle(page);

    const card = page.locator(`#chapter-${index + 1}`);
    const heading = page.getByRole("heading", { level: 2 }).nth(index);
    const name = await heading.textContent();

    // The last chapters may stand lower, because the page ends below them.
    const { top, left } = await card.evaluate((element) => ({
      top: element.getBoundingClientRect().top,
      left: document.documentElement.scrollHeight - innerHeight - scrollY,
    }));

    expect(top <= 90 || left <= 1, `${top}px, ${left}px left`).toBe(true);
    await expect(heading).toBeInViewport();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(chapter(page)).toHaveText(name!);
  });
}

test("a page loaded again in the middle of the list keeps its chapter", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/story/");
  await settle(page);

  const heading = page.getByRole("heading", { level: 2 }).nth(5);
  const name = await heading.textContent();

  await heading.evaluate((element) => {
    element.closest(".card")!.scrollIntoView({ behavior: "instant" });
  });

  await settle(page);
  await page.reload();
  await settle(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(chapter(page)).toHaveText(name!);
});

test("the last step leaves the focus on a button that works", async ({ page }) => {
  await page.goto("/story/#chapter-10");
  await settle(page);

  const next = page.getByRole("button", { name: "Next", exact: true });

  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Back", exact: true })).toBeFocused();
});

test("the last line is written letter by letter, and read out as a whole", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/story/");
  await page.getByRole("button", { name: "Hatch" }).click();

  const line = page.locator("#chapter-2 .aside");

  await expect(line.locator(".unsaid")).toHaveText(/\S/);
  await expect(line).toHaveText("Please insert disc 2.");
  await expect(page.locator("#story > [role=status]")).toContainText("Please insert disc 2.");

  await expect(line.locator(".unsaid")).toHaveCount(0);
  await expect(line).toHaveText("Please insert disc 2.");
});

test("the last lines have one size in every chapter", async ({ page }) => {
  await page.goto("/story/");

  const heights = await page
    .locator(".aside")
    .evaluateAll((lines) => lines.map((line) => line.getBoundingClientRect().height));

  expect(new Set(heights).size).toBe(1);
});

test("the buttons of the last chapter stand free of its text", async ({ page }) => {
  await page.goto("/story/#chapter-11");

  const room = await page.locator("#chapter-11").evaluate((card) => {
    const top = (query: string) => card.querySelector(query)!.getBoundingClientRect().top;
    const bottom = (query: string) => card.querySelector(query)!.getBoundingClientRect().bottom;

    return [top(".button") - bottom(".told p"), top(".aside") - bottom(".button:last-child")];
  });

  expect(Math.min(...room)).toBeGreaterThanOrEqual(14);
});
