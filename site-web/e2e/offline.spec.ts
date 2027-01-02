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

  for (const path of ["/", "/about/", "/story/", "/terminal/", "/game/"]) {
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

test("a save, a picture, and a shared result need no connection", async ({ page, context }) => {
  // Some records, and a stand-in for the dialog of the system, which a test cannot open.
  await page.addInitScript(() => {
    const shared: ShareData[] = [];

    Object.assign(window, { shared });
    localStorage.setItem("pyro-run", JSON.stringify({ runs: 4, scores: [2100] }));
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async (data: ShareData) => shared.push(data),
    });
  });

  await visit(page);
  await context.setOffline(true);
  await page.goto("/game/");
  await page.getByRole("button", { name: "Settings" }).click();

  const save = page.waitForEvent("download");

  await page.getByRole("button", { name: "Export Save" }).click();

  const file = await (await save).path();

  await page.locator("#save-file").setInputFiles(file);
  await page.getByRole("button", { name: "Yes, Replace Mine" }).click();
  await expect(page.locator("#records-hint")).toContainText("Welcome back!");
  await page.keyboard.press("Escape");

  // The first thing on the way ends the run.
  await page.getByRole("button", { name: /^Endless Run/ }).click();
  await expect(page.locator("#over")).toBeVisible({ timeout: 20_000 });

  const picture = page.waitForEvent("download");

  await page.getByRole("button", { name: "Save Picture" }).click();
  expect((await picture).suggestedFilename()).toMatch(/\.png$/);

  await page.getByRole("button", { name: "Share", exact: true }).click();

  const readShared = () =>
    page.evaluate(() => {
      const [data] = (window as unknown as { shared: ShareData[] }).shared;

      return data && { url: data.url, type: data.files?.[0]?.type };
    });

  await expect.poll(readShared).toMatchObject({
    url: expect.stringMatching(/\/game\/$/),
    type: "image/png",
  });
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
