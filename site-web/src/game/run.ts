import {
  BODIES,
  type Box,
  DRIFTS,
  gapBetween,
  type Hazard,
  isOverhead,
  liftOf,
  POSES,
  sized,
} from "./bodies";
import { type Boss, type Fight, SPOILS } from "./bosses";
import { Course, type Feather, type Obstacle, type Power, type Thing } from "./course";
import { type Stage, stageAt } from "./growth";
import { along } from "./figures";
import { type Guest, GUESTS, type Happening } from "./happenings";
import { noise } from "../world/math";
import type { Creature } from "./creatures";
import { feathersFor, Hatching } from "./hatching";
import { METER, speedAt, WAKES } from "./pace";
import { emptyKit, extraSeconds, type Kit, luckOf } from "./shop";
import { CHAPTERS } from "./saga";
import type { KeepsakeName } from "./keepsakes";
import { worthAt, type Worth } from "./worth";
import { lapAt, zoneAt, type ZoneName } from "./zones";

/** The rules move on in steps of this many seconds, so they are the same on every screen. */
export const TICK = 1 / 120;

const GRAVITY = 1650;
/** How fast the feet leave the ground. */
export const LEAP = 505;
/** Letting go early cuts the leap to this speed. */
const HOP = 235;
const FLAP = 250;
/** While the feathers are spread, Pyro sinks no faster than this. */
const GLIDE = 95;
const GLIDE_SECONDS = 0.7;
const DIVE = 900;

/** A press shortly before the landing, or just after leaving the ground, still counts. */
const EARLY = 0.12;

/** Feathers and powers are taken by a wide body, because nobody minds a gift. */
const REACH = { back: 14, front: 34, standing: 62, ducking: 42 };
const TAKES = 15;
const NEAR = 7;

/** How far ahead things appear, and how far behind they are forgotten. */
const AHEAD = 900;
const BEHIND = 200;

const COMBO_SECONDS = 3.2;
const COMBO_FOR_EACH = 6;
const BEST_MULTIPLIER = 8;

const POWER_SECONDS: Record<Power, number> = {
  egg: Infinity,
  magnet: 9,
  dash: 3.4,
  slow: 6,
  double: 10,
  ride: 7,
  rex: 7,
  gold: 8,
  pack: 20,
  wings: 9,
  rain: 7,
  tiny: 10,
  burrow: 9,
};

/** With Free Flight Pyro flaps on and on, but never leaves the picture. */
const CEILING = 128;

/** In a Feather Rain: seconds between two of them, from where and how fast they fall, how far ahead,
 * and where they come to rest. */
const RAIN = { every: 0.15, above: 190, speed: 120, near: 90, far: 430, low: 14 };

export const TINY = 0.55;

const MAGNET_REACH = 150;
const DASH_SPEED = 1.55;
const SLOWNESS = 0.62;

/** On a ptero: how fast it rises and sinks, how quickly it turns, and between which heights. */
const RIDE = { up: 215, down: 240, rest: 50, turn: 1500, low: 12, high: 88, speed: 1.12 };

/** The feathers in the sky of a ride: how far apart, how many, and from where on. */
const TRAIL = { apart: 62, most: 30, from: 220 };

/** How large Pyro is in Rex Mode, and how far a landing shakes the ground. */
export const REX_SIZE = 1.5;
const QUAKE = 340;

/** How near something has to come until the Golden Touch reaches it. */
const GILDS = 260;

/** So many usual feathers is a golden one worth. */
export const GOLD_WORTH = 3;

const CHICKS = 2;

/** After hatching Pyro is small and a little slower, and grows in steps for so many seconds. */
const YOUTH = { seconds: 9, steps: 3, size: 0.62, speed: 0.72, mercy: 2.4 };

/** So much of the way is free around a fallen egg. */
const CLEARED = { behind: 80, ahead: 520 };

/** Each second that an egg opens early is worth so many feathers. */
const EARLY_BIRD = 5;

/** After a hit that the egg took, nothing hurts for a moment. */
const MERCY = 1.1;

/** On the moon this part of the weight is left. */
const LIGHTNESS = 0.6;

/** How long the dash of a Head Start lasts, in seconds. */
const HEAD_START = 16;

export interface Input {
  jump: boolean;
  duck: boolean;
}

