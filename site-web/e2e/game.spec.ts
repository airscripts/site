import { expect, type Page, test } from "@playwright/test";

const BOOK = {
  runs: 4,
  feathers: 300,
  meters: 900,
  scores: [2100, 700],
  achievements: ["steps", "night"],
};

const remember = (page: Page, book: object) =>
  page.addInitScript((text) => {
    if (!localStorage.getItem("pyro-run")) localStorage.setItem("pyro-run", text);
  }, JSON.stringify(book));

const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("pyro-run") ?? "{}"));

/** Runs into the first thing on the way, which takes about three seconds. */
async function lose(page: Page) {
  await expect(page.locator("#over")).toBeVisible({ timeout: 20_000 });
}

test("a run starts, ends, is remembered, and starts again with one key", async ({ page }) => {
  await page.goto("/game/");
  await page.keyboard.press("Space");
  await expect(page.locator("#hud")).toBeVisible();
  await expect(page.locator("#stage")).toBeFocused();

  await lose(page);
  await expect(page.getByRole("button", { name: "Run Again" })).toBeFocused();
  await expect(page.getByRole("status")).toContainText("The run is over.");
  await expect(page.locator("#goal")).toContainText("Tricera Tops");
  await expect(page.locator("#won")).toContainText("Gravity Works");
  expect(await saved(page)).toMatchObject({ runs: 1, achievements: ["gravity"] });

  await page.keyboard.press("Space");
  await expect(page.locator("#over")).toBeHidden();
  await expect(page.locator("#hud")).toBeVisible();
});

test("a run waits while nobody looks", async ({ page }) => {
  await page.goto("/game/");
  await page.getByRole("button", { name: /^Endless Run/ }).click();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));

  await expect(page.locator("#paused")).toBeVisible();
  await expect(page.getByRole("button", { name: "Go On" })).toBeFocused();

  const score = await page.locator("#score").textContent();

  await page.waitForTimeout(600);
  expect(await page.locator("#score").textContent()).toBe(score);

  await page.keyboard.press("Escape");
  await expect(page.locator("#paused")).toBeHidden();
  await expect(page.locator("#toast")).toHaveText(/[1-3]/);
  await lose(page);
});

test("every run leads back to the main menu, and keeps what it brought", async ({ page }) => {
  await remember(page, { ...BOOK, story: { chapter: 1, finished: 0, best: 0 } });
  await page.goto("/game/");

  // Out of a pause, before the run is over.
  await page.getByRole("button", { name: /^Endless Run/ }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Main Menu" }).click();
  await expect(page.locator("#ready")).toBeVisible();
  await expect(page.locator("#paused")).toBeHidden();
  await expect(page.locator("#hud")).toBeHidden();
  await expect(page.getByRole("button", { name: /^Endless Run/ })).toBeFocused();
  expect(await saved(page)).toMatchObject({ runs: 5 });

  // Another kind of run begins from there, and its result leads back with one key.
  await page.getByRole("button", { name: /^Story/ }).click();
  await page.keyboard.press("Enter");
  await expect(page.locator("#hud")).toContainText("2/6");
  await lose(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Story/ })).toBeFocused();
  expect(await saved(page)).toMatchObject({ runs: 6 });

  await page.getByRole("button", { name: /^Daily Run/ }).click();
  await expect(page.locator("#hud")).toBeVisible();
});

test("arrow keys walk through the main menu as on a console", async ({ page }) => {
  await page.goto("/game/");

  for (const [key, name] of [
    ["ArrowDown", /^Story/],
    ["ArrowDown", /^Daily Run/],
    ["ArrowDown", "Leaderboard"],
    ["ArrowRight", "Stats"],
    ["ArrowDown", "Settings"],
  ] as const) {
    await page.keyboard.press(key);
    await expect(page.getByRole("button", { name })).toBeFocused();
  }

  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
});

