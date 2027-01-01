import { describe, expect, it } from "vitest";

import { services } from "../data/services";
import { rock } from "./rocks";
import type { Shape } from "./shapes";
import { SIGNS } from "./signs";
import { CENTER, FEET } from "./sprite";

/** Half the width and the whole height of the picture that a sign has to fit in, in units. */
const HALF = 15;
const HIGH = 31;

const covers = (shape: Shape, x: number, y: number) => shape.contains(x, y);

describe("signs", () => {
  it("fit in their picture, so that none is cut off", () => {
    for (const [name, parts] of Object.entries(SIGNS)) {
      for (const { shape } of parts.filter((part) => !("within" in part && part.within))) {
        for (let along = -40; along <= 40; along += 0.5) {
          const isOut =
            covers(shape, CENTER - HALF - 0.5, FEET + along) ||
            covers(shape, CENTER + HALF + 0.5, FEET + along) ||
            covers(shape, CENTER + along, FEET - HIGH - 0.5);

          expect(isOut, name).toBe(false);
        }
      }
    }
  });

  it("are different for each service", () => {
    expect(new Set(services.map(({ sign }) => sign)).size).toBe(services.length);
  });
});

describe("rocks", () => {
  it("lie on the ground, whatever their edges are", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { shape } = rock(20, 12, seed)[0]!;

      expect(covers(shape, CENTER, FEET - 1)).toBe(true);
      expect(covers(shape, CENTER, FEET + 0.5)).toBe(false);
    }
  });
});
