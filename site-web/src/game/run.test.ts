import { describe, expect, it } from "vitest";

import {
  BODIES,
  DRIFTS,
  gapBetween,
  type Hazard,
  isLobbed,
  isOverhead,
  isTall,
  LEGS,
  liftOf,
  POSES,
  widthOf,
} from "./bodies";
import { type Boss, BOSSES, HEALTH, healthOf, planFight, SPOILS } from "./bosses";
import { Course, type Obstacle, type Power, type Thing } from "./course";
import { along, FIGURE_COUNT, figureAt } from "./figures";
import { KEEPSAKE_NAMES, KEEPSAKES } from "./keepsakes";
import { CHAPTERS } from "./saga";
import { STAGES } from "./growth";
import { HAPPENINGS } from "./happenings";
import { feathersFor, Hatching } from "./hatching";
import { breath, METER, speedAt } from "./pace";
import { dayOf, seedOf } from "./random";
import { type Event, GOLD_WORTH, type Input, Run, TICK } from "./run";
import { emptyKit } from "./shop";
import { ENDLESS, zoneAt, ZONES } from "./zones";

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

  // Down, and down it stays until that one has passed.
  if (isLobbed(ahead.hazard)) return { jump: false, duck: !run.grounded };

  const until = secondsTo(ahead, LEGS[1]);
  const across = (widthOf(ahead.hazard) + 34) / (run.speed + (DRIFTS[ahead.hazard] ?? 0));
  const air = run.happening === "moon" ? 0.5 : 0.3;
  const lead = Math.max(0.09, air - across / 2);

  // Down again at once when the next one follows closely.
  const isPast = ahead.x + widthOf(ahead.hazard) / 2 < run.x + 20;
  const isHurried =
    after !== undefined &&
    ((isOverhead(after.hazard) && secondsTo(after, 50) < 0.35) ||
      (isLobbed(after.hazard) && secondsTo(after, 50) < 0.5));

  if (!run.grounded && isPast && isHurried) return { jump: false, duck: true };

  return { jump: run.grounded ? until < lead : run.rise > 0, duck: false };
}

/** The same one, who also jumps for embers while nothing else is near. */
function hunt(run: Run): Input {
  const input = plan(run);
  const isNear = ({ kind, x }: Thing) =>
    kind === "hazard" && x > run.x - 90 && x < run.x + run.speed * 0.8 + 50;

  if (run.things.some(isNear)) return input;

  const ember = run.things.find(
    (thing) => thing.kind === "ember" && thing.above > 70 && thing.x > run.x - 10,
  );

  if (!ember || ember.kind !== "ember") return input;

  const isHigh = ember.above > 110;

  if (run.grounded) {
    return { jump: (ember.x - run.x - 10) / run.speed < (isHigh ? 0.42 : 0.3), duck: false };
  }

  // Letting go for a moment at the top makes the next press a flap.
  return { jump: run.rise > 60 || (isHigh && run.rise < 30), duck: false };
}

function play(run: Run, meters: number, think: (run: Run) => Input): Event[] {
  const events: Event[] = [];

  while (!run.over && run.meters < meters) events.push(...run.step(think(run)));

  return events;
}

/** The meter at which Pyro is grown. */
const GROWN = 1_100;

/** Takes everything off the way of RUN, now and later. */
function clear(run: Run) {
  Object.assign(run, {
    course: {
      until: () => [],
      spellIn: () => undefined,
      fightIn: () => undefined,
      road: ENDLESS,
      home: Infinity,
    },
    things: [],
  });

  return run;
}