test("the menu marks one choice at a time, and Enter starts the marked one", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "needs a mouse");
  await page.goto("/game/");

  const marked = () =>
    page
      .locator(".ways button")
      .evaluateAll((buttons) =>
        buttons
          .filter(
            (button) => getComputedStyle(button.querySelector("b")!, "::before").opacity === "1",
          )
          .map((button) => button.querySelector("b")!.textContent),
      );

  expect(await marked()).toEqual(["Endless Run"]);
  await page.locator('[data-start="daily"]').hover();
  expect(await marked()).toEqual(["Daily Run"]);
  await page.keyboard.press("ArrowUp");
  expect(await marked()).toEqual(["Story"]);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(page.locator("#hud")).toBeVisible();
});

test("the title does not cover the button for the sound while it falls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/game/");

  const covered = await page.locator("#ready").evaluate((menu) => {
    const button = menu.querySelector("[data-sound]")!;
    const title = menu.querySelector<HTMLElement>("h2")!;
    const { left, right, top, bottom } = button.getBoundingClientRect();

    // Each place it passes on its way down, whenever this test runs.
    title.style.animation = "none";

    return [-120, -90, -60, -30, 0, 8].filter((place) => {
      title.style.translate = `0 ${place}%`;

      return document.elementFromPoint((left + right) / 2, (top + bottom) / 2) !== button;
    });
  });

  expect(covered).toEqual([]);
});

test("the button for the sound can be read, on or off, also with the focus", async ({ page }) => {
  await page.goto("/game/");

  const button = page.locator("#ready [data-sound]");

  for (const words of ["Sound: On", "Sound: Off"]) {
    await button.click();
    await expect(button).toHaveText(words);
    await expect(button).toBeFocused();

    const [text, ground] = await button.evaluate((element) => {
      const { color, backgroundColor } = getComputedStyle(element);

      return [color, backgroundColor];
    });

    expect(text).not.toBe(ground);
  }
});

test("a result tells of an achievement, and the way to the menu does not again", async ({
  page,
}) => {
  await page.goto("/game/");
  await page.keyboard.press("Enter");
  await lose(page);
  await expect(page.getByRole("status")).toContainText("Achievement: Gravity Works.");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("status")).toHaveText("Main menu.");
});

test("the boxes of the main menu have one size each, and every name fits", async ({ page }) => {
  await remember(page, { ...BOOK, scores: [1_234_567] });

  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 664],
    [390, 844],
    [568, 320],
    [844, 390],
    [1000, 500],
    [1280, 620],
    [1366, 633],
    [1280, 800],
    [3440, 1440],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/game/");

    for (const row of [".ways button", ".stalls button"]) {
      const sizes = await page.locator(row).evaluateAll((buttons) =>
        buttons.map((button) => {
          const { width, height } = button.getBoundingClientRect();

          return `${Math.round(width)}x${Math.round(height)}`;
        }),
      );

      expect(new Set(sizes).size, `${row} at ${width}px`).toBe(1);
    }

    const broken = await page.locator(".stalls button").evaluateAll((buttons) =>
      buttons
        .filter((button) => {
          const words = document.createRange();

          words.selectNode(button.lastChild!);

          // A name of one word that takes two lines was cut in the middle.
          return words.getClientRects().length > button.textContent!.trim().split(" ").length;
        })
        .map((button) => button.textContent!.trim()),
    );

    expect(broken, `${width}px`).toEqual([]);

    const over = await page
      .locator("#ready")
      .evaluate((box) => box.scrollHeight - box.clientHeight);

    expect(over, `${width}x${height} scrolls`).toBeLessThanOrEqual(0);
  }
});

test("the buttons for fingers stand below the run, never over it", async ({ page, isMobile }) => {
  test.skip(!isMobile, "needs a touch screen");
  await page.goto("/game/");

  // On the main menu there is nothing to jump over.
  await expect(page.locator("#jump")).toBeHidden();
  await expect(page.locator("#duck")).toBeHidden();
  await page.getByRole("button", { name: /^Endless Run/ }).tap();

  for (const [width, height, text] of [
    [320, 568, 100],
    [320, 568, 200],
    [844, 390, 200],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate((size) => (document.documentElement.style.fontSize = `${size}%`), text);

    const stage = (await page.locator("#stage").boundingBox())!;

    expect(stage.height, `${width}x${height}, ${text}%`).toBeGreaterThan(150);

    for (const name of ["Jump", "Duck"]) {
      const button = page.getByRole("button", { name, exact: true });

      await expect(button).toBeInViewport({ ratio: 1 });
      expect((await button.boundingBox())!.y).toBeGreaterThanOrEqual(stage.y + stage.height);
    }
  }
});

test("a run waits behind the menu of the site", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a wide screen has no such menu");
  await page.goto("/game/");
  await page.getByRole("button", { name: /^Endless Run/ }).tap();
  await page.getByRole("button", { name: "Menu" }).tap();
  await expect(page.locator("#paused")).toBeVisible();
});

