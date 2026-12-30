import { describe, expect, it } from "vitest";

import { pitch, TUNES } from "./tunes";
import { ZONES } from "./zones";

describe("the tunes", () => {
  it.each(ZONES.map(({ name }) => [name, TUNES[name]] as const))(
    "of the %s fill eight bars with what one can hear",
    (_, tune) => {
      const isStep = /^(\d+|\.|-)$/;
      const bars = [...tune.lead, tune.bass].map((bar) => bar.split(" "));

      expect([tune.lead.length, tune.chords.length]).toEqual([8, 8]);
      expect(tune.drums).toMatch(/^[ks.]( [ks.]){7}$/);

      for (const bar of bars) {
        expect(bar).toHaveLength(8);
        expect(bar.every((step) => isStep.test(step))).toBe(true);
        expect(bar[0]).not.toBe("-");
      }

      const notes = tune.lead.join(" ").match(/\d+/g)!.map(Number);

      expect(pitch(tune, Math.max(...notes), 2)).toBeLessThan(6_000);
      expect(pitch(tune, 0, -2)).toBeGreaterThan(40);
    },
  );

  it("go up by an octave every seven steps", () => {
    expect(pitch(TUNES.meadow, 7)).toBeCloseTo(pitch(TUNES.meadow, 0) * 2);
    expect(pitch(TUNES.meadow, 5)).toBeCloseTo(440);
  });
});