/** A run in front of HAZARD, with nothing else on the way. */
function alone(hazard: Obstacle["hazard"], at = 300, from = 0): Run {
  const run = clear(new Run(1));

  run.x = from * METER;
  run.step(REST);

  run.things = [{ kind: "hazard", hazard, x: from * METER + at }];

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

  // Sixty whole runs take longer than a usual test may, above all on a slow machine.
  it("can always be passed", { timeout: 30_000 }, () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const run = new Run(seed);
      const events = play(run, 5000, plan);

      expect(run.over, `seed ${seed}, ${run.meters} m, ${JSON.stringify(events.at(-1))}`).toBe(
        false,
      );
    }
  });

  it("lays each line of feathers with the same space between them", () => {
    for (const [height, name] of [
      [(far: number) => 34 + Math.sin(far / 28) * 26, "wave"],
      [(far: number) => 72 - (far / 24) ** 2 * 6, "arc"],
    ] as const) {
      const line = along(9, 26, height);

      for (const [index, { x, above }] of line.slice(1).entries()) {
        const last = line[index]!;
        const space = Math.hypot(x - last.x, above - last.above);

        expect(space, `${name} ${index}`).toBeGreaterThanOrEqual(26);
        expect(space, `${name} ${index}`).toBeLessThan(29.5);
      }
    }
  });

  it("has a boss now and then, each one once before any comes again", () => {
    const course = new Course(5);

    course.until(9_000 * METER);

    const { fights, spells } = course;
    const first = fights.slice(0, Object.keys(BOSSES).length);

    // Written out for the same reason as the first obstacles.
    expect(fights.slice(0, 2).map(({ boss, from }) => [boss, Math.round(from)])).toEqual([
      ["anky", 950],
      ["ptera", 2465],
    ]);
    expect(new Set(first.map(({ boss }) => boss)).size).toBe(first.length);
    expect(fights.slice(0, 4).map(({ health }) => health)).toEqual([9, 11, 13, 13]);

    for (const { from, to } of fights) {
      expect(spells.some((spell) => spell.from < to && spell.to > from)).toBe(false);
    }
  });

  it("always has more embers than it takes to win", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const course = new Course(seed);
      const things = course.until(8_000 * METER);

      for (const { from, to } of course.fights.slice(0, -1)) {
        const embers = things.filter(
          ({ kind, x }) => kind === "ember" && x > from * METER && x < to * METER,
        );

        expect(embers.length, `seed ${seed}, ${from} m`).toBeGreaterThan(HEALTH.most + 2);
      }
    }
  });

  it("lets whoever goes for the embers beat every boss, also as the last one", () => {
    const lost: string[] = [];

    for (const boss of Object.keys(BOSSES) as Boss[]) {
      for (const [from, before] of [
        [1_200, 0],
        [6_000, 5],
      ] as const) {
        const { fight, throws, embers } = planFight(boss, from * METER, before, () => 0.4);
        const run = new Run(3);

        run.x = (from - 1) * METER;

        // Only this fight is on the way.
        Object.assign(run, {
          course: {
            until: () => [],
            spellIn: () => undefined,
            fightIn: () => fight,
            road: ENDLESS,
            home: Infinity,
          },
        });
        run.things = [
          ...throws.map(({ hazard, x }): Thing => ({ kind: "hazard", hazard, x })),
          ...embers.map((ember): Thing => ({ kind: "ember", ...ember })),
        ].sort((one, other) => one.x - other.x);

        play(run, fight.to, hunt);

        const isWon = !run.over && run.victories === 1;

        if (!isWon) lost.push(`${boss} after ${before}, ended by ${run.endedBy}`);
      }
    }

    expect(lost).toEqual([]);
  });

  it("asks for more embers each time, up to a limit", () => {
    expect([0, 1, 2, 3, 9].map(healthOf)).toEqual([9, 11, 13, 13, 13]);
  });

  it("lets a boss come in first, and puts embers where one can reach them", () => {
    const course = new Course(5);
    const things = course.until(9_000 * METER);

    for (const { from } of course.fights) {
      const next = things.find(({ kind, x }) => kind === "hazard" && x > from * METER)!;

      expect(next.x - from * METER).toBeGreaterThan(speedAt(from));
    }

    const isUnder = things.filter(
      (thing) =>
        thing.kind === "ember" &&
        things.some(({ kind, x, ...other }) => {
          const { hazard } = other as Obstacle;

          return kind === "hazard" && x === thing.x && isOverhead(hazard);
        }),
    );

    expect(isUnder.length).toBeGreaterThan(0);
    for (const thing of isUnder) expect(thing).toMatchObject({ above: 16 });
  });

  it("brings from each boss what no other one has", () => {
    const own = (Object.keys(BOSSES) as Boss[]).map((boss) => {
      const others = (Object.keys(BOSSES) as Boss[]).filter((other) => other !== boss);
      const known = new Set(others.flatMap((other) => BOSSES[other].rounds.flat(2)));

      return new Set(BOSSES[boss].rounds.flat(2).filter((hazard) => !known.has(hazard))).size;
    });

    expect(Math.min(...own)).toBeGreaterThanOrEqual(2);
  });

  it("leaves room after the last thing of a fight, before the feathers and the next one", () => {
    for (const boss of Object.keys(BOSSES) as Boss[]) {
      const { throws, end } = planFight(boss, 1_200 * METER, 0, () => 0.4);
      const last = throws.at(-1)!;

      expect(last.x + last.way, boss).toBeLessThanOrEqual(end);
      expect(end - last.x, boss).toBeGreaterThan(speedAt(1_200));
    }
  });

  it("gives more time where one has to land first, or to jump high", () => {
    expect(breath("rock", "boulder")).toBeGreaterThan(breath("high", "boulder"));
    expect(breath("high", "pillar")).toBeGreaterThan(breath("high", "rock"));
    expect(breath("rock", "pillar")).toBeGreaterThan(breath("rock", "rock"));
    expect([isTall("pillar"), isTall("rock"), isTall("high")]).toEqual([true, false, false]);
  });

  it("puts golden feathers where the usual way does not lead, and pink ones where it does", () => {
    const things = Array.from({ length: 20 }, (_, seed) => new Course(seed).until(60_000)).flat();
    const feathers = things.filter((thing) => thing.kind === "feather");
    const gold = feathers.filter(({ isGold }) => isGold);
    const part = gold.length / feathers.length;

    expect(part).toBeGreaterThan(0.2);
    expect(part).toBeLessThan(0.5);

    // High up they need a flap or a jump over a ptero, and low ones lie close to something.
    for (const { x, above } of gold) {
      const isClose = things.some(
        (thing) =>
          thing.kind === "hazard" &&
          Math.abs(thing.x - x) < widthOf(thing.hazard) / 2 + 40 + 12 + 1,
      );

      // In the middle of a ring or a diamond, which one meets only by a jump that nothing asks for.
      const isFramed =
        things.filter(
          (thing) =>
            thing.kind === "feather" &&
            !thing.isGold &&
            Math.hypot(thing.x - x, thing.above - above) < 40,
        ).length >= 8;

      expect(above > 120 || isClose || isFramed, `${x} at ${above}`).toBe(true);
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
      const upright = alone(hazard, 300, GROWN);
      const low = alone(hazard, 300, GROWN);

      play(upright, GROWN + 20, () => REST);
      play(low, GROWN + 20, () => ({ jump: false, duck: true }));

      expect([upright.over, low.over], hazard).toEqual([true, false]);
    }
  });

  it("lets what is thrown in a bow pass over whoever stays down, and hit whoever jumps", () => {
    const lobbed = (Object.keys(BODIES) as Hazard[]).filter(isLobbed);

    expect(lobbed.length).toBeGreaterThan(1);

    for (const hazard of lobbed) {
      const calm = alone(hazard, 400, GROWN);
      const eager = alone(hazard, 400, GROWN);

      play(calm, GROWN + 60, () => REST);

      play(eager, GROWN + 60, ({ things, x, grounded }) => ({
        jump: !grounded || things.some((thing) => thing.x - x < 130),
        duck: false,
      }));

      expect([calm.over, eager.over], hazard).toEqual([false, true]);
    }
  });

  it("lets a fire ball bounce, and be on the ground when they meet", () => {
    const heights = [0, 85, 170, 255, 340].map((across) => Math.round(liftOf("fireball", across)));

    expect(heights).toEqual([0, 40, 56, 40, 0]);
    expect(liftOf("rock", 170)).toBe(0);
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

    for (let time = 0; time < 60 / TICK && !run.over; time += 1) {
      const isEgg = run.hatching !== undefined;

      kinds.push(...run.step({ jump: isEgg, duck: false }).map(({ kind }) => kind));
    }

    expect(kinds.filter((kind) => ["saved", "fallen", "hatched", "end"].includes(kind))).toEqual([
      "saved",
      "fallen",
      "hatched",
      "end",
    ]);
  });

  it("grows up on the way, once for each stage", () => {
    const run = clear(new Run(1));

    const names: string[] = [];
    const sizes = [run.size];

    for (const { from } of STAGES) {
      run.x = from * METER;

      for (const event of run.step(REST)) {
        if (event.kind === "grown") names.push(event.stage.name);
      }

      run.things = [];
      sizes.push(run.size);
    }

    expect(names).toEqual(STAGES.slice(1).map(({ name }) => name));
    expect(sizes).toEqual([...sizes].sort((one, other) => one - other));
    expect(run.growth).toBe(1);
  });

  it("dashes at first with a Head Start", () => {
    const { levels, supplies } = emptyKit();
    const run = new Run(1, { levels, supplies: { ...supplies, start: true } });

    play(run, 200, () => REST);

    expect([run.over, run.smashed > 0]).toEqual([false, true]);
  });

  it("counts what was brought along as a power, and a guest's gift as feathers", () => {
    const { levels, supplies } = emptyKit();

    for (const name of ["egg", "start", "phoenix"] as const) {
      expect(new Run(1, { levels, supplies: { ...supplies, [name]: true } }).taken, name).toBe(1);
    }

    const run = new Run(1);

    run.step(REST);
    run.things = [{ kind: "guest", guest: "golden", x: 60, above: 30 }];
    play(run, 5, () => REST);

    expect(run.bareMeters).toBeLessThan(5);
  });

  it("finds powers sooner with luck", () => {
    const giftsWith = (luck: number) => {
      const things = Array.from({ length: 20 }, (_, seed) => new Course(seed, luck).until(60_000));

      return things.flat().filter(({ kind }) => kind === "gift").length;
    };

    expect(giftsWith(0.36)).toBeGreaterThan(giftsWith(0) * 1.1);
  });

  it("meets some things sooner, because they come closer", () => {
    for (const hazard of ["roller", "swift"] as const) {
      const run = alone(hazard, 300, GROWN);

      play(run, GROWN + 100, () => REST);

      expect(run.over, hazard).toBe(true);
      expect(run.x - GROWN * METER, hazard).toBeLessThan(300 - 50 - 20);
    }
  });

  it("counts a close one once, and only in the air", () => {
    const run = alone("log", 200);
    const kinds: string[] = [];

    while (run.x < 260) {
      run.rise = 0.1;
      run.height = 20;
      kinds.push(...run.step({ jump: true, duck: false }).map(({ kind }) => kind));
    }

    expect([run.over, run.nears]).toEqual([false, 1]);
    expect(kinds.filter((kind) => kind === "near")).toHaveLength(1);
  });

  it("gives more for a golden feather", () => {
    const worth = (isGold: boolean) => {
      const run = clear(new Run(1));

      run.things = [{ kind: "feather", x: 40, above: 30, isGold }];
      play(run, 5, () => REST);

      return run.feathers;
    };

    expect([worth(false), worth(true)]).toEqual([1, GOLD_WORTH]);
  });

  it("knows how long it goes on", () => {
    const run = clear(new Run(1));

    for (let tick = 0; tick < 2 / TICK; tick += 1) run.step(REST);

    expect(run.seconds).toBeCloseTo(2);
  });

  it("never cuts a power short with a new one", () => {
    const run = new Run(1);

    run.step(REST);
    run.powers.set("dash", 14);
    run.things = [{ kind: "gift", power: "dash", x: 40, above: 30 }];
    play(run, 3, () => REST);

    expect(run.taken).toBe(1);
    expect(run.powers.get("dash")).toBeGreaterThan(13);
  });

  it("draws the legs up in the air", () => {
    const { rock } = BODIES;
    const over = (pose: "running" | "flying") => gapBetween(POSES[pose], 15, rock, 0)! < 0;

    expect([over("running"), over("flying")]).toEqual([true, false]);
  });

  /** A run whose egg is warm, right after a fall. */
  const fallen = (behind: Thing[] = []) => {
    const { levels, supplies } = emptyKit();
    const run = new Run(1, { levels, supplies: { ...supplies, phoenix: true } });

    run.step(REST);
    run.things = [{ kind: "hazard", hazard: "rock", x: 60 }, ...behind];
    while (!run.hatching) run.step(REST);

    return run;
  };

  const seconds = (run: Run, most: number, think: (tick: number) => Input) => {
    let tick = 0;

    for (; tick * TICK < most && run.hatching && !run.over; tick += 1) run.step(think(tick));

    return tick * TICK;
  };

  it("lets the egg hatch by tapping, sooner than by holding, and never by waiting", () => {
    const [tapped, held, left] = [fallen(), fallen(), fallen()];
    const x = tapped.x;

    const quick = seconds(tapped, 9, (tick) => ({ jump: tick % 20 < 10, duck: false }));
    const slow = seconds(held, 9, () => ({ jump: true, duck: false }));

    seconds(left, 9, () => REST);

    expect(quick).toBeLessThan(slow - 0.5);
    expect([tapped.hatched, held.hatched, tapped.over, tapped.x]).toEqual([1, 1, false, x]);
    expect(tapped.feathers).toBeGreaterThan(held.feathers);
    expect([left.hatched, left.over, left.endedBy]).toEqual([0, true, "rock"]);
  });

  it("gives whoever hatched a free way, a slower pace, and a moment without hits", () => {
    const run = fallen([{ kind: "hazard", hazard: "rock", x: 260 }]);
    const grown = run.speed;

    seconds(run, 9, () => ({ jump: true, duck: false }));

    const isClose = run.things.some(({ kind, x }) => kind === "hazard" && x < run.x + 400);

    expect([isClose, run.isSpared, run.speed < grown]).toEqual([false, true, true]);
    expect(run.earliest).toBeGreaterThan(0);
  });

  it("keeps the feathers warm when the egg from the shop hatches", () => {
    const { levels, supplies } = emptyKit();
    const run = new Run(1, { levels, supplies: { ...supplies, phoenix: true } });

    run.step(REST);
    run.things = Array.from({ length: 40 }, () => ({ kind: "feather", x: 10, above: 20 }));
    run.step(REST);
    run.things = [{ kind: "hazard", hazard: "rock", x: run.x + 60 }];
    while (!run.hatching) run.step(REST);
    seconds(run, 9, () => ({ jump: true, duck: false }));

    // It was no egg that feathers warmed, so the first of those costs as much as ever.
    expect(run.warmth).toBeCloseTo(40 / 120);
  });

  it("begins small after hatching, and grows up again", () => {
    const run = fallen();

    seconds(run, 9, () => ({ jump: true, duck: false }));
    run.x = GROWN * METER;
    expect([run.growth, run.size < 0.7]).toEqual([0, true]);

    for (let tick = 0; tick < 10 / TICK; tick += 1) {
      run.step(REST);
      run.things = [];
    }

    expect([run.growth, run.size]).toEqual([1, 1]);
  });

  it("takes more feathers and leaves less time for each egg", () => {
    const run = new Run(1);

    const eat = (count: number) => {
      run.things = Array.from({ length: count }, () => ({
        kind: "feather",
        x: run.x + 10,
        above: 20,
      }));
      run.step(REST);
    };

    run.step(REST);
    eat(119);
    expect(run.warmth).toBeLessThan(1);
    eat(1);
    expect(run.warmth).toBe(1);

    run.things = [{ kind: "hazard", hazard: "rock", x: run.x + 40 }];
    while (!run.hatching) run.step(REST);
    seconds(run, 9, () => ({ jump: true, duck: false }));
    eat(180);
    expect(run.warmth).toBe(0.5);

    eat(180);
    run.things = [{ kind: "hazard", hazard: "rock", x: run.x + 40 }];
    while (!run.hatching) run.step(REST);
    expect(run.hatching.left).toBeCloseTo(3.6, 1);
    expect([0, 1, 2, 3].map(feathersFor)).toEqual([120, 360, 1_080, 3_240]);

    const times = [0, 1, 2, 9].map((before) => new Hatching(before).left);

    // Holding takes two seconds, so it is always enough.
    expect(times).toEqual([4, 3.6, 3.2, 2.8]);
  });

  it("flies over everything on a ptero, up and down, through feathers", () => {
    const run = new Run(1);

    run.step(REST);
    run.things = [{ kind: "gift", power: "ride", x: 30, above: 30 }];
    run.step(REST);
    play(run, 20, () => REST);
    run.things.push({ kind: "hazard", hazard: "rock", x: run.x + 60 });

    for (let tick = 0; tick < 100; tick += 1) run.step({ jump: true, duck: false });
    const high = run.height;

    for (let tick = 0; tick < 100; tick += 1) run.step({ jump: false, duck: true });

    expect(high).toBeGreaterThan(run.height + 40);
    expect([run.over, run.height > 0, run.bestRide > 3]).toEqual([false, true, true]);
  });

  it("breaks what stands near when Rex lands", () => {
    const run = new Run(1);

    run.step(REST);
    run.powers.set("rex", 5);
    run.step({ jump: true, duck: false });
    run.things = [{ kind: "hazard", hazard: "rocks", x: 380 }];
    while (!run.grounded) run.step(REST);

    expect([run.smashed, run.things.some(({ kind }) => kind === "hazard")]).toEqual([1, true]);
  });

  it("is large as Rex, counts what breaks each time anew, and is spared after it", () => {
    const run = new Run(1);

    const breaks = (count: number) => {
      run.things = [{ kind: "gift", power: "rex", x: run.x + 10, above: 30 }];
      run.step(REST);
      expect(run.size).toBeGreaterThan(1);

      for (let done = 0; done < count; done += 1) {
        run.things = [{ kind: "hazard", hazard: "rock", x: run.x + 60 }];
        for (let tick = 0; tick < 0.6 / TICK; tick += 1) run.step(REST);
      }
    };

    run.step(REST);
    breaks(3);
    breaks(2);
    expect([run.bestRex, run.smashed]).toEqual([3, 5]);

    while (run.powers.has("rex")) {
      run.things = [];
      run.step(REST);
    }

    expect([run.size < 1, run.isSpared]).toEqual([true, true]);
  });

  it("gives each power more time for what was bought", () => {
    const { levels, supplies } = emptyKit();
    const plain = new Run(1);

    for (const power of ["ride", "rex", "gold"] as const) {
      const better = new Run(1, { levels: { ...levels, [power]: 1 }, supplies });

      expect(better.secondsOf(power)).toBeGreaterThan(plain.secondsOf(power));
    }
  });

  it("counts a Pack that both chicks came through", () => {
    const run = new Run(1);

    run.step(REST);
    run.things = [{ kind: "gift", power: "pack", x: 30, above: 30 }];

    for (let tick = 0; tick < 25 / TICK; tick += 1) {
      run.step(REST);
      run.things = run.things.filter(({ kind }) => kind === "gift");
      if (run.powers.has("pack")) run.things = [];
    }

    expect([run.families, run.chicks]).toEqual([1, 0]);
  });

  it("turns what is in the way into feathers with the Golden Touch", () => {
    const run = alone("rock");

    run.powers.set("gold", 5);
    play(run, 20, () => REST);

    expect([run.over, run.gilded, run.feathers]).toEqual([false, 1, 3]);
  });

  it("runs with two chicks, which double the feathers and take a hit each", () => {
    const run = new Run(1);

    run.step(REST);
    run.things = [{ kind: "gift", power: "pack", x: 30, above: 30 }];
    run.step(REST);
    run.things = [{ kind: "feather", x: 60, above: 20 }];
    play(run, 6, () => REST);
    expect([run.chicks, run.feathers]).toEqual([2, 2]);

    for (const chicks of [1, 0]) {
      run.things = [{ kind: "hazard", hazard: "rock", x: run.x + 60 }];
      for (let tick = 0; tick < 1.5 / TICK; tick += 1) run.step(REST);
      expect([run.over, run.chicks]).toEqual([false, chicks]);
      run.things = [];
    }

    expect(run.powers.has("pack")).toBe(false);
  });

  it("comes through every zone in turn, and begins again", () => {
    const run = new Run(3);
    const zones = play(run, ENDLESS.lap + 10, plan).flatMap((event) =>
      event.kind === "zone" ? [event.zone] : [],
    );

    expect(zones).toEqual([...ZONES.slice(1).map(({ name }) => name), "meadow"]);
    expect([run.lap, zoneAt(ENDLESS.lap + 400).name]).toEqual([1, "jungle"]);
  });

  it("takes nothing twice that came together with a fall", () => {
    const { levels, supplies } = emptyKit();
    const run = new Run(1, { levels, supplies: { ...supplies, phoenix: true } });

    run.step(REST);
    run.things = [
      { kind: "guest", guest: "visitor", x: run.x + 8, above: 30 },
      { kind: "hazard", hazard: "rock", x: run.x + 8 },
    ];
    run.step(REST);

    expect([run.feathers, run.hatching !== undefined]).toEqual([200, true]);
    expect(run.things.some(({ kind }) => kind === "guest")).toBe(false);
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
    const kinds = play(run, 4_600, plan).flatMap((event) =>
      event.kind === "spell" ? [event.spell] : [],
    );

    expect(kinds.slice(0, 6).sort()).toEqual(Object.keys(HAPPENINGS).sort());
    expect(run.survived.size).toBe(6);
  });
});

