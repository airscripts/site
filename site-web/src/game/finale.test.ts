import { describe, expect, it } from "vitest";

import { captionAt, CAPTIONS, ENDS, HATCHES, isHatched, laidAt, STIRS } from "./finale";

describe("the end of the story", () => {
  it("lays the egg into the nest before it moves, and hatches it before the end", () => {
    expect(laidAt(0)).toBe(0);
    expect(laidAt(STIRS)).toBe(1);
    expect(isHatched(HATCHES - 0.01)).toBe(false);
    expect(isHatched(HATCHES)).toBe(true);
    expect(ENDS).toBeGreaterThan(HATCHES + 4);
  });

  it("says each part as it happens, the last one until the end", () => {
    expect([0, STIRS - 0.01, STIRS, HATCHES - 0.01, HATCHES, ENDS].map(captionAt)).toEqual(
      [0, 0, 1, 1, 2, 2].map((part) => CAPTIONS[part]),
    );
  });
});
