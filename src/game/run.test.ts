import { describe, expect, it } from "vitest";

import { Course, METER, type Obstacle, SIZES, speedAt } from "./course";
import { dayOf, seedOf } from "./random";
import { type Event, type Input, Run, TICK } from "./run";

const REST: Input = { jump: false, duck: false };

/** Somebody who sees well, takes a quarter of a second for nothing, and never tries to glide. */
function plan(run: Run): Input {
  const ahead = run.things
    .filter((thing): thing is Obstacle => thing.kind === "hazard")
    .filter(({ x, width }) => x + width / 2 > run.x - 11)
    .sort((one, other) => one.x - other.x)[0];

  if (!ahead) return REST;

  const until = (ahead.x - ahead.width / 2 - 15 - run.x) / run.speed;

  if (ahead.hazard === "high") return { jump: false, duck: until < 0.2 };

  const across = (ahead.width + 26) / run.speed;
  const lead = 0.3 - across / 2;

  return { jump: run.grounded ? until < Math.max(0.07, lead) : run.rise > 0, duck: false };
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

  run.things = [{ kind: "hazard", hazard, x: at, ...SIZES[hazard] }];

  return run;
}

describe("a course", () => {
  it("is the same for the same seed, and another one for another", () => {
    const things = (seed: number) => new Course(seed).until(20_000);

    const ways = things(7).filter(({ x, kind }) => kind === "hazard" && x < 1500);

    // Written out, because a course that changes takes the records of the day with it.
    expect(ways.map(({ x }) => Math.round(x))).toEqual([520, 857, 1282]);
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

  it("lets Pyro duck under what flies high, and not walk into it", () => {
    const upright = alone("high");
    const low = alone("high");

    play(upright, 20, () => REST);
    play(low, 20, () => ({ jump: false, duck: true }));

    expect([upright.over, low.over]).toEqual([true, false]);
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

  it("counts an eruption once Pyro is through it", () => {
    const run = new Run(5);
    const kinds = play(run, 1000, plan).map(({ kind }) => kind);

    expect(kinds.filter((kind) => kind === "eruption")).toHaveLength(1);
    expect(run.eruptions).toBe(1);
    expect(run.x).toBeGreaterThan(960 * METER);
  });
});