describe("a boss", () => {
  /** A run in its first fight, with nothing on the way. */
  function fight() {
    const run = new Run(5);

    run.x = 899 * METER;

    while (!run.boss) {
      run.step(REST);
      run.things = [];
    }

    return run;
  }

  /** Lets an ember lie where Pyro reaches it. */
  function catchEmber(run: Run) {
    run.things = [{ kind: "ember", x: run.x + 10, above: 30 }];

    return run.step(REST);
  }

  it("is chased away by enough embers", () => {
    const run = fight();
    const { boss, feathers, warmth, points } = run;

    for (let thrown = 1; thrown < HEALTH.first; thrown += 1) catchEmber(run);
    expect(run.boss).toBe(boss);
    expect(run.health).toBeCloseTo(1 / HEALTH.first);

    const events = catchEmber(run);

    expect(events.map(({ kind }) => kind)).toEqual(["ember", "beaten"]);
    expect([run.boss, run.victories, run.cleanVictories]).toEqual([undefined, 1, 1]);
    expect([...run.beaten]).toEqual([boss]);
    expect(run.feathers).toBe(feathers + SPOILS.feathers);
    expect(run.points).toBe(points + SPOILS.points);
    expect(run.warmth).toBeGreaterThan(warmth);
  });

  it("leaves feathers instead of what it still had", () => {
    const run = fight();

    for (let thrown = 0; thrown < HEALTH.first; thrown += 1) catchEmber(run);

    run.things = [
      { kind: "hazard", hazard: "rock", x: run.x + 120 },
      { kind: "hazard", hazard: "rock", x: run.x + 60_000 },
    ];
    run.step(REST);

    const near = run.things.filter(({ x }) => x < run.x + 200);

    expect(near.map(({ kind }) => kind)).toEqual(["feather", "feather", "feather"]);
    expect(run.things.some(({ kind }) => kind === "hazard")).toBe(true);
  });

  it("gets angrier from round to round", () => {
    const run = fight();
    const told: string[] = [];

    while (run.boss) {
      run.things = [];

      for (const { kind } of run.step(REST)) {
        if (kind === "attack" || kind === "rage") told.push(`${kind} ${run.round}`);
      }
    }

    expect(told).toEqual(["attack 0", "attack 0", "rage 1", "attack 1", "rage 2", "attack 2"]);
  });

  it("gets away when embers are missed, and comes back whole", () => {
    const run = fight();
    const kinds: string[] = [];

    catchEmber(run);

    while (run.boss) {
      run.things = [];
      kinds.push(...run.step(REST).map(({ kind }) => kind));
    }

    expect(kinds).toContain("escaped");
    expect([run.victories, run.health]).toEqual([0, 1]);
  });

  it("does not count as beaten without a scratch after a hit", () => {
    const run = fight();

    run.powers.set("egg", Infinity);
    run.things = [{ kind: "hazard", hazard: "rock", x: run.x + 20 }];
    run.step(REST);
    expect(run.saves).toBe(1);

    for (let thrown = 0; thrown < HEALTH.first; thrown += 1) catchEmber(run);

    expect([run.victories, run.cleanVictories]).toEqual([1, 0]);
  });
});

