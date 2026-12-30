import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const log = (page: Page) => page.getByRole("log");

async function ask(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Message" }).fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

test("a conversation: ask, tap a suggestion, and open a project", async ({ page }) => {
  await page.goto("/terminal/");
  await expect(log(page)).toContainText("You found the secret terminal");

  await ask(page, "what are your projects?");
  await expect(log(page).getByRole("link", { name: /Krabb/ })).toHaveAttribute(
    "href",
    "https://github.com/krabblab/krabb",
  );

  await page
    .getByRole("group", { name: "Suggestions" })
    .getByRole("button", { name: "services" })
    .click();

  await expect(log(page)).toContainText("CLI And TUI Tools");
});

test("keys recall and complete commands", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have no arrow keys");
  await page.goto("/terminal/");

  const field = page.getByRole("textbox", { name: "Message" });

  await expect(field).toBeFocused();
  await field.pressSequentially("who");
  await page.keyboard.press("Tab");
  await expect(field).toHaveValue("whoami");
  await page.keyboard.press("Enter");
  await expect(log(page)).toContainText("known as Airscript");

  await page.keyboard.press("ArrowUp");
  await expect(field).toHaveValue("whoami");

  await field.fill("");
  await page.keyboard.press("Tab");
  await expect(field).not.toBeFocused();
});

test("clear empties the conversation", async ({ page }) => {
  await page.goto("/terminal/");
  await expect(log(page)).toContainText("secret terminal");
  await ask(page, "clear");
  await expect(log(page)).not.toContainText("secret terminal");
});

test("the volcano erupts on the home page", async ({ page }) => {
  await page.goto("/terminal/");
  await ask(page, "volcano");
  await page.waitForURL((url) => url.pathname === "/");
  await expect(page.getByRole("status")).toHaveText(/fire thief/, { timeout: 15_000 });
});

test("what a visitor types is shown as text", async ({ page }) => {
  await page.goto("/terminal/");
  await ask(page, "open <img src=x onerror=alert(1)>");
  await expect(log(page)).toContainText("Nothing here is called <img");
  await expect(log(page).locator("img")).toHaveCount(0);
});

for (const scheme of ["light", "dark"] as const) {
  test(`the ${scheme} conversation has no WCAG 2.2 AA violations`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/terminal/");
    await ask(page, "services");
    await ask(page, "help");
    await expect(log(page)).toContainText("Start fresh");

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    expect(violations).toEqual([]);
  });
}

test("the page stays out of search results", async ({ page, request }) => {
  await page.goto("/terminal/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  expect(await (await request.get("/sitemap-0.xml")).text()).not.toContain("terminal");
});

test("a suggestion that was used hands the focus on", async ({ page }) => {
  await page.goto("/terminal/");

  const suggestions = page.getByRole("group", { name: "Suggestions" }).getByRole("button");

  await suggestions.filter({ hasText: "contact" }).focus();
  await page.keyboard.press("Enter");
  await expect(log(page)).toContainText("dinosaur");
  await expect(suggestions.first()).toBeFocused();
});
