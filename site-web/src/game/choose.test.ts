import { expect, test } from "vitest";

import { neighbourOf } from "./choose";

const box = (left: number, top: number, width: number) => ({ left, top, width, height: 40 });

/** Two wide rows, and a row of three tiles below them, as in the main menu. */
const MENU = [
  box(0, 0, 300),
  box(0, 50, 300),
  box(0, 100, 96),
  box(102, 100, 96),
  box(204, 100, 96),
];

test.each([
  ["ArrowDown", 0, 1],
  ["ArrowUp", 1, 0],
  ["ArrowDown", 1, 3],
  ["ArrowUp", 2, 1],
  ["ArrowRight", 2, 3],
  ["ArrowLeft", 4, 3],
])("%s leads from %i to %i", (code, from, to) => {
  expect(neighbourOf(MENU, from, code)).toBe(to);
});

test("the edge of the menu is its end", () => {
  expect(neighbourOf(MENU, 0, "ArrowUp")).toBe(0);
  expect(neighbourOf(MENU, 4, "ArrowRight")).toBe(4);
  expect(neighbourOf(MENU, 3, "ArrowDown")).toBe(3);
});
