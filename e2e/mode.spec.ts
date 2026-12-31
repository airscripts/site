import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const terminal = (page: Page) => page.getByRole("region", { name: "Terminal Mode" });
const button = (page: Page) => page.getByRole("button", { name: "Terminal Mode", exact: true });
const prompt = (page: Page) => page.locator(".prompt");

async function ask(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Message" }).fill(text);
  await page.keyboard.press("Enter");
}

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

test("the page turns into a terminal and back", async ({ page, isMobile }) => {
  await page.goto("/");
  await expect(terminal(page)).toBeHidden();
  await button(page).click();
  await expect(button(page)).toHaveAttribute("aria-pressed", "true");
  await expect(terminal(page)).toContainText("The page behind me does what you type");
  if (!isMobile) await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused();

  // It is still on when one comes back.
  await page.goto("/story/");
  await page.goBack();
  await expect(terminal(page)).toBeVisible();

  await ask(page, "exit");
  await expect(terminal(page)).toBeHidden();
  await expect(button(page)).toHaveAttribute("aria-pressed", "false");
  await expect(button(page)).toBeFocused();
});

test("commands move the page, and the prompt knows where one is", async ({ page }) => {
  await page.goto("/");
  await button(page).click();
  await expect(prompt(page)).toHaveText("~ $");

  await ask(page, "projects");
  await expect(prompt(page)).toHaveText("~/projects $");
  await expect(page.locator("#projects h2")).toBeInViewport();
  await expect(page.getByRole("log")).toBeHidden();

  await ask(page, "next");
  await expect(prompt(page)).toHaveText("~/work $");

  // Reading on by hand counts as well.
  await page.locator("#writing").evaluate((section) => section.scrollIntoView());
  await expect(prompt(page)).toHaveText("~/blog $");

  await ask(page, "grep rust");
  await expect(page.getByRole("log").getByRole("link", { name: /Krabb/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("log")).toBeHidden();
  await expect(terminal(page)).toBeVisible();
});

for (const scheme of ["light", "dark"] as const) {
  test(`the ${scheme} mode has no WCAG 2.2 AA violations`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/");
    await button(page).click();
    await ask(page, "help");
    await expect(page.getByRole("log")).toContainText("Leave Terminal Mode");

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    expect(violations).toEqual([]);
  });
}

test("the bar and the prompt fit a small screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await button(page).click();
  await ask(page, "cd services");

  const sizes = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    Math.ceil(document.querySelector(".bar .burger")!.getBoundingClientRect().right),
  ]);

  for (const size of sizes) expect(size).toBeLessThanOrEqual(320);
});
