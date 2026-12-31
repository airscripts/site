import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the theme follows the system until the visitor chooses, and then stays", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  const root = page.locator("html");

  await expect(root).toHaveAttribute("data-theme", "night");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-theme", "day");

  await page.getByRole("button", { name: "Switch To Night" }).click();
  await expect(root).toHaveAttribute("data-theme", "night");

  await page.goto("/story/");
  await expect(root).toHaveAttribute("data-theme", "night");
  await expect(page.getByRole("button", { name: "Switch To Day" })).toBeVisible();
});

test("the filter shows the newest posts of one source", async ({ page }) => {
  await page.goto("/");

  const posts = page.locator(".posts li:visible");

  await expect(posts).toHaveCount(5);
  await page.getByRole("button", { name: "Blog", exact: true }).click();
  await expect(posts.locator(".chip").filter({ hasNotText: "Blog" })).toHaveCount(0);

  // New posts arrive by themselves, so how many there are is not for this test to know.
  expect(await posts.count()).toBeGreaterThan(0);
  expect(await posts.count()).toBeLessThanOrEqual(5);

  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(posts).toHaveCount(5);
});

test.describe("the menu on phones", () => {
  test.skip(({ isMobile }) => !isMobile, "Wide screens show the links in the bar.");

  test("opens, passes the accessibility checks, and closes with Escape", async ({ page }) => {
    await page.goto("/");

    const burger = page.getByRole("button", { name: "Menu", exact: true });
    const menu = page.getByRole("dialog", { name: "Menu" });

    await burger.click();
    await expect(menu).toBeVisible();

    // Eight tiles of one size.
    const sizes = await menu.locator("a").evaluateAll((tiles) =>
      tiles.map((tile) => {
        const { width, height } = tile.getBoundingClientRect();

        return `${Math.round(width)} ${Math.round(height)}`;
      }),
    );

    expect(sizes).toHaveLength(8);
    expect(new Set(sizes).size).toBe(1);

    const { violations } = await new AxeBuilder({ page }).analyze();

    expect(violations.map(({ id }) => id)).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(burger).toBeFocused();
  });

  test("closes in the middle of a picture without an error", async ({ page }) => {
    const errors: string[] = [];

    page.on("pageerror", ({ message }) => errors.push(message));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");

    for (let turn = 0; turn < 6; turn += 1) {
      await page.locator("#burger").click();
      await page.waitForTimeout(150);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(60);
    }

    expect(errors).toEqual([]);
  });

  test("leads to a section of the same page and gets out of the way", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Projects" }).click();

    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.locator("#projects")).toBeInViewport();
  });
});

test("more posts come on demand, and the focus goes to the first new one", async ({ page }) => {
  await page.goto("/");

  const posts = page.locator(".posts li:visible");

  await page.getByRole("button", { name: "Load More" }).click();
  await expect(posts).toHaveCount(10);
  await expect(posts.nth(5).getByRole("link")).toBeFocused();
});

test("every control is large enough for a finger", async ({ page }) => {
  await page.goto("/");

  const small = await page
    .locator(
      "button:visible, .button:visible, .bar a:visible, .direct a:visible, .footer a:visible",
    )
    .evaluateAll((controls) =>
      controls
        .filter((control) => {
          const { width, height } = control.getBoundingClientRect();

          // A link of one letter in a list is as wide as it is, with room around it.
          return height < 44 || (width < 44 && control.closest("li") === null);
        })
        .map((control) => control.textContent?.trim() || control.id),
    );

  expect(small).toEqual([]);
});

test("a second tab follows the choice of day or night", async ({ page, context }) => {
  const other = await context.newPage();
  const theme = () => other.evaluate(() => document.documentElement.dataset.theme);

  await other.goto("/story/");
  expect(await theme()).toBe("day");

  await page.goto("/story/");
  await page.locator("#theme").click();
  await expect.poll(theme).toBe("night");
});

test("without scripts every post on the page can be read", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");
  await expect(page.locator(".posts li:not(:visible)")).toHaveCount(0);
  await context.close();
});

test("less motion during a sunset ends it at once", async ({ page }) => {
  await page.goto("/");
  await page.locator("#theme").click();
  await page.waitForTimeout(300);
  await page.emulateMedia({ reducedMotion: "reduce" });

  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.theme), { timeout: 1500 })
    .toBe("night");
});

test("signs stay visible in the colors that somebody forces", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");

  const [sign, ground] = await page
    .locator("#burger")
    .evaluate((button) => [
      getComputedStyle(button.querySelector("i")!).backgroundColor,
      getComputedStyle(document.body).backgroundColor,
    ]);

  expect(sign).not.toBe(ground);
});

test("the address for email is in no page, and comes when somebody asks for it", async ({
  page,
}) => {
  for (const path of ["/story/", "/terminal/", "/game/", "/llms.txt", "/"]) {
    await page.goto(path);
    expect(await page.content()).not.toMatch(/mailto:|@airscript\.it/);
  }

  // No mail app may open here.
  await page.route("mailto:*", (route) => route.abort());
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: (text: string) => ((document.title = text), Promise.resolve()) },
    });
  });

  await page.getByRole("button", { name: "Email" }).click();
  await expect(page).toHaveTitle(/^\S+@airscript\.it$/);
  await expect(page.getByRole("button", { name: "Copied!" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Email" })).toBeVisible();
});

test("what is below the screen shows itself as one scrolls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const title = page.getByRole("heading", { name: "Projects", exact: true });

  await expect(title).toHaveCSS("opacity", "0");
  await title.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await expect(title).toHaveCSS("opacity", "1");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("#contact-title")).toHaveCSS("opacity", "1");
});

test("one question is open at a time", async ({ page }) => {
  await page.goto("/");

  const name = page.locator(".faq details", { hasText: "What Does Airscript Mean?" });
  const dinosaur = page.locator(".faq details", { hasText: "Why Is There A Dinosaur Here?" });

  await name.locator("summary").click();
  await expect(name.locator("p")).toBeVisible();

  await dinosaur.locator("summary").click();
  await expect(dinosaur.locator("p")).toBeVisible();
  await expect(name.locator("p")).toBeHidden();
});

test("the way back to the top shows once one is far down, and leads there", async ({ page }) => {
  await page.goto("/");

  const back = page.getByRole("link", { name: "Back To Top" });

  await expect(back).toBeHidden();
  await page.locator("#faq").scrollIntoViewIfNeeded();
  await expect(back).toBeVisible();

  await back.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(back).toBeHidden();
});