/** What happened in a step, for the sounds, the sparks, and the achievements. */
export type Event =
  | { kind: "jump" | "flap" | "land" | "near" | "saved" | "fallen" | "crack" }
  | { kind: "hatched"; feathers: number }
  | { kind: "gild"; x: number; above: number }
  | { kind: "spell"; spell: Happening }
  | { kind: "zone"; zone: ZoneName }
  | { kind: "guest"; guest: Guest; x: number; above: number }
  | { kind: "feather"; x: number; above: number; points: number; isGold: boolean }
  | { kind: "smash"; x: number; above: number }
  | { kind: "power"; power: Power }
  | { kind: "grown"; stage: Stage }
  | { kind: "boss" | "attack" | "rage" | "beaten" | "escaped"; boss: Boss }
  | { kind: "ember" | "legend"; x: number; above: number }
  | { kind: "worth"; worth: Worth }
  | { kind: "keepsake"; keepsake: KeepsakeName; x: number; above: number }
  | { kind: "chapter"; chapter: number }
  | { kind: "back" | "home" }
  | { kind: "end"; hazard: Hazard };

/** Feathers in the place of something at X. */
const plume = (x: number): Thing[] =>
  [-1, 0, 1].map((step) => ({ kind: "feather", x: x + step * 24, above: 30 }));

/** One run, from the first step to the first hit. It knows nothing of drawing or of the browser. */
export class Run {
  x = 0;
  /** How high the feet are, and how fast they rise. */
  height = 0;
  rise = 0;
  ducking = false;
  gliding = false;
  over = false;
  endedBy: Hazard | undefined;

  points = 0;
  feathers = 0;
  nears = 0;
  smashed = 0;
  /** How long this run goes on already. */
  seconds = 0;
  /** How often the egg took a hit. */
  saves = 0;
  combo = 0;
  bestMultiplier = 1;
  readonly found = new Set<Power>();
  /** How often Pyro hatched again, and the most time that was left when it did. */
  hatched = 0;
  earliest = 0;
  /** The most feathers of one ride, and the most things that broke in one Rex Mode. */
  bestRide = 0;
  bestRex = 0;
  gilded = 0;
  /** How often both chicks came through a whole Pack. */
  families = 0;
  chicks = 0;
  /** The egg that Pyro carried, while it opens. */
  hatching: Hatching | undefined;
  /** How many powers Pyro took or brought along. */
  taken = 0;
  flaps = 0;
  /** The longest time in the air, in seconds. */
  longestAir = 0;
  /** How far Pyro was when the first feather came, in meters. */
  bareMeters: number | undefined;
  /** What came over the land and went again without ending the run. */
  readonly survived = new Set<Happening>();
  readonly met = new Set<Guest>();
  readonly zones = new Set<ZoneName>();
  /** Which animals Pyro met, and how often. */
  readonly seen = new Map<Creature, number>([["pyro", 1]]);
  /** Who was chased away, how often that was, and how often without a scratch. */
  readonly beaten = new Set<Boss>();
  victories = 0;
  cleanVictories = 0;

  /** How many Legendary Feathers Pyro found, and how often one brought Pyro back. */
  legends = 0;
  revived = 0;
  /** Whether the story ended well. */
  isHome = false;

  things: Thing[] = [];

  /** The seconds that each power still has. */
  readonly powers = new Map<Power, number>();

  private readonly course: Course;
  private readonly passed = new Set<Thing>();
  private held = false;
  /** A new jump ends a duck that is still held, or a late finger would swallow the jump. */
  private rose = false;
  private wished = 0;
  private flapped = false;
  private glideLeft = 0;
  private comboLeft = 0;
  private mercy = 0;
  private spell: Happening | undefined;
  private fight: Fight | undefined;
  private thrown = 0;
  /** How many paths of the fight have begun. */
  private begun = 0;
  private isScratched = false;
  /** Where Pyro is. */
  zone: ZoneName | undefined;
  private air = 0;
  /** Who jumps on the moon comes down as lightly, or the end of it would pull Pyro down. */
  private light = false;
  /** The feathers that warm the next egg. */
  private warming = 0;
  private isPacked: boolean;
  /** How many eggs that feathers warmed this run has used up. */
  private warmed = 0;
  private fellBy: Hazard | undefined;
  private stage = stageAt(0);
  private youth = 0;
  private inRide = 0;
  private inRex = 0;
  private worth = worthAt(0);
  private rained = 0;
  /** The meter at which it began. */
  private readonly start: number;

