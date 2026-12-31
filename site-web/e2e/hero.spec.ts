import { expect, test } from "@playwright/test";

const theme = "html[data-theme]";

test.use({ colorScheme: "light" });

test("Pyro answers when it is poked", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Say Hello To Pyro" }).click();

  await expect(page.locator(".bubble")).toHaveClass(/\bon\b/);
  await expect(page.getByRole("status")).toHaveText("Hey there! I'm Pyro.");

  await page.getByRole("button", { name: "Say Hello To Pyro" }).click();
  await expect(page.getByRole("status")).toHaveText("Meep.");
});

test("the page follows the sun only once it has set", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch Day And Night" }).click();

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "day");
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 9000 });

  await page.reload();
  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night");
});

test("a second click calls the sun back", async ({ page }) => {
  await page.goto("/");

  const button = page.getByRole("button", { name: "Switch To Night" });

  await button.click();
  await button.click();
  await page.waitForTimeout(2500);

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "day");
});

test("the theme changes at once where the sky is out of sight", async ({ page }) => {
  await page.goto("/");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Switch To Night" }).click();

  await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 500 });
});

test("the volcano erupts and calms down again", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Wake The Volcano" }).click();

  await expect(page.getByRole("status")).toHaveText(/fire thief/, { timeout: 15_000 });
  await expect(page.locator(".bubble")).toHaveText("Worth it.", { timeout: 15_000 });
});

test("nothing in the picture covers a link", async ({ page }) => {
  for (const [width, height] of [
    [320, 640],
    [390, 780],
    [768, 1024],
    [1280, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");

    for (const name of ["Hatch My Story", "Let's Build Together"]) {
      await page.getByRole("link", { name }).click({ trial: true });
    }
  }
});

test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the picture stands still and the theme changes at once", async ({ page }) => {
    await page.goto("/");

    // The buttons in the picture come with it.
    await expect(page.locator("button.pyro")).toBeVisible();

    const canvas = page.locator("canvas.landscape");
    const picture = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
    const before = await picture();

    await page.waitForTimeout(400);
    expect(await picture()).toBe(before);

    await page.getByRole("button", { name: "Switch To Night" }).click();
    await expect(page.locator(theme)).toHaveAttribute("data-theme", "night", { timeout: 500 });
    expect(await picture()).not.toBe(before);
  });
});
