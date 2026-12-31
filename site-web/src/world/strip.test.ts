import { describe, expect, it } from "vitest";

import { piecesOf, Reach } from "./strip";

const WIDE = 12;
const WIDTH = 10;

/** What is seen at the last of SHIFTS, and how many columns were painted on the way. */
function follow(shifts: readonly number[]) {
  const ring = new Map<number, number>();
  const reach = new Reach(WIDE);
  let painted = 0;

  for (const shift of shifts) {
    const { from, to } = reach.extend(shift, shift + WIDTH);

    for (const piece of piecesOf(from, to, WIDE)) {
      for (let at = piece.from; at < piece.to; at += 1) {
        ring.set(at - piece.base, at);
        painted += 1;
      }
    }
  }

  const last = shifts.at(-1)!;

  const seen = piecesOf(last, last + WIDTH, WIDE).flatMap(({ from, to, base }) =>
    Array.from({ length: to - from }, (_, index) => ring.get(from + index - base)),
  );

  return { seen, painted };
}

const columnsFrom = (first: number) => Array.from({ length: WIDTH }, (_, index) => first + index);

describe("a strip", () => {
  it.each([
    ["slowly", [0, 1, 2, 3]],
    ["around the ring", [0, 3, 9, 14, 20, 27, 31]],
    ["with a leap ahead", [0, 4, 500]],
    ["with a small step back", [40, 43, 41, 42]],
    ["with a large step back", [40, 43, 7]],
    ["back and forth across the edge", [22, 25, 23, 26, 24, 30, 28]],
  ])("shows the right columns after it moved %s", (_, shifts) => {
    expect(follow(shifts).seen).toEqual(columnsFrom(shifts.at(-1)!));
  });

  it("paints only what comes into sight", () => {
    expect(follow([0, 1, 2, 3]).painted).toBe(WIDTH + 3);
    expect(follow([40, 42, 41, 42]).painted).toBe(WIDTH + 2);
  });

  it("paints all of it again once it was forgotten", () => {
    const reach = new Reach(WIDE);

    reach.extend(5, 5 + WIDTH);
    reach.forget();

    expect(reach.extend(6, 6 + WIDTH)).toEqual({ from: 6, to: 6 + WIDTH });
  });
});
