import { expect, type Page, test } from "@playwright/test";

import { IS_OFFLINE } from "../offline/switch";

test.skip(!IS_OFFLINE, "The site is switched to work with a connection only.");
test.use({ serviceWorkers: "allow" });

/** Opens the site once with a connection, and waits until it is saved. */
async function visit(page: Page) {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // From the next page on, the worker answers.
  await page.reload();
}

test("every page opens without a connection", async ({ page, context }) => {
  await visit(page);
  await context.setOffline(true);

  for (const path of ["/", "/story/", "/terminal/", "/game/"]) {
    const errors: string[] = [];

    page.on("pageerror", ({ message }) => errors.push(message));
    await page.goto(path);

    await expect(page.locator("h1").first(), path).toBeAttached();
    await expect(page, path).not.toHaveTitle(/Offline/);
    expect(errors, path).toEqual([]);
  }
});

test("the game runs without a connection", async ({ page, context }) => {
  await visit(page);
  await context.setOffline(true);
  await page.goto("/game/");
  await page.keyboard.press("Space");

  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect.poll(() => page.locator(".hud").isVisible()).toBe(true);
});

test("a page that was not saved says that it needs a connection", async ({ page, context }) => {
  await visit(page);
  await context.setOffline(true);
  await page.goto("/nowhere/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("No Signal.");
});

test("a page with a connection is always the newest one", async ({ page, context }) => {
  await visit(page);

  await context.route("**/story/", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Newer</title>" }),
  );

  await page.goto("/story/");

  await expect(page).toHaveTitle("Newer");
});

test("a connection that hangs does not hold back a saved page", async ({ page, context }) => {
  await visit(page);
  await context.route("**/story/", () => {});
  await page.goto("/story/");

  await expect(page).toHaveTitle(/Story/);
});