describe("the story", () => {
  const STEPS = 60 * 60 * 20;

  /** Whether RUN comes to the end of the story, however often a boss comes back. */
  function finish(run: Run): Event[] {
    const events: Event[] = [];

    for (let step = 0; step < STEPS * 2 && !run.over; step += 1) {
      events.push(...run.step(hunt(run)));
    }

    return events;
  }

  it("has the same lands and bosses in the same order, up to its end", { timeout: 30_000 }, () => {
    const run = new Run(1, undefined, 0);
    const events = finish(run);

    const told = events.flatMap<number | Boss>((event) =>
      event.kind === "chapter" ? [event.chapter] : event.kind === "beaten" ? [event.boss] : [],
    );

    expect(run.isHome, `${run.meters} m, ${run.endedBy}`).toBe(true);
    expect(told).toEqual(CHAPTERS.flatMap(({ boss }, index) => [index, boss]));
    expect(events.at(-1)?.kind).toBe("home");
  });

  it("can begin with each chapter", { timeout: 60_000 }, () => {
    for (const [chapter, { from, zone }] of CHAPTERS.entries()) {
      const run = new Run(1, undefined, chapter);

      run.step(REST);
      expect([run.zone, run.meters], `${from}`).toEqual([zone, 0]);
      finish(run);
      expect(run.isHome, `chapter ${chapter}, ${run.meters} m, ${run.endedBy}`).toBe(true);
    }
  });

  it("lets nobody get past a boss", () => {
    const run = new Run(1, undefined, 0);
    const events: Event[] = [];

    // Never goes for an ember on purpose, and nothing hurts.
    while (run.meters < 6_000) {
      run.things = run.things.filter(({ kind }) => kind !== "hazard" && kind !== "ember");
      events.push(...run.step(REST));
    }

    const bosses = events.flatMap((event) => (event.kind === "boss" ? [event.boss] : []));

    expect(bosses.length).toBeGreaterThan(3);
    expect(new Set(bosses)).toEqual(new Set([CHAPTERS[0]!.boss]));
    expect(run.zone).toBe(CHAPTERS[0]!.zone);
  });
});

