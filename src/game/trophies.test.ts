import { describe, expect, it } from "vitest";

import { achievements } from "./achievements";
import { TIERS } from "./trophies";

describe("the trophies", () => {
  it("are all different", () => {
    const looks = achievements.map(({ trophy }) => JSON.stringify(trophy.sign));

    expect(looks.filter((look, index) => looks.indexOf(look) !== index)).toEqual([]);
  });

  it("come in every metal, and only the last one is for everything", () => {
    for (const tier of Object.keys(TIERS)) {
      expect(achievements.filter(({ trophy }) => trophy.tier === tier).length).toBeGreaterThan(5);
    }

    expect(achievements.at(-1)!.id).toBe("everything");
  });
});
