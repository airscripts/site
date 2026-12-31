import { expect, it } from "vitest";

import { STAGES } from "./growth";
import { raptorName } from "./subjects";

it("never takes the picture of one stage for another", () => {
  // As large as they are seen: a young Pyro is stout, which makes two stages nearly equal.
  const names = STAGES.map(({ age, size }) => {
    return raptorName("run 0 0", { age }, "dawn", size * (1.2 - 0.2 * age));
  });

  expect(new Set(names).size).toBe(STAGES.length);
});