  constructor(
    readonly seed: number,
    private readonly kit: Kit = emptyKit(),
    /** The chapter of the story in which it begins, unless it has no end. */
    readonly chapter?: number,
    wanted?: readonly KeepsakeName[],
  ) {
    const { levels, supplies } = kit;

    this.course = new Course(seed, luckOf(levels), chapter, wanted);
    this.start = chapter === undefined ? 0 : CHAPTERS[chapter]!.from;
    this.x = this.start * METER;
    this.stage = stageAt(this.start);
    this.isPacked = supplies.phoenix;

    this.taken = Object.values(supplies).filter(Boolean).length;

    if (supplies.egg) this.powers.set("egg", Infinity);
    if (supplies.start) this.powers.set("dash", HEAD_START);
  }

  /** What a feather at X is worth. Only the way that Pyro really ran counts, so nobody gets rich by
   * beginning with the last chapter. */
  worthOf(x: number): Worth {
    return worthAt(x / METER - this.start);
  }

  /** How long POWER lasts in this run. */
  secondsOf(power: Power) {
    return POWER_SECONDS[power] + extraSeconds(power, this.kit.levels);
  }

  /** How far Pyro ran in this run. */
  get meters() {
    return Math.floor(this.place - this.start);
  }

  /** The meter of the road, which is the same for everybody who is there. */
  private get place() {
    return this.x / METER;
  }

  get road() {
    return this.course.road;
  }

  get lap() {
    return lapAt(this.place, this.road);
  }

  /** The chapter of the story that Pyro has come to, if this is one. */
  get reached() {
    if (this.chapter === undefined) return undefined;

    const index = CHAPTERS.findIndex(({ zone }) => zone === this.zone);

    return index < 0 ? (this.zone ? CHAPTERS.length : this.chapter) : index;
  }

  /** How near the next boss is, from 0, where the land began, to 1. */
  get approach() {
    const from = Math.max(this.start, zoneAt(this.place, this.road).from);
    const to = this.course.nextBoss(this.place);

    return to === Infinity ? 1 : Math.max(0, Math.min(1, (this.place - from) / (to - from)));
  }

  /** How much of the way home through the valley is done, from 0 to 1. */
  get homecoming() {
    const { home, road } = this.course;
    const from = road.zones.at(-1)!.from;

    if (home === Infinity || this.place < from) return 0;

    return Math.min(1, (this.place - from) / (home - from));
  }

  /** Whether Pyro runs below the ground, where nothing hurts. */
  get isBelow() {
    return this.ducking && this.powers.has("burrow");
  }

  /** What comes over the land right now. */
  get happening() {
    return this.course.spellIn(this.x / METER)?.kind;
  }

  /** Who is there right now and not beaten yet. */
  get boss() {
    return this.fight && this.thrown < this.fight.health ? this.fight.boss : undefined;
  }

  /** Who will be there in a moment. */
  get coming() {
    return this.fight ? undefined : this.course.fightIn((this.x + AHEAD) / METER)?.boss;
  }

  /** How much of the boss is left, from 0 to 1. */
  get health() {
    return this.fight ? 1 - this.thrown / this.fight.health : 1;
  }

  /** The round of the fight, from 0 to 2: the higher, the angrier. */
  get round() {
    return Math.max(0, Math.floor((this.begun - 1) / 2));
  }

  get grounded() {
    return this.height <= 0 && this.rise <= 0;
  }

  get multiplier() {
    const earned = Math.min(BEST_MULTIPLIER, 1 + Math.floor(this.combo / COMBO_FOR_EACH));

    return earned * (this.powers.has("double") ? 2 : 1);
  }

  /** How much of the time for the next part of the combo is left, from 0 to 1. */
  get comboTime() {
    return this.combo === 0 ? 0 : this.comboLeft / COMBO_SECONDS;
  }

  get speed() {
    const dash = this.powers.has("dash") ? DASH_SPEED : this.riding ? RIDE.speed : 1;
    const youth = YOUTH.speed + (1 - YOUTH.speed) * this.recovery;

    return speedAt(this.x / METER) * dash * youth;
  }

  get riding() {
    return this.powers.has("ride");
  }

