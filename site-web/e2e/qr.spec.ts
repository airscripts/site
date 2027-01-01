import { expect, type Locator, type Page, test } from "@playwright/test";
import jsqr from "jsqr";

// The package exports its function twice, and Node gives the outer one.
const read = (jsqr as unknown as { default?: typeof jsqr }).default ?? jsqr;

/** What a phone reads from PICTURE, as it stands on PAGE with its surroundings. */
async function scan(page: Page, picture: Locator): Promise<string | undefined> {
  await picture.scrollIntoViewIfNeeded();
  await expect(picture).toHaveJSProperty("complete", true);

  // A camera needs the empty edge, which belongs to the page.
  const edge = 14;
  const box = (await picture.boundingBox())!;

  const clip = {
    x: box.x - edge,
    y: box.y - edge,
    width: box.width + 2 * edge,
    height: box.height + 2 * edge,
  };

  const shot = (await page.screenshot({ clip })).toString("base64");

  const { data, width, height } = await page.evaluate(async (shot) => {
    const bytes = Uint8Array.from(atob(shot), (letter) => letter.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes]));
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;

    context.drawImage(image, 0, 0);

    const { data, width, height } = context.getImageData(0, 0, image.width, image.height);

    return { data: Array.from(data), width, height };
  }, shot);

  return read(new Uint8ClampedArray(data), width, height)?.data;
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`a phone can read the code in the footer and in the terminal, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");

    const inFooter = page.getByRole("link", { name: "All my links, as a QR code" });

    expect(await scan(page, inFooter.getByRole("img"))).toBe("https://links.airscript.it");
    await expect(inFooter).toHaveAttribute("href", "https://links.airscript.it");

    await page.goto("/terminal/");
    await page.getByRole("textbox").fill("qr");
    await page.keyboard.press("Enter");

    const code = page.getByRole("img", { name: "QR code" });

    expect(await scan(page, code)).toBe("https://links.airscript.it");

    // The other light brings other colors, also for a code that already stands there.
    await page.getByRole("button", { name: /^Switch To/ }).click();
    await expect(code).toHaveAttribute("src", colorScheme === "light" ? /night/ : /day/);
    await expect.poll(() => scan(page, code)).toBe("https://links.airscript.it");
  });
}

test("the code can be read in forced colors, whatever light the page has", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", forcedColors: "active", reducedMotion: "reduce" });
  await page.goto("/terminal/");
  await page.getByRole("textbox").fill("qr");
  await page.keyboard.press("Enter");

  const code = page.getByRole("img", { name: "QR code" });

  await expect.poll(() => scan(page, code)).toBe("https://links.airscript.it");
  await page.getByRole("button", { name: /^Switch To/ }).click();
  await expect(code).toHaveAttribute("src", /day/);
  await expect.poll(() => scan(page, code)).toBe("https://links.airscript.it");
});
