import { randomFrom } from "./random";

/** Lengths are in units of the stage on which Pyro is drawn: standing, Pyro is about 50 high. */
export const SLOWEST = 200;
export const FASTEST = 430;

/** Units that make one meter on the board. */
export const METER = 20;

/** The run gets faster until here, in meters. */
const FULL_SPEED = 2400;

/** An eruption comes once in this many meters, and lasts for that many. */
export const ERUPTION_EVERY = 800;
export const ERUPTION_LASTS = 160;

/** Day and night take turns, each for this many meters. */
export const DAY = 500;

export type Hazard = "rock" | "rocks" | "log" | "fern" | "lava" | "low" | "high" | "meteor";
export type Power = "egg" | "magnet" | "dash" | "slow" | "double";

export const POWERS: readonly Power[] = ["egg", "magnet", "dash", "slow", "double"];

interface Size {
  width: number;
  height: number;
  /** How far above the ground it begins. */
  above: number;
}

/** What touches Pyro, which is a little less than what is drawn: a narrow miss is a miss. */
export const SIZES: Record<Hazard, Size> = {
  rock: { width: 18, height: 17, above: 0 },
  rocks: { width: 44, height: 17, above: 0 },
  log: { width: 32, height: 23, above: 0 },
  fern: { width: 14, height: 32, above: 0 },
  lava: { width: 56, height: 3, above: 0 },
  low: { width: 24, height: 13, above: 12 },
  high: { width: 24, height: 13, above: 35 },
  meteor: { width: 18, height: 17, above: 0 },
};

/** From which meter on each of them appears, and how often. */
const PLAN: readonly { hazard: Hazard; from: number; weight: number }[] = [
  { hazard: "rock", from: 0, weight: 5 },
  { hazard: "log", from: 0, weight: 4 },
  { hazard: "fern", from: 60, weight: 4 },
  { hazard: "rocks", from: 150, weight: 3 },
  { hazard: "high", from: 220, weight: 4 },
  { hazard: "lava", from: 320, weight: 3 },
  { hazard: "low", from: 420, weight: 3 },
];

export interface Obstacle extends Size {
  kind: "hazard";
  hazard: Hazard;
  /** Where its middle stands on the course. */
  x: number;
}

export interface Feather {
  kind: "feather";
  x: number;
  above: number;
}

export interface Gift {
  kind: "gift";
  power: Power;
  x: number;
  above: number;
}

export type Thing = Obstacle | Feather | Gift;

/** How fast Pyro runs after so many METERS, in units for each second. */
export function speedAt(meters: number): number {
  const part = Math.min(1, meters / FULL_SPEED);

  // Quickly at first and then slower, so the start is never dull and the end never impossible.
  return SLOWEST + (FASTEST - SLOWEST) * (1 - (1 - part) ** 1.7);
}

/** Whether the volcano erupts after so many METERS. The first run into it is still an easy one. */
export const eruptsAt = (meters: number) =>
  meters >= ERUPTION_EVERY && meters % ERUPTION_EVERY < ERUPTION_LASTS;

/** From 0, day, to 1, night, after so many METERS. */
export function nightAt(meters: number): number {
  const turn = 60;
  const into = meters % DAY;
  const isNight = Math.floor(meters / DAY) % 2 === 1;
  const done = Math.min(1, into / turn);

  if (meters < DAY) return 0;

  return isNight ? done : 1 - done;
}

/** Everything that stands on the way, made while Pyro runs, and the same for the same seed. */
export class Course {
  private readonly random: () => number;
  private next = 520;
  private last: Hazard | undefined;
  private giftAt = 260;
  private powers: Power[] = [];

  constructor(seed: number) {
    this.random = randomFrom(seed);
  }

  /** The things between where the last call ended and X. */
  until(x: number): Thing[] {
    const things: Thing[] = [];

    while (this.next < x) things.push(...this.stretch());

    return things;
  }

  /** One obstacle with what lies around it, and the way to the next. */
  private stretch(): Thing[] {
    const { next: x, random } = this;
    const meters = x / METER;
    const speed = speedAt(meters);
    const hazard = this.choose(meters);
    const size = SIZES[hazard];
    const things: Thing[] = [{ kind: "hazard", hazard, x, ...size }];

    // A jump, the landing, and a moment to look. The faster the run, the shorter the moment.
    const shortest = 1.02 + 0.5 * (1 - Math.min(1, meters / FULL_SPEED));
    const way = speed * (shortest + random() * 0.75) + size.width;

    things.push(...this.feathers(x, hazard, way));

    if (meters > this.giftAt) {
      things.push({ kind: "gift", power: this.draw(), x: x + way / 2, above: 26 + random() * 34 });
      this.giftAt = meters + 170 + random() * 130;
    }

    this.next += way;
    this.last = hazard;

    return things;
  }

  private choose(meters: number): Hazard {
    if (eruptsAt(meters)) return "meteor";

    // The same thing twice in a row is dull, except for the first few.
    const known = PLAN.filter(({ from, hazard }) => meters >= from && hazard !== this.last);
    const total = known.reduce((sum, { weight }) => sum + weight, 0);

    let at = this.random() * total;

    for (const { hazard, weight } of known) {
      at -= weight;

      if (at < 0) return hazard;
    }

    return "rock";
  }

  /** Feathers show the way: an arc over what one jumps, a line under what one ducks. */
  private feathers(x: number, hazard: Hazard, way: number): Feather[] {
    const { random } = this;
    const kind = random();
    const feather = (at: number, above: number): Feather => ({ kind: "feather", x: at, above });

    if (kind < 0.42 && hazard !== "high") {
      return [-2, -1, 0, 1, 2].map((step) => feather(x + step * 24, 66 - step * step * 6));
    }

    if (kind < 0.42) return [-1, 0, 1].map((step) => feather(x + step * 26, 12));

    if (kind < 0.75) {
      const middle = x + way / 2;

      return [-1.5, -0.5, 0.5, 1.5].map((step) => feather(middle + step * 24, 18));
    }

    return [];
  }

  /** Each power comes once before any comes again. */
  private draw(): Power {
    if (this.powers.length === 0) this.powers = [...POWERS];

    const index = Math.floor(this.random() * this.powers.length);

    return this.powers.splice(index, 1)[0]!;
  }
}