  /** How much of what a fall took has grown again, from 0 to 1, in a few steps. */
  private get recovery() {
    const { seconds, steps } = YOUTH;

    return this.youth <= 0 ? 1 : Math.floor((1 - this.youth / seconds) * steps) / steps;
  }

  /** From 0, just hatched, to 1, grown. */
  get growth() {
    return stageAt(this.place).age * this.recovery;
  }

  /** How large Pyro is, compared with a grown one. */
  get size() {
    if (this.powers.has("rex")) return REX_SIZE;

    const grown = YOUTH.size + (stageAt(this.place).size - YOUTH.size) * this.recovery;

    return this.powers.has("tiny") ? grown * TINY : grown;
  }

  /** How Pyro looks in the next step while it grows again, or once the egg is open. */
  get regrown(): Pick<Stage, "age" | "size"> | undefined {
    if (!this.hatching && this.recovery === 1) return undefined;

    const { age, size } = stageAt(this.place);
    const part = this.hatching ? 0 : Math.min(1, this.recovery + 1 / YOUTH.steps);

    return { age: age * part, size: YOUTH.size + (size - YOUTH.size) * part };
  }

  /** How warm the egg is that waits for a fall, from 0 to 1. */
  get warmth() {
    return this.isPacked ? 1 : Math.min(1, this.warming / feathersFor(this.warmed));
  }

  get score() {
    return this.meters + this.points;
  }

  get isSafe() {
    return this.isStrong || this.riding || this.mercy > 0;
  }

  /** Whether Pyro breaks what is in the way. */
  get isStrong() {
    return this.powers.has("dash") || this.powers.has("rex");
  }

  /** Whether nothing hurts only because something just did. */
  get isSpared() {
    return this.mercy > 0 && !this.isStrong && !this.riding;
  }

  /** Moves on by one TICK and tells what happened. */
  step(input: Input): Event[] {
    if (this.over) return [];

    this.seconds += TICK;

    if (this.hatching) return this.hatch(this.hatching, input);

    // Slow time slows all but how quickly the powers run out.
    const time = this.powers.has("slow") ? TICK * SLOWNESS : TICK;
    const events: Event[] = [];

    this.wearOff();
    this.move(input, time, events);
    this.x += this.speed * time;
    this.drift(time);
    if (this.powers.has("gold")) this.gild(events);
    if (this.powers.has("rain")) this.rain();
    this.fallDown(time);
    this.things.push(...this.course.until(this.x + AHEAD));
    if (this.fight && !this.boss) this.loot(this.fight);
    this.meet(events);
    this.leaveBehind();
    this.travel(events);

    return events;
  }

  /** Lets LOOK see the run as it will be in so many SECONDS, which are less than one tick, and leaves
   * it as it was. No screen shows its pictures in time with the ticks, and what moves by would
   * seem to stumble. */
  glimpse(seconds: number, look: () => void) {
    if (this.over || this.hatching) return look();

    const time = this.powers.has("slow") ? seconds * SLOWNESS : seconds;
    const { x, height, things } = this;
    const before = things.map((thing) => ({ ...thing }));

    this.x += this.speed * time;
    this.drift(time);
    this.fallDown(time);
    if (!this.grounded) this.height = Math.max(0, height + this.rise * time);

    try {
      look();
    } finally {
      this.x = x;
      this.height = height;
      things.forEach((thing, index) => Object.assign(thing, before[index]));
    }
  }

  /** What is far behind is forgotten, but not that Pyro met it. */
  private leaveBehind() {
    const isAhead = ({ x }: Thing) => x > this.x - BEHIND;

    for (const thing of this.things) {
      if (thing.kind === "hazard" && isOverhead(thing.hazard) && !isAhead(thing)) this.see("ptero");
    }

    this.things = this.things.filter(isAhead);
  }

  private see(creature: Creature, count = 1) {
    this.seen.set(creature, (this.seen.get(creature) ?? 0) + count);
  }

  private wearOff() {
    for (const [power, left] of this.powers) {
      if (left <= TICK) {
        this.powers.delete(power);

        // Coming out of it right in front of a rock would not be fair.
        if (power === "dash" || power === "rex") this.mercy = MERCY;
        if (power === "ride") this.mercy = MERCY * 1.6;
        // Whoever is below comes up wherever that is, and whoever was small may stand close to something.
        if (power === "tiny" || (power === "burrow" && this.ducking)) this.mercy = MERCY;

        if (power === "pack") {
          if (this.chicks === CHICKS) this.families += 1;
          this.chicks = 0;
        }
      } else this.powers.set(power, left - TICK);
    }

    this.mercy = Math.max(0, this.mercy - TICK);
    this.youth = Math.max(0, this.youth - TICK);
    this.comboLeft = Math.max(0, this.comboLeft - TICK);

    if (this.comboLeft === 0) this.combo = 0;
  }

