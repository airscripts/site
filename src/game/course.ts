import { type Boss, BOSSES, type Fight } from "./bosses";
import { DRIFTS, type Hazard, isOverhead, widthOf } from "./bodies";
import { type Guest, type Happening, HAPPENINGS, type Spell } from "./happenings";
import { randomFrom } from "./random";
import { zoneAt } from "./zones";

/** Lengths are in units of the stage on which Pyro is drawn: standing, Pyro is about 65 high. */
const SLOWEST = 235;
const FASTEST = 540;

/** Units that make one meter on the board. */
export const METER = 20;

/** The run gets faster until here, in meters. */
const FULL_SPEED = 4_000;

/** What comes towards Pyro sets out when it is this near. */
export const WAKES = 460;

export const POWERS = [
  "egg",
  "magnet",
  "dash",
  "slow",
  "double",
  "ride",
  "rex",
  "gold",
  "pack",
] as const;

export type Power = (typeof POWERS)[number];

export interface Obstacle {
  kind: "hazard";
  hazard: Hazard;
  /** Where it stands on the course. */
  x: number;
}

export interface Feather {
  kind: "feather";
  x: number;
  above: number;
}

interface Gift {
  kind: "gift";
  power: Power;
  x: number;
  above: number;
}

interface Visit {
  kind: "guest";
  guest: Guest;
  x: number;
  above: number;
}

/** Still hot. Pyro throws it at the boss. */
interface Ember {
  kind: "ember";
  x: number;
  above: number;
}

export type Thing = Obstacle | Feather | Gift | Visit | Ember;

/** The first boss comes at this meter, and the next ones so many meters after a fight, or up to that
 * many more. */
const BOSSES_FROM = 900;
const BOSS_BREAK = { least: 650, more: 500 };

/** How long a fight lasts, and how long the way is free while a boss arrives, in seconds. */
const FIGHT = { seconds: 19, entrance: 1.7 };

/** Obstacles that follow each other in one breath, and from which meter on. */
const PATTERNS: readonly { from: number; hazards: readonly Hazard[] }[] = [
  { from: 150, hazards: ["rock", "rock"] },
  { from: 250, hazards: ["log", "high"] },
  { from: 500, hazards: ["high", "rock"] },
  { from: 700, hazards: ["rock", "high", "rock"] },
  { from: 1_000, hazards: ["rocks", "rocks", "rocks"] },
  { from: 1_300, hazards: ["high", "low", "high"] },
  { from: 1_800, hazards: ["roller", "high", "fern"] },
  { from: 2_400, hazards: ["low", "low", "high", "rock"] },
  { from: 3_000, hazards: ["lake", "high", "lake"] },
];

/** The shortest time between two of them, from the first to the second, in seconds: a jump with its
 * landing takes longer than ducking. */
const breath = (first: Hazard, next: Hazard) =>
  isOverhead(first) ? 0.56 : isOverhead(next) ? 0.7 : 0.8;

/** How fast Pyro runs after so many METERS, in units for each second. */
export function speedAt(meters: number): number {
  const part = Math.min(1, meters / FULL_SPEED);

  // Quickly at first and then slower, so the start is never dull and the end never impossible.
  return SLOWEST + (FASTEST - SLOWEST) * (1 - (1 - part) ** 1.7);
}

/** Each comes once before any comes again. */
function draw<Item>(bag: Item[], all: readonly Item[], random: () => number): Item {
  if (bag.length === 0) bag.push(...all);

  return bag.splice(Math.floor(random() * bag.length), 1)[0]!;
}

/** Everything that stands on the way, made while Pyro runs, and the same for the same seed. */
export class Course {
  readonly spells: Spell[] = [];
  readonly fights: Fight[] = [];

  private readonly random: () => number;
  /** The bosses draw their own numbers. */
  private readonly fate: () => number;
  private next = 520;
  private last: Hazard | undefined;
  private queue: Hazard[] = [];
  private giftAt: number;
  private spellAt = 420;
  private guest: Guest | undefined;
  private readonly powers: Power[] = [];
  private readonly happenings: Happening[] = [];
  private readonly bosses: Boss[] = [];
  private bossAt = BOSSES_FROM;
  private attacks = 0;

  constructor(
    seed: number,
    /** From 0 to 1: how much sooner powers come. */
    private readonly luck = 0,
  ) {
    this.random = randomFrom(seed);
    this.fate = randomFrom(seed ^ 0x5eed);
    this.giftAt = 240 * (1 - luck);
  }

  spellIn(meters: number): Spell | undefined {
    return this.spells.findLast(({ from, to }) => from <= meters && meters < to);
  }

  fightIn(meters: number): Fight | undefined {
    return this.fights.findLast(({ from, to }) => from <= meters && meters < to);
  }

  /** The things between where the last call ended and X. */
  until(x: number): Thing[] {
    const things: Thing[] = [];

    while (this.next < x) things.push(...this.stretch());

    return things;
  }

  /** One obstacle with what lies around it, and the way to the next. */
  private stretch(): Thing[] {
    this.challenge();

    const { next: x, random } = this;
    const meters = x / METER;

    this.plan(meters);

    const spell = this.spellIn(meters)?.kind;
    const fight = this.fightIn(meters);
    const hazard = this.queue.shift() ?? (fight ? this.attack(fight) : this.choose(meters, spell));
    const following = this.queue[0];
    const speed = speedAt(meters);
    const things: Thing[] = [{ kind: "hazard", hazard, x }];

    // A jump, the landing, and a moment to look. The faster the run, the shorter the moment.
    const shortest = 0.94 + 0.45 * (1 - Math.min(1, meters / FULL_SPEED));
    const seconds = following ? breath(hazard, following) : shortest + random() * 0.55;
    const slack = spell === "moon" ? 1.45 : spell === "storm" ? 1.3 : 1;

    // Whatever comes towards Pyro is met earlier, and must not close up on what stands before it.
    const drift = following ? this.leadOf(following, speed) : 60;
    const way = speed * seconds * slack + (widthOf(hazard) + 40) / 2 + drift;

    things.push(...this.feathers(x, hazard, way, spell));

    if (!following) things.push(...this.extras(x + way / 2, meters));
    if (!following && fight) things.push(...this.ember(x, hazard, way, fight));

    this.next += way;
    this.last = hazard;

    return things;
  }

