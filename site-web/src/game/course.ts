import { type Hazard, isLobbed, isOverhead, widthOf } from "./bodies";
import { type Boss, BOSSES, type Fight, planFight } from "./bosses";
import { along, FIGURE_COUNT, figureAt } from "./figures";
import { type Guest, type Happening, HAPPENINGS, type Spell } from "./happenings";
import { breath, FULL_SPEED, leadOf, METER, roomOf, speedAt } from "./pace";
import { KEEPSAKES, type KeepsakeName } from "./keepsakes";
import { randomFrom } from "./random";
import { CHAPTERS, LENGTHS, roadFrom } from "./saga";
import { ENDLESS, type Road, zoneAt } from "./zones";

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
  "wings",
  "rain",
  "tiny",
  "burrow",
] as const;

export type Power = (typeof POWERS)[number];

export interface Obstacle {
  kind: "hazard";
  hazard: Hazard;
  /** Where it stands on the course. */
  x: number;
  /** Whether a boss threw it. */
  isThrown?: true;
}

export interface Feather {
  kind: "feather";
  x: number;
  above: number;
  /** Whether it lies where it takes some courage, and is worth more. */
  isGold?: boolean;
  /** Whether it comes down from the sky. */
  falls?: true;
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

/** A giant feather, which one finds now and then and needs a flap to reach. */
interface Legend {
  kind: "legend";
  x: number;
  above: number;
}

/** Something to keep, which lies as high as a Legendary Feather. */
interface Relic {
  kind: "keepsake";
  keepsake: KeepsakeName;
  x: number;
  above: number;
}

export type Thing = Obstacle | Feather | Gift | Visit | Ember | Legend | Relic;

/** The first boss comes at this meter, and the next ones so many meters after a fight, or up to that
 * many more. */
const BOSSES_FROM = 900;
const BOSS_BREAK = { least: 650, more: 500 };

/** The first Legendary Feather lies this far, or up to so much further, and so do the next ones. */
const LEGENDS = { first: 600, least: 1_000, more: 900 };

/** So many meters into its land lies what one can keep. */
const DEEP = 60;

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

/** Where golden feathers lie: how high, or how far from what stands in the way. */
const LANES = { over: 126, sky: 134, behind: 40, before: 40 };

/** A shorter way to the next obstacle has no room for a second lane. */
const OPEN_WAY = 230;

/** So much of a way has no feathers of a figure, for the jumps at both ends. */
const FREE = 150;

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
  /** Legendary Feathers draw their own as well. */
  private readonly fortune: () => number;
  readonly road: Road;
  private next = 520;
  private last: Hazard | undefined;
  private queue: Hazard[] = [];
  /** What a fight still brings, in its order. */
  private laid: Thing[] = [];
  private giftAt: number;
  private spellAt = 420;
  private guest: Guest | undefined;
  private readonly powers: Power[] = [];
  private readonly happenings: Happening[] = [];
  private readonly bosses: Boss[] = [];
  private bossAt = BOSSES_FROM;
  private legendAt: number;
  /** The meter at which the run begins. */
  private readonly from: number;

  constructor(
    seed: number,
    /** From 0 to 1: how much sooner powers come. */
    private readonly luck = 0,
    /** The chapter of the story with which it begins, unless it has no end. */
    private chapter?: number,
    /** What is still to find. One of them lies on the way of each run. */
    private wanted: readonly KeepsakeName[] = [],
  ) {
    this.random = randomFrom(seed);
    this.fate = randomFrom(seed ^ 0x5eed);
    this.fortune = randomFrom(seed ^ 0xfea7);
    this.road = chapter === undefined ? ENDLESS : roadFrom(chapter);

    const from = chapter === undefined ? 0 : CHAPTERS[chapter]!.from;

    this.from = from;
    this.next += from * METER;
    this.spellAt += from;
    this.giftAt = from + 240 * (1 - luck);
    this.legendAt = from + LEGENDS.first + this.fortune() * LEGENDS.more;

    if (chapter !== undefined) this.bossAt = from + LENGTHS.before;
  }