  private move(input: Input, time: number, events: Event[]) {
    const pressed = input.jump && !this.held;

    this.held = input.jump;

    if (this.riding) return this.steer(input, time);

    this.rose = input.duck && (pressed || this.rose);

    const duck = input.duck && !this.rose;

    this.wished = pressed ? EARLY : Math.max(0, this.wished - TICK);

    if (this.grounded && this.wished > 0) {
      this.light = this.happening === "moon";
      this.rise = LEAP;
      this.wished = 0;
      this.flapped = false;
      this.glideLeft = GLIDE_SECONDS;
      events.push({ kind: "jump" });
    } else if (!this.grounded && pressed && this.canFlap) {
      this.rise = Math.max(this.rise, FLAP);
      this.wished = 0;
      this.flapped = true;
      this.flaps += 1;
      events.push({ kind: "flap" });
    }

    this.ducking = duck && this.grounded;
    this.gliding = false;

    if (this.grounded) return;

    if (!input.jump && !this.flapped) this.rise = Math.min(this.rise, HOP);

    this.air += time;
    this.longestAir = Math.max(this.longestAir, this.air);
    this.rise -= GRAVITY * (this.light ? LIGHTNESS : 1) * time;

    if (duck) this.rise = Math.min(this.rise, -DIVE);
    else if (this.flapped && input.jump && this.rise < -GLIDE && this.glideLeft > 0) {
      this.rise = -GLIDE;
      this.glideLeft -= time;
      this.gliding = true;
    }

    this.height += this.rise * time;

    if (this.height <= 0) {
      this.height = 0;
      this.rise = 0;
      this.air = 0;
      events.push({ kind: "land" });
      if (this.powers.has("rex")) this.quake(events);
    }
  }

  private get canFlap() {
    return !this.flapped || (this.powers.has("wings") && this.height < CEILING);
  }

  /** On a ptero the buttons mean up and down. */
  private steer({ jump, duck }: Input, time: number) {
    const wanted = jump ? RIDE.up : duck ? -RIDE.down : -RIDE.rest;
    const most = RIDE.turn * time;

    this.rise += Math.max(-most, Math.min(most, wanted - this.rise));
    this.height += this.rise * time;
    this.ducking = false;
    this.gliding = false;
    this.air = 0;

    if (this.height < RIDE.low || this.height > RIDE.high) {
      this.height = Math.max(RIDE.low, Math.min(RIDE.high, this.height));
      this.rise = 0;
    }
  }

  /** What stands near breaks when Rex lands. */
  private quake(events: Event[]) {
    const isNear = ({ kind, x }: Thing) => kind === "hazard" && x > this.x && x < this.x + QUAKE;

    for (const thing of this.things.filter(isNear)) this.smash(thing as Obstacle, events);

    this.things = this.things.filter((thing) => !isNear(thing));
  }

  /** What a beaten boss still had for Pyro turns into feathers. */
  private loot({ to }: Fight) {
    const isLeft = ({ kind, x }: Thing) =>
      (kind === "hazard" || kind === "ember") && x > this.x && x < to * METER;

    if (!this.things.some(isLeft)) return;

    this.things = this.things.flatMap((thing): Thing[] =>
      isLeft(thing) ? plume(thing.x) : [thing],
    );
  }

  /** Throws an ember at the boss. */
  private strike(boss: Boss, x: number, above: number, events: Event[]) {
    this.thrown += 1;
    this.build(3);
    events.push({ kind: "ember", x, above });

    if (this.boss) return;

    this.beaten.add(boss);
    this.victories += 1;
    if (!this.isScratched) this.cleanVictories += 1;
    this.feathers += SPOILS.feathers;
    this.warming += SPOILS.feathers;
    this.points += SPOILS.points;
    events.push({ kind: "beaten", boss });
  }

