import { expect, test } from "@playwright/test";

test("the story leads to the page about me, and that page back to the story", async ({ page }) => {
  await page.goto("/story/#chapter-11");
  await page.getByRole("link", { name: "About Me" }).click();

  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hey there!");

  await page.getByRole("link", { name: "Hatch My Story" }).click();
  // The story notes the chapter in the address, which may be the first one by now.
  await expect(page).toHaveURL(/\/story\/(#chapter-1)?$/);
});

test("the land of the page about me reaches the footer on every screen", async ({ page }) => {
  await page.goto("/about/");

  for (const [width, height] of [
    [320, 640],
    [844, 390],
    [1280, 800],
    [2560, 1200],
  ] as const) {
    await page.setViewportSize({ width, height });

    const gap = await page.evaluate(() => {
      const endOf = (name: string) => document.querySelector(name)!.getBoundingClientRect().bottom;
      const footer = document.querySelector(".footer")!.getBoundingClientRect().top;

      return Math.abs(footer - endOf(".about .scene"));
    });

    expect(gap, `${width}px`).toBeLessThanOrEqual(1);
  }
});

test("no browser lays a colored box over what one touches", async ({ page }) => {
  await page.goto("/about/");

  const color = await page
    .getByRole("link", { name: "Write To Me" })
    .evaluate((link) => getComputedStyle(link).getPropertyValue("-webkit-tap-highlight-color"));

  // Only some browsers know this at all.
  expect(["", "rgba(0, 0, 0, 0)"]).toContain(color);
});