  spellIn(meters: number): Spell | undefined {
    return this.spells.findLast(({ from, to }) => from <= meters && meters < to);
  }

  fightIn(meters: number): Fight | undefined {
    return this.fights.findLast(({ from, to }) => from <= meters && meters < to);
  }

  /** The meter at which the next boss waits for whoever is at METERS. */
  nextBoss(meters: number): number {
    return this.fights.find(({ from }) => from > meters)?.from ?? this.bossAt;
  }

  /** The meter at which the story ends, once it is known. */
  get home(): number {
    return this.chapter === undefined ? Infinity : this.road.zones.at(-1)!.from + LENGTHS.valley;
  }

  /** In the story nobody gets past a boss: it is back soon, and the next land waits. */
  repeat(meters: number) {
    if (this.chapter === undefined) return;

    this.chapter -= 1;
    this.bossAt = meters + LENGTHS.again;
    this.beginNext(Infinity);
  }

  /** Lets the land after the one of the last fight begin at FROM. */
  private beginNext(from: number) {
    const { zones } = this.road;
    const left = CHAPTERS.length - this.chapter!;

    // The lands that are left, and the valley behind them.
    zones[zones.length - left - (from === Infinity ? 0 : 1)]!.from = from;
  }

  /** The things between where the last call ended and X. */
  until(x: number): Thing[] {
    const things: Thing[] = [];

    while (this.next < x) {
      things.push(...this.laid.splice(0));
      if (this.isChallenged()) this.challenge();
      else things.push(...this.stretch());
    }

    const later = this.laid.findIndex((thing) => thing.x >= x);

    things.push(...this.laid.splice(0, later < 0 ? this.laid.length : later));

    return things;
  }

  /** One obstacle with what lies around it, and the way to the next. */
  private stretch(): Thing[] {
    const { next: x, random } = this;
    const meters = x / METER;

    if (this.chapter !== undefined && meters > this.road.zones.at(-1)!.from - 20)
      return this.rest();

    this.plan(meters);

    const spell = this.spellIn(meters)?.kind;
    const hazard = this.queue.shift() ?? this.choose(meters, spell);
    const following = this.queue[0];
    const speed = speedAt(meters);
    const things: Thing[] = [{ kind: "hazard", hazard, x }];

    // A jump, the landing, and a moment to look. The faster the run, the shorter the moment.
    const shortest = 0.94 + 0.45 * (1 - Math.min(1, meters / FULL_SPEED));
    const seconds = following ? breath(hazard, following) : shortest + random() * 0.55;
    const slack = spell === "moon" ? 1.45 : spell === "storm" ? 1.3 : 1;

    // Whatever comes towards Pyro is met earlier, and must not close up on what stands before it.
    const drift = following ? leadOf(following, speed) : 60;
    const way = speed * seconds * slack + roomOf(hazard) + drift;

    things.push(...this.feathers(x, hazard, way, spell));

    if (!following) things.push(...this.extras(x + way / 2, meters));

    this.next += way;
    this.last = hazard;

    return things;
  }

  /** Whether it is time for a boss, and nothing else is going on. */
  private isChallenged() {
    const from = this.next / METER;

    return from >= this.bossAt && this.queue.length === 0 && this.spellIn(from) === undefined;
  }