  private gild(events: Event[]) {
    const isNear = ({ kind, x }: Thing) =>
      kind === "hazard" && x > this.x - 40 && x < this.x + GILDS;

    this.things = this.things.flatMap((thing): Thing[] => {
      if (!isNear(thing)) return [thing];

      const { x, hazard } = thing as Obstacle;

      this.gilded += 1;
      this.points += 10 * this.multiplier;
      events.push({ kind: "gild", x, above: this.topOf({ x, hazard }) });

      return plume(x);
    });
  }

  /** Lets feathers come down ahead of Pyro. */
  private rain() {
    if (this.seconds < this.rained + RAIN.every) return;

    this.rained = this.seconds;

    const ahead = RAIN.near + noise(Math.round(this.seconds * 100)) * (RAIN.far - RAIN.near);

    this.things.push({ kind: "feather", x: this.x + ahead, above: RAIN.above, falls: true });
  }

  private fallDown(time: number) {
    for (const thing of this.things) {
      if (thing.kind !== "feather" || !thing.falls) continue;

      thing.above = Math.max(RAIN.low, thing.above - RAIN.speed * time);
    }
  }

  /** A Legendary Feather brings Pyro back after the end, small and with a free way ahead. */
  revive(): Event[] {
    if (!this.over || this.isHome) return [];

    this.over = false;
    this.endedBy = undefined;
    this.revived += 1;
    this.settle();
    this.youth = YOUTH.seconds;
    this.mercy = YOUTH.mercy;
    this.rise = HOP;

    return [{ kind: "back" }];
  }

  /** An egg stands still, and so does the land around it. */
  private hatch(egg: Hatching, input: Input): Event[] {
    const pressed = input.jump && !this.held;

    this.held = input.jump;

    const events: Event[] = egg.step(TICK, input.jump, pressed) ? [{ kind: "crack" }] : [];

    if (egg.isOpen) {
      const feathers = Math.max(0, Math.round(egg.left * EARLY_BIRD));

      this.hatching = undefined;
      this.earliest = Math.max(this.earliest, egg.left);
      this.hatched += 1;
      this.feathers += feathers;
      this.youth = YOUTH.seconds;
      this.mercy = YOUTH.mercy;
      this.rise = HOP;
      this.flapped = false;
      events.push({ kind: "hatched", feathers });
    } else if (egg.isLost) {
      this.over = true;
      this.endedBy = this.fellBy;
      events.push({ kind: "end", hazard: this.fellBy! });
    }

    return events;
  }

  /** Some of them do not wait for Pyro to come. */
  private drift(time: number) {
    for (const thing of this.things) {
      if (thing.kind !== "hazard" || thing.x > this.x + WAKES) continue;

      thing.x -= (DRIFTS[thing.hazard] ?? 0) * time;
    }
  }

  private meet(events: Event[]) {
    const gone = new Set<Thing>();

    for (const thing of this.things) {
      if (thing.kind === "hazard") this.face(thing, gone, events);
      else if (this.reaches(thing)) {
        gone.add(thing);

        if (thing.kind === "gift") this.take(thing.power, events);
        else if (thing.kind === "guest") this.greet(thing.guest, thing, events);
        else if (thing.kind === "legend") {
          this.legends += 1;
          this.build(6);
          events.push({ kind: "legend", x: thing.x, above: thing.above });
        } else if (thing.kind === "keepsake") {
          const { keepsake, x, above } = thing;

          events.push({ kind: "keepsake", keepsake, x, above });
        } else if (thing.kind === "ember") {
          if (this.boss) this.strike(this.boss, thing.x, thing.above, events);
        } else this.gather(thing, events);
      }

      if (this.over || this.hatching) break;
    }

    if (gone.size > 0) this.things = this.things.filter((thing) => !gone.has(thing));
  }

  private get tall() {
    return (this.ducking ? REACH.ducking : REACH.standing) * this.size;
  }

  private reaches(thing: { kind: string; x: number; above: number }): boolean {
    const across = thing.x - this.x;
    const { size, tall } = this;
    const middle = this.height + tall / 2;

    if (thing.kind === "feather" && this.powers.has("magnet")) {
      // It pulls them in, so they are seen to fly.
      const distance = Math.hypot(across, thing.above - middle);

      if (distance < MAGNET_REACH && distance > TAKES) {
        const pull = Math.min(1, (900 * TICK) / distance);

        thing.x -= across * pull;
        thing.above -= (thing.above - middle) * pull;
      }
    }

    return (
      across > -REACH.back * size - TAKES &&
      across < REACH.front * size + TAKES &&
      thing.above > this.height - TAKES &&
      thing.above < this.height + tall + TAKES
    );
  }

