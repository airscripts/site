import { describe, expect, it } from "vitest";

import { BODIES, DRIFTS, gapBetween, isOverhead, LEGS, POSES, widthOf } from "./bodies";
import { Course, type Obstacle, speedAt } from "./course";
import { HAPPENINGS } from "./happenings";
import { dayOf, seedOf } from "./random";
import { type Event, type Input, Run, TICK } from "./run";
import { emptyKit } from "./shop";
import { LAP, zoneAt, ZONES } from "./zones";

const REST: Input = { jump: false, duck: false };

/** Somebody who sees well, reacts at once, and never tries to glide. */
function plan(run: Run): Input {
  const [ahead, after] = run.things
    .filter((thing): thing is Obstacle => thing.kind === "hazard")
    .filter(
      ({ x, hazard }) => x + widthOf(hazard) / 2 > run.x + (isOverhead(hazard) ? -30 : LEGS[0]),
    )
    .sort((one, other) => one.x - other.x);

  if (!ahead) return REST;

  const secondsTo = ({ x, hazard }: Obstacle, front: number) =>
    (x - widthOf(hazard) / 2 - front - run.x) / (run.speed + (DRIFTS[hazard] ?? 0));

  if (isOverhead(ahead.hazard)) return { jump: false, duck: secondsTo(ahead, 50) < 0.12 };

  const until = secondsTo(ahead, LEGS[1]);
  const across = (widthOf(ahead.hazard) + 34) / (run.speed + (DRIFTS[ahead.hazard] ?? 0));
  const air = run.happening === "moon" ? 0.5 : 0.3;
  const lead = Math.max(0.09, air - across / 2);

  // Down again at once when the next one follows closely.
  const isPast = ahead.x + widthOf(ahead.hazard) / 2 < run.x + 20;
  const isHurried = after !== undefined && isOverhead(after.hazard) && secondsTo(after, 50) < 0.35;

  if (!run.grounded && isPast && isHurried) return { jump: false, duck: true };

  return { jump: run.grounded ? until < lead : run.rise > 0, duck: false };
}

function play(run: Run, meters: number, think: (run: Run) => Input): Event[] {
  const events: Event[] = [];

  while (!run.over && run.meters < meters) events.push(...run.step(think(run)));

  return events;
}

/** Runs until something of KIND is in the way, with the rest taken off it. */
function alone(hazard: Obstacle["hazard"], at = 300): Run {
  const run = new Run(1);

  run.step(REST);

  run.things = [{ kind: "hazard", hazard, x: at }];

  return run;
}

describe("a course", () => {
  it("is the same for the same seed, and another one for another", () => {
    const things = (seed: number) => new Course(seed).until(20_000);

    const ways = things(7).filter(({ x, kind }) => kind === "hazard" && x < 1500);

    // Written out, because a course that changes takes the records of the day with it.
    expect(ways.map(({ x }) => Math.round(x))).toEqual([520, 948, 1443]);
    expect(things(7)).not.toEqual(things(8));
  });

  it("does not depend on how often the game asks for more", () => {
    const course = new Course(3);
    const pieces = [];

    for (let x = 0; x <= 20_000; x += 37) pieces.push(...course.until(x));

    expect(pieces).toEqual(new Course(3).until(19_980));
  });

  it("can always be passed", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const run = new Run(seed);
      const events = play(run, 5000, plan);

      expect(run.over, `seed ${seed}, ${run.meters} m, ${JSON.stringify(events.at(-1))}`).toBe(
        false,
      );
    }
  });

  it("gets faster, and only up to a limit", () => {
    expect(speedAt(500)).toBeGreaterThan(speedAt(100));
    expect(speedAt(9000)).toBe(speedAt(5000));
  });

  it("gives the same day the same course", () => {
    expect(dayOf(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(seedOf("2026-01-05")).toBe(seedOf("2026-01-05"));
    expect(seedOf("2026-12-30")).toBe(1_311_144_343);
    expect(seedOf("2026-01-05")).not.toBe(seedOf("2026-01-06"));
  });
});