  /** Lays out everything that lies on the way while a boss is there. */
  private challenge() {
    const { fate, random } = this;
    const { chapter } = this;
    const boss =
      chapter === undefined
        ? draw(this.bosses, Object.keys(BOSSES) as Boss[], fate)
        : CHAPTERS[chapter]!.boss;

    const { fight, throws, embers, gifts, end } = planFight(
      boss,
      this.next,
      chapter ?? this.fights.length,
      fate,
    );

    this.fights.push(fight);
    this.next = end;
    this.last = throws.at(-1)!.hazard;
    this.bossAt = fight.to + BOSS_BREAK.least + fate() * BOSS_BREAK.more;

    if (chapter !== undefined) {
      this.chapter = chapter + 1;
      this.beginNext(fight.to + LENGTHS.after);

      this.bossAt =
        this.chapter < CHAPTERS.length ? fight.to + LENGTHS.after + LENGTHS.before : Infinity;
    }

    this.spellAt = Math.max(this.spellAt, fight.to + 80);
    this.giftAt = Math.max(this.giftAt, fight.to + 60);

    this.laid = [
      ...throws.flatMap(({ hazard, x, way }): Thing[] => [
        { kind: "hazard", hazard, x, isThrown: true },
        ...this.feathers(x, hazard, way),
      ]),
      ...embers.map((ember): Thing => ({ kind: "ember", ...ember })),
      ...gifts.map((x): Thing => ({
        kind: "gift",
        power: draw(this.powers, POWERS, random),
        x,
        above: 34,
      })),
    ].sort((one, other) => one.x - other.x);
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
    const plan = Object.entries(zoneAt(meters, this.road).hazards) as [Hazard, number][];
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

  /** Pink ones show the safe way: over what one jumps, and under what one ducks. Golden ones lie
   * in another lane, which asks for more. Often there are both, and one has to choose. */
  private feathers(x: number, hazard: Hazard, way: number, spell?: Happening): Feather[] {
    const { random } = this;
    const kind = random();
    const isOpen = this.queue.length === 0 && way > OPEN_WAY;

    const row = (at: number, above: number, count: number, isGold: boolean): Feather[] =>
      Array.from({ length: count }, (_, step) => ({
        kind: "feather",
        x: at + (step - (count - 1) / 2) * 24,
        above,
        isGold,
      }));

    if (spell === "storm") {
      const wave = along(9, 26, (far) => 34 + Math.sin(far / 28 + x) * 26);
      const half = wave.at(-1)!.x / 2;

      return wave.map((feather) => ({ ...feather, x: x + way / 2 - half + feather.x }));
    }

    if (isLobbed(hazard)) return kind < 0.4 ? row(x, 12, 3, false) : [];

    if (isOverhead(hazard)) {
      if (kind < 0.24) return row(x, 12, 3, false);

      // Whoever jumps over it instead of ducking gets more.
      if (kind < 0.52 && hazard === "high") {
        return [...row(x, 12, 1, false), ...row(x, LANES.over, 2, true)];
      }

      return [];
    }

    if (kind < 0.2) {
      const [top, ...down] = along(3, 26, (far) => 72 - (far / 24) ** 2 * 6);
      const line = [...down.map((one) => ({ ...one, x: -one.x })).reverse(), top!, ...down];

      return line.map((feather) => ({ ...feather, x: x + feather.x }));
    }

    // Out of reach without a flap at the top of the jump.
    if (kind < 0.34) return row(x, LANES.sky, 2, true);

    // Close behind it: whoever comes down at once gets there.
    if (kind < 0.46) return row(x + widthOf(hazard) / 2 + LANES.behind, 10, 2, true);

    // Close before it: whoever jumps late gets there.
    if (kind < 0.58) return row(x - widthOf(hazard) / 2 - LANES.before, 10, 2, true);

    if (kind < 0.88 && isOpen) {
      const figure = Math.floor(random() * FIGURE_COUNT);

      return figureAt(figure, x + way / 2, x / METER - this.from, way - FREE);
    }

    return [];
  }

  /** In the valley nothing stands in the way any more. */
  private rest(): Thing[] {
    const { next: x, random } = this;
    const figure = Math.floor(random() * FIGURE_COUNT);

    this.next += 320;

    return figureAt(figure, x, x / METER - this.from, 260);
  }

  private extras(x: number, meters: number): Thing[] {
    const { random } = this;
    const extras: Thing[] = [];
    const land = zoneAt(meters, this.road);
    const isInside = meters > DEEP && zoneAt(meters - DEEP, this.road) === land;
    const keepsake = this.wanted.find((name) => KEEPSAKES[name].zone === land.name);

    if (keepsake && isInside) {
      extras.push({ kind: "keepsake", keepsake, x, above: LANES.sky + 6 });
      this.wanted = [];
    } else if (meters > this.legendAt) {
      extras.push({ kind: "legend", x, above: LANES.sky + 6 });
      this.legendAt = meters + LEGENDS.least + this.fortune() * LEGENDS.more;
    } else if (meters > this.giftAt) {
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