  private get body(): readonly Box[] {
    return sized(
      POSES[!this.grounded ? "flying" : this.ducking ? "ducking" : "running"],
      this.size,
    );
  }

  private face(obstacle: Obstacle, gone: Set<Thing>, events: Event[]) {
    if (this.riding || this.isBelow) return;

    const { x, hazard } = obstacle;
    const across = x - this.x;
    const gap = gapBetween(this.body, this.height - liftOf(hazard, across), BODIES[hazard], across);

    if (gap === undefined) return;
    if (gap < 0) return this.hit(obstacle, gone, events);

    // Close over the top is brave. Under a high one everybody is close.
    if (gap < NEAR && !this.grounded && !this.passed.has(obstacle) && !this.isSafe) {
      this.passed.add(obstacle);
      this.nears += 1;
      this.points += 15 * this.multiplier;
      this.build(3);
      events.push({ kind: "near" });
    }
  }

  private hit(obstacle: Obstacle, gone: Set<Thing>, events: Event[]) {
    if (this.isStrong) {
      gone.add(obstacle);
      this.smash(obstacle, events);
    } else if (this.mercy > 0) return;
    else this.bear(obstacle, gone, events);
  }

  /** Something hurts, and whatever still protects Pyro takes it. */
  private bear(obstacle: Obstacle, gone: Set<Thing>, events: Event[]) {
    this.isScratched = true;

    if (this.powers.has("egg")) {
      gone.add(obstacle);
      this.powers.delete("egg");
      this.mercy = MERCY;
      this.saves += 1;
      events.push({ kind: "saved" });
    } else if (this.chicks > 0) {
      gone.add(obstacle);
      this.chicks -= 1;
      this.mercy = MERCY;
      if (this.chicks === 0) this.powers.delete("pack");
      events.push({ kind: "saved" });
    } else if (this.warmth === 1) {
      this.fall(obstacle.hazard);
      events.push({ kind: "fallen" });
    } else {
      this.over = true;
      this.endedBy = obstacle.hazard;
      events.push({ kind: "end", hazard: obstacle.hazard });
    }
  }

  /** Where the sparks of something fly from: it may be in the air. */
  private topOf({ x, hazard }: Pick<Obstacle, "x" | "hazard">) {
    return BODIES[hazard][0]![3] + liftOf(hazard, x - this.x);
  }

  private smash({ x, hazard }: Obstacle, events: Event[]) {
    this.smashed += 1;
    this.points += 25 * this.multiplier;
    this.build(2);
    events.push({ kind: "smash", x, above: this.topOf({ x, hazard }) });

    if (this.powers.has("rex")) {
      this.inRex += 1;
      this.bestRex = Math.max(this.bestRex, this.inRex);
    }
  }

  /** Pyro falls, and what counts now is the egg that was kept warm. */
  private fall(hazard: Hazard) {
    this.fellBy = hazard;
    this.hatching = new Hatching(this.hatched);

    // The one from the shop goes first and costs nothing: what the feathers warm stays as warm.
    if (this.isPacked) this.isPacked = false;
    else {
      this.warming = 0;
      this.warmed += 1;
    }

    this.settle();
  }

  /** Nothing goes on after a fall, and nothing stands close. */
  private settle() {
    this.powers.clear();
    this.chicks = 0;
    this.combo = 0;
    this.youth = 0;
    this.height = 0;
    this.rise = 0;
    this.air = 0;
    this.ducking = false;
    this.gliding = false;

    this.things = this.things.filter(
      ({ kind, x }) =>
        kind !== "hazard" || x < this.x - CLEARED.behind || x > this.x + CLEARED.ahead,
    );
  }

  private gather({ x, above, isGold = false }: Feather, events: Event[]) {
    const warmth = (isGold ? GOLD_WORTH : 1) * (this.chicks > 0 ? 2 : 1);
    const worth = (isGold ? GOLD_WORTH : 1) * this.worthOf(x).worth;
    const points = 5 * worth * this.multiplier;
    const count = worth * (this.chicks > 0 ? 2 : 1);

    this.bareMeters ??= this.meters;
    this.feathers += count;

    // Richer feathers are no warmer, or no run would ever end.
    this.warming += warmth;

    if (this.riding) {
      this.inRide += count;
      this.bestRide = Math.max(this.bestRide, this.inRide);
    }

    this.points += points;
    this.build(1);
    events.push({ kind: "feather", x, above, points, isGold });
  }