describe("a figure of feathers", () => {
  it("has the same space between neighbors, and fits its place", () => {
    for (let index = 0; index < FIGURE_COUNT; index += 1) {
      for (const meters of [0, 2_500, 7_000]) {
        // The golden one in the middle of a ring stands for itself.
        const figure = figureAt(index, 1_000, meters, 260).filter(({ isGold }) => !isGold);

        expect(figure.length, `${index}`).toBeGreaterThan(4);

        for (const one of figure) {
          const spaces = figure
            .filter((other) => other !== one)
            .map((other) => Math.hypot(other.x - one.x, other.above - one.above));

          expect(Math.abs(one.x - 1_000), `${index}`).toBeLessThanOrEqual(131);
          expect(one.above, `${index}`).toBeGreaterThan(8);
          expect(one.above, `${index}`).toBeLessThan(120);

          expect(Math.min(...spaces), `${index} at ${meters}`).toBeGreaterThan(25);
          expect(Math.min(...spaces), `${index} at ${meters}`).toBeLessThan(29.5);
        }
      }
    }
  });
});

describe("a feather", () => {
  it("is worth more the further it lies, but no warmer", () => {
    for (const [from, worth] of [
      [500, 1],
      [1_500, 2],
      [7_000, 5],
    ] as const) {
      const run = clear(new Run(1));

      run.x = from * METER;
      run.step(REST);
      run.things = [{ kind: "feather", x: run.x + 10, above: 20 }];

      const before = run.warmth;

      run.step(REST);

      expect(run.feathers, `${from}`).toBe(worth);
      expect(run.warmth - before).toBeCloseTo(1 / 120, 5);
    }
  });

  it("of legend brings Pyro back once a run is over", () => {
    const run = alone("rock", 60);

    play(run, 100, () => REST);
    expect(run.over).toBe(true);

    expect(run.revive()).toEqual([{ kind: "back" }]);
    expect([run.over, run.endedBy, run.revived]).toEqual([false, undefined, 1]);
    expect(run.isSafe).toBe(true);
    expect(run.revive()).toEqual([]);
  });
});