test("a sheet closes by a click beside it, not inside", async ({ page }) => {
  await page.goto("/game/");
  await page.getByRole("button", { name: "Settings" }).click();

  const sheet = page.getByRole("dialog", { name: "Settings" });
  const { x, y } = (await sheet.boundingBox())!;

  await page.mouse.click(x + 6, y + 12);
  await expect(sheet).toBeVisible();
  await page.mouse.click(2, 200);
  await expect(sheet).toBeHidden();
});

test("the leaderboard shows own runs among the rivals, and says who is invented", async ({
  page,
}) => {
  await remember(page, BOOK);
  await page.goto("/game/");
  await expect(page.locator('[data-start="endless"]')).toContainText("2,100");
  await page.getByRole("button", { name: "Leaderboard" }).click();

  const sheet = page.getByRole("dialog", { name: "Leaderboard" });

  await expect(sheet.locator("li")).toHaveCount(10);
  await expect(sheet.locator(".own")).toHaveText([/2,100/, /700/]);
  await expect(sheet).toContainText("invented in your browser");

  await sheet.getByLabel("Daily").check();
  await expect(sheet.locator("li")).toHaveCount(10);
  await expect(sheet.locator(".own")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: "Leaderboard" })).toBeFocused();
});

test("the best scores of both runs stand apart, and the stats add up the rest", async ({
  page,
}) => {
  await remember(page, {
    ...BOOK,
    daily: { day: "2020-01-01", scores: [900], best: 1_800 },
    totals: { seconds: 4_000, victories: 3 },
  });

  await page.goto("/game/");
  await expect(page.locator('[data-start="endless"]')).toContainText("Best 2,100");
  await expect(page.locator('[data-start="daily"]')).toContainText("Best 1,800");
  await page.getByRole("button", { name: "Stats" }).click();

  const stats = page.getByRole("dialog", { name: "Stats" });

  await expect(stats).toContainText("1,800");
  await expect(stats).toContainText("1 h 6 min");
  await expect(stats.locator(".stats div")).toHaveCount(14);
  await page.keyboard.press("Escape");
});

test("the field guide shows whom one met, and keeps the others secret", async ({ page }) => {
  await remember(page, { ...BOOK, seen: { ptera: 3 } });
  await page.goto("/game/");
  await page.getByRole("button", { name: "Field Guide" }).click();

  const guide = page.getByRole("dialog", { name: "Field Guide" });

  await expect(guide.locator("#creatures li")).toHaveCount(12);
  await expect(guide.locator(".met")).toContainText(["Queen Ptera", "Pyro"]);
  await expect(guide).toContainText("Met 3 times");
  await expect(guide).not.toContainText("Tyrannosaurus");

  // What is not met yet has the same parts at the same size, so nothing is out of line.
  const sizes = await guide.locator("#creatures li").evaluateAll((pages) =>
    pages.map((page) => {
      const { width, height } = page.querySelector(".portrait")!.getBoundingClientRect();

      return [page.childElementCount, Math.round(width), Math.round(height)].join(" ");
    }),
  );

  expect(new Set(sizes).size).toBe(1);

  // The names of the tabs stay in their boxes on the smallest phones, too.
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 });

    const fits = await guide.locator(".choice label").evaluateAll((labels) =>
      labels.map((label) => {
        const words = document.createRange();

        words.selectNode(label.lastChild!);

        return words.getBoundingClientRect().width <= label.clientWidth;
      }),
    );

    expect(fits, `${width}px`).toEqual([true, true, true, true]);
  }

  await guide.getByLabel("Powers").check();
  await expect(guide).toContainText("Golden Touch");
  await expect(guide.locator("#creatures")).toBeHidden();
});