  /** How far HAZARD comes towards Pyro until they meet. */
  private leadOf(hazard: Hazard, speed: number) {
    const drift = DRIFTS[hazard] ?? 0;

    return (WAKES * drift) / (speed + drift);
  }

  /** Lets a boss come when it is time, and nothing else is going on. */
  private challenge() {
    const from = this.next / METER;
    const isBusy = this.queue.length > 0 || this.spellIn(from) !== undefined;

    if (from < this.bossAt || isBusy) return;

    const { least, more } = BOSS_BREAK;
    const speed = speedAt(from);
    const to = from + (speed * FIGHT.seconds) / METER;
    const boss = draw(this.bosses, Object.keys(BOSSES) as Boss[], this.fate);

    this.fights.push({ boss, from, to });
    this.next += speed * FIGHT.entrance;
    this.attacks = 0;
    this.bossAt = to + least + this.fate() * more;
    this.spellAt = Math.max(this.spellAt, to + 80);
  }

  private attack({ boss }: Fight): Hazard {
    const { attacks } = BOSSES[boss];
    const hazards = attacks[Math.floor(this.fate() * attacks.length)]!;

    this.queue = hazards.slice(1);

    return hazards[0]!;
  }

  /** Three of four attacks bring one: over or under what comes, or high up behind it. */
  private ember(x: number, hazard: Hazard, way: number, { to }: Fight): Thing[] {
    this.attacks += 1;

    const turn = this.attacks % 4;
    const place = turn === 1 ? x : x + way / 2;

    if (turn === 0 || place > to * METER) return [];

    return [{ kind: "ember", x: place, above: turn === 1 && isOverhead(hazard) ? 16 : 98 }];
  }

  /** Decides early enough what comes over the land next. */
  private plan(meters: number) {
    if (meters < this.spellAt) return;

    const { random } = this;
    const from = this.spellAt;
    const to = from + 110 + random() * 50;

    this.spells.push({
      kind: draw(this.happenings, Object.keys(HAPPENINGS) as Happening[], random),
      from,
      to,
    });
    this.spellAt = to + 160 + random() * 220;

    const chance = random();

    this.guest = chance < 0.02 ? "visitor" : chance < 0.06 ? "chicken" : undefined;
    if (!this.guest && chance < 0.36) this.guest = "golden";
  }

  private choose(meters: number, spell: Happening | undefined): Hazard {
    const { random } = this;

    if (spell === "eruption") return "meteor";
    if (spell === "stampede") return "roller";

    if (spell === "flock") {
      const at = random();

      return at < 0.45 ? "high" : at < 0.8 ? "low" : "swift";
    }

    const known = PATTERNS.filter(({ from }) => from <= meters);

    if (!spell && known.length > 0 && random() < Math.min(0.42, 0.12 + meters / 8_000)) {
      const { hazards } = known[Math.floor(random() * known.length)]!;

      this.queue = hazards.slice(1);

      return hazards[0]!;
    }

    // The same thing twice in a row is dull.
    const plan = Object.entries(zoneAt(meters).hazards) as [Hazard, number][];
    const others = plan.filter(
      ([hazard]) => hazard !== this.last && !(isOverhead(hazard) && meters < 120),
    );
    const total = others.reduce((sum, [, weight]) => sum + weight, 0);

    let at = random() * total;

    for (const [hazard, weight] of others) {
      at -= weight;

      if (at < 0) return hazard;
    }

    return "rock";
  }

  /** Feathers show the way: an arc over what one jumps, a line under what one ducks. */
  private feathers(x: number, hazard: Hazard, way: number, spell?: Happening): Feather[] {
    const { random } = this;
    const kind = random();
    const feather = (at: number, above: number): Feather => ({ kind: "feather", x: at, above });
    const middle = x + way / 2;

    if (spell === "storm") {
      return Array.from({ length: 9 }, (_, step) =>
        feather(middle + (step - 4) * 22, 34 + Math.sin(step * 0.8 + x) * 26),
      );
    }

    if (kind < 0.42 && !isOverhead(hazard)) {
      return [-2, -1, 0, 1, 2].map((step) => feather(x + step * 24, 72 - step * step * 6));
    }

    if (kind < 0.42) return [-1, 0, 1].map((step) => feather(x + step * 26, 12));

    if (kind < 0.7 && this.queue.length === 0) {
      return [-1.5, -0.5, 0.5, 1.5].map((step) => feather(middle + step * 24, 18));
    }

    return [];
  }

  private extras(x: number, meters: number): Thing[] {
    const { random } = this;
    const extras: Thing[] = [];

    if (meters > this.giftAt) {
      const above = 26 + random() * 34;

      extras.push({ kind: "gift", power: draw(this.powers, POWERS, random), x, above });
      this.giftAt = meters + (170 + random() * 150) * (1 - this.luck);
    } else if (this.guest) {
      const above = this.guest === "chicken" ? 12 : 88;

      extras.push({ kind: "guest", guest: this.guest, x, above });
      this.guest = undefined;
    }

    return extras;
  }
}
