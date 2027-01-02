import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const log = (page: Page) => page.getByRole("log");

async function ask(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Message" }).fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

test("a conversation: ask, tap a suggestion, and open a project", async ({ page }) => {
  await page.goto("/terminal/");
  await expect(log(page)).toContainText("This is my terminal");

  await ask(page, "what are your projects?");

  const link = log(page).getByRole("link", { name: /Krabb/ });

  await expect(link).toHaveAttribute("href", "https://github.com/krabblab/krabb");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAccessibleDescription("Opens in a new tab");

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
  await expect(log(page)).toContainText("This is my terminal");
  await ask(page, "clear");
  await expect(log(page)).not.toContainText("This is my terminal");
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

test("a secret command answers, and counts what somebody found", async ({ page }) => {
  await page.goto("/terminal/");

  const say = async (text: string) => {
    await page.getByLabel("Message").fill(text);
    await page.keyboard.press("Enter");
  };

  await say("marmot");
  await expect(log(page).getByRole("link", { name: /pinnetta/ })).toHaveAttribute(
    "href",
    "https://github.com/pinnetta",
  );
  await expect(log(page)).toContainText(/Secret 1 of \d+/);

  await page.reload();
  await say("coffee");
  await expect(log(page)).toContainText(/Secret 2 of \d+/);
});

test("a riddle leads to a secret, and a hint to the riddle", async ({ page }) => {
  await page.goto("/terminal/");
  await ask(page, "riddle");
  await expect(log(page)).toContainText("Riddle");

  for (const hint of [1, 2, 3]) {
    await ask(page, "hint");
    await expect(log(page)).toContainText(`Hint ${hint} Of 3`);
  }

  await expect(log(page)).toContainText("characters long");
  await ask(page, "42");
  await expect(log(page)).toContainText(/Secret 1 of \d+/);

  await expect(
    page.getByRole("group", { name: "Suggestions" }).getByRole("button", { name: "riddle" }),
  ).toBeVisible();
});

test("the longest riddle can be read above the keyboard of a small phone", async ({ page }) => {
  // The game starts with the last riddle of its pack, which is the longest.
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });

  for (const [width, height] of [
    [320, 315],
    [844, 190],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/terminal/");
    await ask(page, "riddle");
    await expect(log(page).locator(".reply").last().locator("p").last()).toBeInViewport({
      ratio: 1,
    });
  }
});

test("the terminal fills the screen, with nothing behind it", async ({ page }) => {
  await page.goto("/terminal/");

  const [terminal, bar] = await Promise.all(
    [".terminal", ".bar"].map((part) => page.locator(part).boundingBox()),
  );

  const { width, height } = page.viewportSize()!;

  expect(terminal!.width).toBeCloseTo(width, 0);
  expect(terminal!.height + bar!.height).toBeCloseTo(height, 0);
});

test("a suggestion that was used hands the focus on", async ({ page }) => {
  await page.goto("/terminal/");

  const suggestions = page.getByRole("group", { name: "Suggestions" }).getByRole("button");

  await suggestions.filter({ hasText: "contact" }).focus();
  await page.keyboard.press("Enter");
  await expect(log(page)).toContainText("dinosaur");
  await expect(suggestions.first()).toBeFocused();
});