  private take(power: Power, events: Event[]) {
    // A new one never cuts short what is left of the old one.
    this.powers.set(power, Math.max(this.secondsOf(power), this.powers.get(power) ?? 0));
    this.found.add(power);
    this.taken += 1;
    if (power === "ride") this.see("ptero");

    if (power === "pack") {
      this.chicks = CHICKS;
      this.see("chick", CHICKS);
    }

    if (power === "rex") this.inRex = 0;

    if (power === "ride") {
      this.inRide = 0;
      this.things.push(...this.trail());
    }

    events.push({ kind: "power", power });
  }

  /** A trail of feathers through the sky, up and down, for as long as the ride lasts. */
  private trail(): Feather[] {
    const way = this.speed * this.secondsOf("ride") - TRAIL.from;
    const count = Math.min(TRAIL.most, Math.floor(way / TRAIL.apart));
    const turn = this.x / 97;

    const line = along(count, TRAIL.apart, (far) => 82 + Math.sin(turn + far / 100) * 40);

    return line.map((feather) => ({ ...feather, x: this.x + TRAIL.from + feather.x }));
  }

  private greet(guest: Guest, { x, above }: { x: number; above: number }, events: Event[]) {
    this.bareMeters ??= this.meters;
    this.met.add(guest);
    this.see(guest);
    this.feathers += GUESTS[guest].feathers;
    this.warming += GUESTS[guest].feathers;
    this.build(6);
    events.push({ kind: "guest", guest, x, above });
  }

  private build(by: number) {
    this.combo += by;
    this.comboLeft = COMBO_SECONDS;
    this.bestMultiplier = Math.max(this.bestMultiplier, this.multiplier);
  }

  /** Tells where Pyro has come to. */
  private travel(events: Event[]) {
    const { place, road } = this;
    const stage = stageAt(place);

    if (stage !== this.stage) {
      this.stage = stage;
      events.push({ kind: "grown", stage });
    }

    const worth = worthAt(this.meters);

    if (worth !== this.worth) {
      this.worth = worth;
      events.push({ kind: "worth", worth });
    }

    const zone = zoneAt(place, road).name;

    if (zone !== this.zone) {
      this.zone = zone;
      this.zones.add(zone);

      const chapter =
        this.chapter === undefined ? -1 : CHAPTERS.findIndex((one) => one.zone === zone);

      if (chapter >= 0) events.push({ kind: "chapter", chapter });
      else if (this.meters > 0) events.push({ kind: "zone", zone });
    }

    this.meetBoss(events);

    if (place >= this.course.home) {
      this.isHome = true;
      this.over = true;
      this.settle();
      this.see("chick");
      events.push({ kind: "home" });
    }

    const { happening } = this;

    if (happening === this.spell) return;

    if (happening) events.push({ kind: "spell", spell: happening });
    else this.survived.add(this.spell!);

    this.spell = happening;
  }

  private meetBoss(events: Event[]) {
    const fight = this.course.fightIn(this.x / METER);

    if (fight === this.fight) return this.provoke(events);

    if (this.boss) {
      this.course.repeat(this.place);
      events.push({ kind: "escaped", boss: this.boss });
    }

    this.fight = fight;
    this.thrown = 0;
    this.begun = 0;
    this.isScratched = false;
    if (!fight) return;

    this.see(fight.boss);
    events.push({ kind: "boss", boss: fight.boss });
  }

  /** The boss makes itself heard before each path, and gets angry before each round. */
  private provoke(events: Event[]) {
    const { boss, fight } = this;
    const next = fight?.paths[this.begun];

    if (!boss || next === undefined || this.x + WAKES < next * METER) return;

    const isRound = this.begun > 0 && this.begun % 2 === 0;

    this.begun += 1;
    events.push({ kind: isRound ? "rage" : "attack", boss });
  }

  /** From 0 to 1 and back to 0 while something comes over the land. */
  get strength() {
    const meters = this.x / METER;
    const spell = this.course.spellIn(meters);

    return spell ? Math.min(1, (meters - spell.from) / 12, (spell.to - meters) / 12) : 0;
  }
}