describe("a run", () => {
  it("ends at the first thing that Pyro runs into", () => {
    const run = alone("rock");
    const events = play(run, 100, () => REST);

    expect(run.over).toBe(true);
    expect(events.at(-1)).toEqual({ kind: "end", hazard: "rock" });
    expect(run.step(REST)).toEqual([]);
  });

  it("ends at a ptero that touches Pyro's head, and not at one that Pyro ducks under", () => {
    for (const hazard of ["high", "swift"] as const) {
      const upright = alone(hazard);
      const low = alone(hazard);

      play(upright, 20, () => REST);
      play(low, 20, () => ({ jump: false, duck: true }));

      expect([upright.over, low.over], hazard).toEqual([true, false]);
    }
  });

  it("ends when Pyro jumps into a ptero", () => {
    const run = alone("high", 150);

    play(run, 20, () => ({ jump: true, duck: false }));

    expect(run.over).toBe(true);
  });

  it("ends at the crown of a fern that the feet have cleared at its trunk", () => {
    const [trunk, crown] = BODIES.fern;
    const at = (height: number) => gapBetween(POSES.flying, height, BODIES.fern, 0)!;

    expect(crown![3]).toBeGreaterThan(trunk![3]);
    expect([at(trunk![3]) < 0, at(crown![3]) > 0]).toEqual([true, true]);
  });

  it("begins with what was bought, and only once gets up again", () => {
    const { levels } = emptyKit();
    const kit = {
      levels: { ...levels, magnet: 2 },
      supplies: { egg: true, start: false, phoenix: true },
    };

    const run = new Run(1, kit);
    const kinds: string[] = [];

    expect(run.secondsOf("magnet")).toBe(13);

    for (let time = 0; time < 40 / TICK && !run.over; time += 1) {
      kinds.push(...run.step(REST).map(({ kind }) => kind));
    }

    expect(kinds.filter((kind) => ["saved", "revived", "end"].includes(kind))).toEqual([
      "saved",
      "revived",
      "end",
    ]);
  });

  it("comes through every zone in turn, and begins again", () => {
    const run = new Run(3);
    const zones = play(run, LAP + 10, plan).flatMap((event) =>
      event.kind === "zone" ? [event.zone] : [],
    );

    expect(zones).toEqual([...ZONES.slice(1).map(({ name }) => name), "meadow"]);
    expect([run.lap, zoneAt(LAP + 400).name]).toEqual([1, "jungle"]);
  });

  it("gives feathers for a guest", () => {
    const run = new Run(1);

    run.step(REST);
    run.things = [{ kind: "guest", guest: "chicken", x: 60, above: 12 }];
    play(run, 5, () => REST);

    expect([run.feathers, run.met.has("chicken")]).toEqual([100, true]);
  });

  it("jumps higher the longer one holds, and glides after a second press", () => {
    const highest = (think: (tick: number) => boolean) => {
      const run = new Run(1);

      let top = 0;
      let ticks = 0;

      do {
        run.step({ jump: think(ticks), duck: false });
        top = Math.max(top, run.height);
        ticks += 1;
      } while (!run.grounded);

      return { top, seconds: ticks * TICK };
    };

    const tap = highest((tick) => tick < 3);
    const hold = highest(() => true);
    const glide = highest((tick) => tick < 40 || tick > 45);

    expect(hold.top).toBeGreaterThan(tap.top * 1.5);
    expect(glide.seconds).toBeGreaterThan(hold.seconds + 0.4);
  });

  it("jumps while a late finger still ducks", () => {
    const run = new Run(1);

    for (let tick = 0; tick < 20; tick += 1) run.step({ jump: false, duck: true });
    expect(run.ducking).toBe(true);

    run.step({ jump: true, duck: true });
    for (let tick = 0; tick < 10; tick += 1) run.step({ jump: true, duck: true });
    expect(run.height).toBeGreaterThan(20);

    // A new press means it again.
    run.step({ jump: true, duck: false });
    run.step({ jump: true, duck: true });
    expect(run.rise).toBeLessThan(-800);
  });

  it("forgives one hit with the egg", () => {
    const run = alone("rock");

    run.powers.set("egg", Infinity);

    const events = play(run, 25, () => REST);

    expect(run.over).toBe(false);
    expect(run.powers.has("egg")).toBe(false);
    expect(events).toContainEqual({ kind: "saved" });
  });

  it("breaks through things in a dash, and spares Pyro right after it", () => {
    const run = alone("rock");

    run.powers.set("dash", 3);
    play(run, 25, () => REST);

    expect([run.over, run.smashed]).toEqual([false, 1]);

    const late = alone("rock", 60);

    late.powers.set("dash", TICK / 2);
    play(late, 5, () => REST);

    expect(late.over).toBe(false);
  });

  it("raises the multiplier with a combo, doubles it with the power, and lets it end", () => {
    const run = new Run(1);
    const line = Array.from({ length: 12 }, (_, step) => step);

    run.step(REST);
    run.things = line.map((step) => ({ kind: "feather", x: 60 + step * 10, above: 20 }));
    play(run, 10, () => REST);

    expect([run.feathers, run.multiplier]).toEqual([12, 3]);

    run.powers.set("double", 1);
    expect(run.multiplier).toBe(6);

    run.things = [];
    for (let tick = 0; tick < 4 / TICK; tick += 1) {
      run.step(REST);
      run.things = [];
    }

    expect(run.multiplier).toBe(1);
  });

  it("pulls feathers in with the magnet", () => {
    const reached = (magnet: boolean) => {
      const run = new Run(1);

      run.step(REST);
      run.things = [{ kind: "feather", x: 200, above: 110 }];
      if (magnet) run.powers.set("magnet", 9);
      play(run, 14, () => REST);

      return run.feathers;
    };

    expect([reached(false), reached(true)]).toEqual([0, 1]);
  });

  it("meets every kind of event before one comes again, and gets through them", () => {
    const run = new Run(5);
    const kinds = play(run, 4_000, plan).flatMap((event) =>
      event.kind === "spell" ? [event.spell] : [],
    );

    expect(kinds.slice(0, 6).sort()).toEqual(Object.keys(HAPPENINGS).sort());
    expect(run.survived.size).toBe(6);
  });
});