describe("the later powers", () => {
  const withPower = (power: Power, hazard: Obstacle["hazard"] = "rock", at = 200) => {
    const run = alone(hazard, at);

    run.powers.set(power, run.secondsOf(power));

    return run;
  };

  it("lets Pyro flap on and on, but not out of sight", () => {
    const run = withPower("wings", "rock", 5_000);

    let flaps = 0;
    let highest = 0;

    for (let step = 0; step < 240; step += 1) {
      const events = run.step({ jump: step % 20 < 10, duck: false });

      flaps += events.filter(({ kind }) => kind === "flap").length;
      highest = Math.max(highest, run.height);
    }

    expect(flaps).toBeGreaterThan(5);
    expect(highest).toBeLessThan(170);
  });

  it("lets feathers fall down to where Pyro runs", () => {
    const run = withPower("rain", "rock", 90_000);

    play(run, 60, () => REST);
    expect(run.feathers).toBeGreaterThan(8);
  });

  it("makes Pyro so small that less hits", () => {
    const run = withPower("tiny", "rock", 5_000);

    expect(run.size).toBeLessThan(0.6);
  });

  it("lets Pyro duck under everything, but not run through it", () => {
    const below = withPower("burrow");
    const above = withPower("burrow");

    play(below, 20, () => ({ jump: false, duck: true }));
    play(above, 20, () => REST);

    expect(below.over).toBe(false);
    expect(above.endedBy).toBe("rock");
  });
});