test("the field guide opens after a run too, and shows what somebody kept", async ({ page }) => {
  await remember(page, { ...BOOK, keepsakes: ["key"] });
  await page.goto("/game/");
  await page.keyboard.press("Space");
  await lose(page);
  await page.locator("#over").getByRole("button", { name: "Field Guide" }).click();

  const guide = page.getByRole("dialog", { name: "Field Guide" });

  await guide.getByLabel("Keepsakes").check();
  await expect(guide.locator("#keepsakes li")).toHaveCount(6);
  await expect(guide.locator("#keepsakes .met")).toContainText("Software should be free");
  await expect(guide).not.toContainText("The Lantern");
});

test("the story goes on from the chapter one reached", async ({ page }) => {
  await remember(page, { ...BOOK, story: { chapter: 2, finished: 0, best: 0 } });
  await page.goto("/game/");
  await page.getByRole("button", { name: /^Story/ }).click();

  const story = page.getByRole("dialog", { name: "The Last Egg" });

  await expect(story.locator("button:enabled[data-chapter]")).toHaveCount(3);
  await expect(story.getByRole("button", { name: /Bones In The Sand/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#hud")).toContainText("3/6");

  await lose(page);
  await expect(page.locator("#result")).toHaveText("3/6");
  await expect(page.getByRole("button", { name: "Try Again" })).toBeFocused();
  expect(await saved(page)).toMatchObject({ runs: 5, scores: [2100, 700], story: { chapter: 2 } });

  await page.getByRole("button", { name: "Main Menu" }).click();
  await expect(page.getByRole("button", { name: /^Story Chapter 3 of 6/ })).toBeFocused();
});

test("a Legendary Feather brings one back into the same run", async ({ page }) => {
  await remember(page, { ...BOOK, legends: 1 });
  await page.goto("/game/");
  await page.getByRole("button", { name: /^Endless Run/ }).click();
  await lose(page);
  expect(await saved(page)).toMatchObject({ runs: 5, legendsSpent: 0 });

  const comeback = page.getByRole("button", { name: "Come Back For 1 Legendary Feather" });

  await comeback.click();
  await expect(page.locator("#status")).toHaveText("Back again. Run!");
  await expect(page.locator("#hud")).toBeVisible();

  // What the run brought so far is safe, also when the page is closed now.
  expect(await saved(page)).toMatchObject({ runs: 5, legendsSpent: 1 });

  // It was the last one, and both halves are one run.
  await lose(page);
  await expect(comeback).toBeHidden();
  expect(await saved(page)).toMatchObject({ runs: 5, legendsSpent: 1 });
});

test("a plumage is bought and worn, and that ends the run before", async ({ page }) => {
  await remember(page, { ...BOOK, legends: 5 });
  await page.goto("/game/");
  await page.keyboard.press("Space");
  await lose(page);
  await expect(page.locator("#comeback")).toBeVisible();

  await page.locator('#over [data-open="nest"]').click();
  await page.getByRole("button", { name: /Obsidian/ }).click();
  await expect(page.locator("#legends")).toHaveText("2");
  expect(await saved(page)).toMatchObject({ plumage: "obsidian", owned: ["obsidian"] });
  await page.keyboard.press("Escape");
  await expect(page.locator("#comeback")).toBeHidden();
});

test("new feathers can be worn only once they are won", async ({ page }) => {
  await remember(page, BOOK);
  await page.goto("/game/");
  await page.getByRole("button", { name: "Achievements" }).click();

  await expect(page.getByLabel("Ember")).toBeDisabled();
  await page.getByLabel("Midnight").check();
  expect(await saved(page)).toMatchObject({ plumage: "midnight" });
  await expect(page.locator("#awards")).toContainText("2 of 77 done.");
});

test("the shop sells for feathers, and only what one can pay", async ({ page }) => {
  await remember(page, BOOK);
  await page.goto("/game/");
  await page.getByRole("button", { name: /The Nest/ }).click();

  const nest = page.getByRole("dialog", { name: "The Nest" });
  const status = nest.getByRole("status");
  const egg = nest.getByRole("button", { name: /Packed Shell/ });

  await expect(nest.locator("#purse")).toHaveText("300");
  await egg.click();
  await expect(nest.locator("#purse")).toHaveText("240");
  await expect(status).toHaveText("Bought. 240 feathers left.");
  await expect(egg).toHaveAttribute("aria-disabled", "true");
  await expect(egg).toBeFocused();

  // Both can be reached and pressed, and neither sells anything.
  await egg.press("Enter");
  await expect(status).toHaveText("Packed");
  await nest.getByRole("button", { name: /Lucky Bone/ }).press("Enter");
  await expect(status).toHaveText("Not enough feathers yet.");
  await expect(nest.locator("#purse")).toHaveText("240");
  expect(await saved(page)).toMatchObject({ spent: 60, supplies: { egg: true } });

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Endless Run/ }).click();
  await expect(page.locator("#powers")).toContainText("Egg Shield");
  expect(await saved(page)).toMatchObject({ supplies: { egg: false } });
});

test("an egg from the shop gives a second life to whoever taps", async ({ page }) => {
  await remember(page, { ...BOOK, supplies: { phoenix: true } });
  await page.goto("/game/");
  await page.getByRole("button", { name: /^Endless Run/ }).click();
  await expect(page.locator("#toast")).toContainText("Tap Or Hold!", { timeout: 20_000 });

  for (let tap = 0; tap < 9; tap += 1) await page.keyboard.press("Space", { delay: 40 });

  await expect(page.locator("#status")).toHaveText("The egg hatched. Run!");
  await expect(page.locator("#hud")).toBeVisible();
  await lose(page);
});

test("the sound is off until one wants it, and then plays a tune", async ({ page }) => {
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;

    Object.assign(window, { tones: 0 });

    OscillatorNode.prototype.start = function (...when) {
      (window as unknown as { tones: number }).tones += 1;
      start.apply(this, when);
    };
  });

  const tones = () => page.evaluate(() => (window as unknown as { tones: number }).tones);

  await page.goto("/game/");
  await page.getByRole("button", { name: /^Endless Run/ }).click();
  await page.waitForTimeout(700);
  expect(await tones()).toBe(0);

  await page.keyboard.press("m");
  await expect.poll(tones, { timeout: 5_000 }).toBeGreaterThan(10);
  expect(await saved(page)).toMatchObject({ sound: true });
});

