import { describe, expect, it } from "vitest";

import { achievements, isLast } from "./achievements";
import { TIERS } from "./trophies";

describe("the trophies", () => {
  it("are all different", () => {
    const looks = achievements.map(({ trophy }) => JSON.stringify(trophy.sign));

    expect(looks.filter((look, index) => looks.indexOf(look) !== index)).toEqual([]);
  });

  it("come in three metals, and in a fourth for whoever has all the others", () => {
    const count = (tier: string) =>
      achievements.filter(({ trophy }) => trophy.tier === tier).length;
    const [platinum, ...rest] = Object.keys(TIERS).reverse();

    for (const tier of rest) expect(count(tier)).toBeGreaterThan(5);

    expect(count(platinum!)).toBe(1);
    expect(isLast(achievements.at(-1)!)).toBe(true);
  });
});
