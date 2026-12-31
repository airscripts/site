import { describe, expect, it } from "vitest";

import { heightSeen, JUMP_FRAMES, jumpFrame, jumpPose, LOADS, weightAt } from "./moves";

describe("a jump", () => {
  const poses = Array.from({ length: JUMP_FRAMES }, (_, frame) => jumpPose(frame));

  it("goes from one picture to the next without a leap", () => {
    for (let frame = 1; frame < JUMP_FRAMES; frame += 1) {
      const [one, other] = [poses[frame - 1]!, poses[frame]!];

      expect(Math.abs(one.flap! - other.flap!), `wings ${frame}`).toBeLessThan(0.2);

      for (const leg of [0, 1] as const) {
        const [before, after] = [one.feet![leg], other.feet![leg]];
        const way = Math.hypot(after.ahead - before.ahead, after.up - before.up);

        expect(way, `foot ${leg} at ${frame}`).toBeLessThan(7);
      }
    }
  });

  it("begins with the legs behind, and ends with them ahead", () => {
    const [first, last] = [poses[0]!, poses.at(-1)!];

    expect(Math.max(...first.feet!.map(({ ahead }) => ahead))).toBeLessThan(0);
    expect(Math.min(...last.feet!.map(({ ahead }) => ahead))).toBeGreaterThan(0);
    expect([jumpFrame(1), jumpFrame(-1), jumpFrame(-9)]).toEqual([
      0,
      JUMP_FRAMES - 1,
      JUMP_FRAMES - 1,
    ]);
  });

  it("is seen where the rules have it, once the legs have pushed off", () => {
    expect(heightSeen(LOADS * 0.4)).toBe(0);
    expect(heightSeen(0.13)).toBe(1);
  });

  it("ends in the knees, which are straight again before one turn of the legs", () => {
    expect(weightAt(0.1)).toBeGreaterThan(0.5);
    expect(weightAt(0.5)).toBe(0);
  });
});
