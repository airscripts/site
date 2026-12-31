import { expect, it } from "vitest";

import { Lava } from "./lava";
import { Run, TICK } from "./run";

const REST = { jump: false, duck: false };
const STAND = 80;

it("comes over whoever lost, and is far behind again when the next run begins", () => {
  const lava = new Lava();
  const lost = new Run(1);

  lost.step(REST);
  lost.things = [{ kind: "hazard", hazard: "rock", x: 60 }];
  while (!lost.over) lost.step(REST);
  for (let second = 0; second < 4; second += 1) lava.follow(lost, 1, STAND);

  expect(lava.front).toBeGreaterThan(STAND);

  lava.follow(new Run(2), TICK, STAND);
  expect(lava.front).toBeLessThan(0);
});

it("reaches the egg just when its time is up", () => {
  const lava = new Lava();
  const run = new Run(1, {
    levels: { magnet: 0, slow: 0, double: 0, dash: 0, luck: 0, ride: 0, rex: 0, gold: 0 },
    supplies: { egg: false, start: false, phoenix: true },
  } as unknown as ConstructorParameters<typeof Run>[1]);

  run.step(REST);
  run.things = [{ kind: "hazard", hazard: "rock", x: 60 }];
  while (!run.hatching) run.step(REST);

  lava.follow(run, TICK, STAND);
  const early = lava.front;

  while (run.hatching && !run.over && run.hatching.left > 0.05) run.step(REST);
  lava.follow(run, TICK, STAND);

  expect(early).toBeLessThan(STAND / 2);
  expect(lava.front).toBeGreaterThan(STAND - 30);
});