test("the picture of a run can be saved", async ({ page }) => {
  await page.goto("/game/");
  await page.keyboard.press("Space");
  await lose(page);

  const download = page.waitForEvent("download");

  await page.getByRole("button", { name: "Save Picture" }).click();
  expect((await download).suggestedFilename()).toMatch(/^pyro-run-\d+\.png$/);
});

test("settings stay, and records are deleted only after a second yes", async ({ page }) => {
  await remember(page, BOOK);
  await page.goto("/game/");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /Easy Pace/ }).check();
  await page.getByRole("button", { name: "Delete Records" }).click();
  expect(await saved(page)).toMatchObject({ runs: 4, easy: true });
  await page.getByRole("button", { name: "Yes, Delete Them" }).click();
  expect(await saved(page)).toMatchObject({ runs: 0, scores: [], easy: true });
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-start="endless"]')).toContainText("How far?");
});

test("a save moves to another browser as a file, and never replaces records unasked", async ({
  page,
  browser,
}) => {
  await remember(page, BOOK);
  await page.goto("/game/");
  await page.getByRole("button", { name: "Settings" }).click();

  const download = page.waitForEvent("download");

  await page.getByRole("button", { name: "Export Save" }).click();

  const file = await download;

  expect(file.suggestedFilename()).toMatch(/^pyro-run-\d{4}-\d\d-\d\d\.json$/);

  const path = await file.path();
  const clean = await browser.newPage({ baseURL: new URL(page.url()).origin });

  await clean.goto("/game/");
  await clean.getByRole("button", { name: "Settings" }).click();
  await clean.locator("#save-file").setInputFiles(path);
  await expect(clean.locator("#records-hint")).toContainText("Welcome back!");
  expect(await saved(clean)).toMatchObject({ runs: 4, scores: [2100, 700] });
  await expect(clean.locator('[data-start="endless"]')).toContainText("2,100");

  // A second time there is something to lose.
  await clean.locator("#save-file").setInputFiles(path);
  await expect(clean.locator("#records-hint")).toContainText("4 runs, best 2,100");
  await clean.getByRole("button", { name: "Yes, Replace Mine" }).click();
  await expect(clean.locator("#records-hint")).toContainText("Welcome back!");

  await clean.locator("#save-file").setInputFiles({
    name: "other.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"runs": 9}'),
  });
  await expect(clean.locator("#records-hint")).toContainText("no save of Pyro Run");
  expect(await saved(clean)).toMatchObject({ runs: 4 });
  await clean.close();
});

