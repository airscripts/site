import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

import { DAWN, NIGHT } from "./palette";

test("the page about me has the color of the highest sky, so no line shows where the land begins", () => {
  const style = readFileSync("src/styles/about.css", "utf8");

  const surfaceBy = (theme: string) =>
    style.match(new RegExp(`theme="${theme}"\\] \\.about \\{\\s*--surface: (#\\w+);`))?.[1];

  expect(surfaceBy("day")).toBe(DAWN.top);
  expect(surfaceBy("night")).toBe(NIGHT.top);
});
