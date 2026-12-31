import { describe, expect, it } from "vitest";

import type { View } from "../world/view";
import { BODIES, DRIFTS, isAttack, type Hazard, liftOf } from "./bodies";
import { type Boss, BOSSES } from "./bosses";
import type { Obstacle } from "./course";
import { Foe } from "./foe";
import { Run, TICK } from "./run";
import type { Sprites } from "./sprites";

const SCREENS = [430, 700];
const FROM = 1_500;

/** Lets BOSS throw HAZARD on a screen of WIDTH units, and tells what one sees of it. */
function watch(boss: Boss, hazard: Hazard, width: number, slow = false) {
  const run = new Run(1);
  const foe = new Foe({} as Sprites);
  const fight = { boss, from: FROM, to: FROM + 900, health: 9, paths: [] };

  run.x = FROM * 20;

  Object.assign(run, {
    course: { until: () => [], spellIn: () => undefined, fightIn: () => fight },
    mercy: Infinity,
  });

  if (slow) run.powers.set("slow", Infinity);

  const thing: Obstacle = { kind: "hazard", hazard, x: run.x + 1_100, isThrown: true };
  const place = { view: { width } as View, scale: 1, stand: 60 };
  const seen: { across: number; above: number; time: number }[] = [];

  run.things = [thing];

  let warned: number | undefined;

  for (let time = 0; thing.x > run.x; time += TICK * 2) {
    run.step({ jump: false, duck: false });
    run.step({ jump: false, duck: false });
    foe.follow(run, TICK * 2, false);

    const across = thing.x - run.x;
    const arrival = foe.arrival(thing, across, run, place);

    if (foe.isWarning) warned ??= time;
    if (!arrival || arrival.part === 0) continue;

    seen.push({ across, above: arrival.above + liftOf(hazard, across), time });
  }

  return { seen, warned };
}

describe("a boss", () => {
  const throws = (Object.keys(BOSSES) as Boss[]).flatMap((boss) =>
    [...new Set(BOSSES[boss].rounds.flat(2))].map((hazard) => [boss, hazard] as const),
  );

  it.each(throws)("%s shows its %s early enough, and then never lets it leap", (boss, hazard) => {
    for (const width of SCREENS) {
      const { seen } = watch(boss, hazard, width);
      const near = seen.filter(({ across }) => across < 100);

      expect(seen[0]!.across, `${width}`).toBeGreaterThan(200);
      expect(near.length).toBeGreaterThan(0);

      // Near Pyro it is where the rules have it.
      for (const { across, above } of near) expect(above).toBeCloseTo(liftOf(hazard, across));

      for (const [index, { above }] of seen.slice(1).entries()) {
        expect(Math.abs(above - seen[index]!.above), `${width}, ${index}`).toBeLessThan(12);
      }
    }
  });

  it("gives a warning just before something comes out of its mouth, also in Slow Time", () => {
    for (const [boss, hazard] of throws) {
      if (
        !isAttack(hazard) ||
        !["snowball", "frost", "bomb", "fireball", "roar"].includes(hazard)
      ) {
        continue;
      }

      for (const slow of [false, true]) {
        const { seen, warned } = watch(boss, hazard, 430, slow);
        const wait = seen[0]!.time - warned!;

        expect(wait, `${hazard} ${slow}`).toBeGreaterThan(0.4);
        expect(wait, `${hazard} ${slow}`).toBeLessThan(slow ? 0.8 : 0.5);
      }
    }
  });

  it("throws nothing faster than one can see it", () => {
    for (const drift of Object.values(DRIFTS)) expect(drift).toBeLessThanOrEqual(130);

    expect(Object.keys(BODIES).filter(isAttack)).toHaveLength(14);
  });
});