test("nothing is cut off, however small the screen or large the text", async ({ page }) => {
  await remember(page, BOOK);

  for (const [width, height, text] of [
    [320, 568, 100],
    [320, 568, 200],
    [844, 390, 100],
    [844, 390, 200],
    [390, 844, 200],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/game/");
    await page.evaluate((size) => (document.documentElement.style.fontSize = `${size}%`), text);

    for (const name of [
      "",
      "nest",
      "leaderboard",
      "stats",
      "awards",
      "settings",
      "guide",
      "story",
    ]) {
      if (name) await page.locator(`#ready [data-open="${name}"]`).click();

      const wide = await page.evaluate((id) => {
        const box = document.getElementById(id || "ready")!;
        const { right } = box.getBoundingClientRect();

        return [...box.querySelectorAll<HTMLElement>("*")]
          .filter(
            (part) => part.checkVisibility() && part.getBoundingClientRect().right > right + 1,
          )
          .map((part) => part.outerHTML.slice(0, 80));
      }, name);

      expect(wide, `${name || "ready"} at ${width}x${height}, ${text}%`).toEqual([]);

      // Words that do not fit are no part of any box, but they make the sheet scroll sideways.
      const over = await page
        .locator(`#${name || "ready"}`)
        .evaluate((box) => box.scrollWidth - box.clientWidth);

      expect(over, `${name || "ready"} at ${width}x${height}, ${text}%`).toBeLessThanOrEqual(0);
      if (name) await page.keyboard.press("Escape");
    }

    await page.locator('[data-start="endless"]').click();
    await expect(page.locator("#pause")).toBeInViewport({ ratio: 1 });
  }
});

test("the home page, the lost page, and Pyro lead to the game", async ({ page }) => {
  await page.goto("/not-here/");
  await page.getByRole("link", { name: "Run With Pyro" }).click();
  await expect(page).toHaveURL("/game/");

  await page.goto("/");
  await page.getByRole("link", { name: "Play Pyro Run" }).click();
  await expect(page).toHaveURL("/game/");

  await page.goto("/");

  const pyro = page.locator("button.pyro");

  await pyro.hover();
  await page.mouse.down();
  await expect(page).toHaveURL("/game/", { timeout: 5000 });
  await page.mouse.up();
});

test("the bar, ten clicks, and a shortcut lead to the terminal", async ({ page }) => {
  await page.goto("/story/");
  await page.locator(".bar").getByRole("link", { name: "Terminal" }).click();
  await expect(page).toHaveURL("/terminal/");

  await page.goto("/story/");
  await page.keyboard.press("Control+Backquote");
  await expect(page).toHaveURL("/terminal/");

  await page.goto("/");

  // Pyro jumps, so the button moves while it is clicked.
  for (let click = 0; click < 10; click += 1) {
    await page.locator("button.pyro").dispatchEvent("click");
  }

  await expect(page).toHaveURL("/terminal/");

  // The same place in the bar leads out again.
  await page.getByRole("link", { name: "Exit The Terminal" }).click();
  await expect(page).toHaveURL("/");

  // Nothing interrupts a run.
  await page.goto("/game/");
  await expect(page.locator(".bar .shell")).toHaveCount(0);
  await page.keyboard.press("Control+Backquote");
  await page.waitForTimeout(300);
  await expect(page).toHaveURL("/game/");
});
