import { expect, test } from "vitest";
import { Turns } from "./turns";

/** How long a step takes, during which the page takes no other. */
const STEP = 900;

/** The steps of a page that hears of DELTAS, one every 16 milliseconds unless GAP says so. */
function steps(deltas: readonly number[], gap = 16) {
  const turns = new Turns();
  const taken: number[] = [];

  let free = 0;

  deltas.forEach((by, index) => {
    const time = index * gap;
    const step = turns.read(by, time);

    if (step === 0 || time < free) return;

    taken.push(step);
    turns.spend();
    free = time + STEP;
  });

  return taken;
}

/** A swipe on a trackpad: it starts slowly, and fades long after the fingers left. */
const swipe = [1, 1, 2, 5, 12, 26, 48, 70];
const fading = Array.from({ length: 90 }, (_, index) => Math.round(70 * 0.95 ** index));

test("a swipe that begins with the smallest movement is one step", () => {
  expect(steps([...swipe, ...fading])).toEqual([1]);
  expect(steps([...swipe, ...fading].map((by) => -by))).toEqual([-1]);
});

test("the next swipe counts while the last one still fades", () => {
  expect(steps([...swipe, ...fading, ...swipe, ...fading, ...swipe, ...fading])).toEqual([1, 1, 1]);
});

test("a way back counts at once", () => {
  expect(steps([...swipe, ...fading, ...swipe.map((by) => -by)])).toEqual([1, -1]);
});

test("a wheel takes one step for a short turn, and goes on while it turns", () => {
  expect(steps([120, 120, 120, 120], 60)).toEqual([1]);
  expect(
    steps(
      Array.from({ length: 40 }, () => 120),
      60,
    ),
  ).toEqual([1, 1, 1]);
});

test("a touch of the wheel is no step", () => {
  expect(steps([1, -1, 2, -1])).toEqual([]);
});
