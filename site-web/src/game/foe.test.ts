import { describe, expect, it } from "vitest";

import type { View } from "../world/view";
import { BODIES, DRIFTS, isAttack, type Hazard, liftOf } from "./bodies";
import { type Boss, BOSSES } from "./bosses";
import type { Obstacle } from "./course";
import { Foe } from "./foe";
import { Hatching } from "./hatching";
import { Run, TICK } from "./run";
import type { Sprites } from "./sprites";

const SCREENS = [430, 700];
const FROM = 1_500;

/** A boss moves no further than this between two pictures, in units. */
const SMOOTH = 7.1;

/** Lets BOSS throw HAZARD on a screen of WIDTH units, and tells what one sees of it. */
function watch(boss: Boss, hazard: Hazard, width: number, { slow = false, calm = false } = {}) {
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

  const warnings: number[] = [];
  const moves: { ahead: number; up: number }[] = [];

  for (let time = 0; thing.x > run.x; time += TICK * 2) {
    run.step({ jump: false, duck: false });
    run.step({ jump: false, duck: false });
    foe.follow(run, TICK * 2, calm);
    moves.push({ ...foe.stir });

    const across = thing.x - run.x;
    const arrival = foe.arrival(thing, across, run, place);

    if (foe.isWarning) warnings.push(time);
    if (!arrival || arrival.part === 0) continue;

    seen.push({ across, above: arrival.above + liftOf(hazard, across), time });
  }

  return { seen, warnings, moves, run, foe };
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
        const { seen, warnings } = watch(boss, hazard, 430, { slow });
        const wait = seen[0]!.time - warnings[0]!;

        expect(wait, `${hazard} ${slow}`).toBeGreaterThan(0.4);
        expect(wait, `${hazard} ${slow}`).toBeLessThan(slow ? 0.8 : 0.5);

        // It glows until the thing is there, and not only for a while.
        expect(seen[0]!.time - warnings.at(-1)!, `${hazard} ${slow}`).toBeLessThan(0.1);
      }
    }
  });

  it("moves without a leap, and not at all with less motion", () => {
    for (const [boss, hazard] of throws) {
      const { moves } = watch(boss, hazard, 430);

      for (const [index, { ahead, up }] of moves.slice(1).entries()) {
        expect(Math.abs(ahead - moves[index]!.ahead), hazard).toBeLessThan(SMOOTH);
        expect(Math.abs(up - moves[index]!.up), hazard).toBeLessThan(SMOOTH);
      }

      const still = watch(boss, hazard, 430, { calm: true });

      expect(still.moves.every(({ ahead, up }) => ahead === 0 && up === 0)).toBe(true);
    }
  });

  it("lets a fish leap from the ground, however wide the screen is", () => {
    for (const width of SCREENS) {
      expect(watch("spino", "fish", width).seen[0]!.above, `${width}`).toBeLessThan(16);
    }
  });

  it("ends one move gently when it begins another one", () => {
    const { foe, run } = watch("rex", "roar", 430);

    foe.act("attack");
    for (let tick = 0; tick < 50; tick += 1) {
      run.step({ jump: false, duck: false });
      run.step({ jump: false, duck: false });
      if (tick === 38) foe.act("rage");

      const before = { ...foe.stir };

      foe.follow(run, TICK * 2, false);
      expect(Math.abs(foe.stir.ahead - before.ahead)).toBeLessThan(SMOOTH);
      expect(Math.abs(foe.stir.up - before.up)).toBeLessThan(SMOOTH);
    }
  });

  it("stands still and warns of nothing while Pyro hatches", () => {
    const { foe, run } = watch("rex", "roar", 430);

    foe.act("rage");
    run.hatching = new Hatching(0);
    for (let tick = 0; tick < 30; tick += 1) foe.follow(run, TICK * 2, false);

    expect(foe.isWarning).toBe(false);
    expect(foe.stir).toEqual({ ahead: 0, up: 0 });
  });

  it("throws nothing faster than one can see it", () => {
    for (const drift of Object.values(DRIFTS)) expect(drift).toBeLessThanOrEqual(130);

    expect(Object.keys(BODIES).filter(isAttack)).toHaveLength(14);
  });
});