describe("what lies on the way", () => {
  it("is worth what the run is worth, not the chapter in which it began", () => {
    const last = CHAPTERS.length - 1;
    const run = new Run(1, undefined, last);
    const at = (meters: number) => (CHAPTERS[last]!.from + meters) * METER;

    expect(run.worthOf(at(10)).worth).toBe(1);
    expect(run.worthOf(at(1_500)).worth).toBe(2);
    expect(new Run(1).worthOf(4_000 * METER).worth).toBe(4);
  });

  /** The keepsakes on the first METERS of course SEED, on which WANTED are still to find. */
  const keepsakesOn = (wanted: typeof KEEPSAKE_NAMES, meters: number, chapter?: number, seed = 3) =>
    new Course(seed, 0, chapter, wanted)
      .until(meters * METER)
      .flatMap((thing) => (thing.kind === "keepsake" ? [thing] : []));

  it("holds at most one keepsake in a run, in its own land, and each of them on most courses", () => {
    for (const name of KEEPSAKE_NAMES) {
      const seeds = Array.from({ length: 20 }, (_, seed) => seed);
      const finds = seeds.flatMap((seed) => keepsakesOn([name], 6_000, undefined, seed));

      expect(finds.length, name).toBeGreaterThan(12);
      expect(finds.length, name).toBeLessThanOrEqual(seeds.length);

      for (const { x } of finds) {
        const { zone } = KEEPSAKES[name];

        // Not on its edge either, also when the world has begun again.
        expect([x / METER, x / METER - 60].map((at) => zoneAt(at).name)).toEqual([zone, zone]);
      }
    }

    expect(keepsakesOn(KEEPSAKE_NAMES, 6_000)).toHaveLength(1);
  });

  it("holds the keepsake of the chapter with which a story begins", () => {
    for (const [chapter, { from, zone }] of CHAPTERS.entries()) {
      const [found] = keepsakesOn(KEEPSAKE_NAMES, from + 300, chapter);

      expect(found && KEEPSAKES[found.keepsake].zone, `chapter ${chapter}`).toBe(zone);
    }
  });

  it("holds none for whoever has them all, nor in a run that is the same for everybody", () => {
    expect(keepsakesOn([], 6_000)).toEqual([]);
    expect(new Course(3).until(6_000 * METER).some(({ kind }) => kind === "keepsake")).toBe(false);
  });
});

