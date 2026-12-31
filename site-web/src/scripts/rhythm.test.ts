import { describe, expect, it } from "vitest";

import { Rhythm } from "./rhythm";

/** Lets a screen refresh COUNT times every GAP milliseconds, and counts the pictures. */
function play(rhythm: Rhythm, gap: number, cost: number, count = 600, from = 0) {
  let pictures = 0;

  for (let index = 0; index < count; index += 1) {
    if (!rhythm.isDue(from + index * gap)) continue;

    pictures += 1;
    rhythm.took(cost);
  }

  return pictures;
}

describe("the rhythm of the pictures", () => {
  it.each([
    ["60", 1000 / 60],
    ["90", 1000 / 90],
    ["120", 1000 / 120],
  ])("gives every refresh of a screen with %s Hz a picture when they are cheap", (_, gap) => {
    expect(play(new Rhythm(), gap, 2)).toBe(600);
  });

  it("slows down evenly when pictures take too long, and settles", () => {
    const rhythm = new Rhythm();

    play(rhythm, 1000 / 60, 14);

    const { every } = rhythm;

    expect(every).toBe(2);
    expect(play(rhythm, 1000 / 60, 14, 600, 10000)).toBe(300);
    expect(rhythm.every).toBe(every);
  });

  it.each([
    [120, 6, 60],
    [120, 12, 30],
    [120, 500, 30],
    [60, 500, 30],
    [90, 500, 45],
    [30, 500, 30],
  ])("on %d Hz, with pictures of %d ms, shows %d in a second", (hertz, cost, pictures) => {
    const rhythm = new Rhythm();

    play(rhythm, 1000 / hertz, cost);

    expect(hertz / rhythm.every).toBe(pictures);
  });

  it("does not take a machine that is late for a slow screen", () => {
    const rhythm = new Rhythm();
    let now = 0;

    play(rhythm, 1000 / 60, 2);

    for (let index = 0; index < 600; index += 1) {
      // A picture takes longer than a refresh, so the next one comes late.
      now += rhythm.isDue(20000 + now) ? 24 : 1000 / 60;
      rhythm.took(18);
    }

    expect(rhythm.every).toBe(2);
  });

  it("follows a window that moves to a slower screen", () => {
    const rhythm = new Rhythm();

    play(rhythm, 1000 / 120, 2);
    play(rhythm, 1000 / 60, 7, 600, 10000);

    expect(rhythm.every).toBe(1);
  });

  it("speeds up again once pictures are cheap", () => {
    const rhythm = new Rhythm();

    play(rhythm, 1000 / 60, 25);
    play(rhythm, 1000 / 60, 1, 600, 10000);

    expect(rhythm.every).toBe(1);
  });

  it("is not thrown off by one slow picture", () => {
    const rhythm = new Rhythm();

    play(rhythm, 1000 / 60, 2);
    rhythm.took(50);

    expect(rhythm.every).toBe(1);
  });
});