describe("a glimpse between two ticks", () => {
  it("moves the run on evenly, and leaves it as it was", () => {
    const run = new Run(3);

    for (let tick = 0; tick < 90; tick += 1) run.step({ jump: tick > 80, duck: false });

    const before = { x: run.x, height: run.height, things: run.things.map(({ x }) => x) };
    const seen: { x: number; height: number }[] = [];
    const note = () => seen.push({ x: run.x, height: run.height });

    for (const part of [0, 0.5, 1]) run.glimpse(TICK * part, note);

    expect(seen[1]!.x - seen[0]!.x).toBeCloseTo(seen[2]!.x - seen[1]!.x);
    expect(seen[1]!.height).toBeGreaterThan(seen[0]!.height);
    expect({ x: run.x, height: run.height, things: run.things.map(({ x }) => x) }).toEqual(before);

    run.step({ jump: true, duck: false });

    // The next tick is where the longest glimpse already was.
    expect(run.x).toBeCloseTo(seen[2]!.x);
  });

  it("puts everything back even if nobody could look", () => {
    const run = new Run(3);
    const { x } = run;

    const fail = () => {
      throw new Error("No picture");
    };

    expect(() => run.glimpse(TICK / 2, fail)).toThrow("No picture");
    expect(run.x).toBe(x);
  });
});
