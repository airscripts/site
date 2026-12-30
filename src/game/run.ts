import {
  Course,
  ERUPTION_EVERY,
  ERUPTION_LASTS,
  eruptsAt,
  type Hazard,
  METER,
  nightAt,
  type Obstacle,
  type Power,
  speedAt,
  type Thing,
} from "./course";

/** The rules move on in steps of this many seconds, so they are the same on every screen. */
export const TICK = 1 / 120;

const GRAVITY = 1650;
const LEAP = 505;
/** Letting go early cuts the leap to this speed. */
const HOP = 235;
const FLAP = 250;
/** While the feathers are spread, Pyro sinks no faster than this. */
const GLIDE = 95;
const GLIDE_SECONDS = 0.7;
const DIVE = 900;

/** A press shortly before the landing, or just after leaving the ground, still counts. */
const EARLY = 0.12;

const REACH = { back: 11, front: 15, standing: 46, ducking: 25 };
const TAKES = 15;
const NEAR = 9;

/** How far ahead things appear, and how far behind they are forgotten. */
const AHEAD = 900;
const BEHIND = 200;

const COMBO_SECONDS = 3.2;
const COMBO_FOR_EACH = 6;
const BEST_MULTIPLIER = 8;

export const POWER_SECONDS: Record<Power, number> = {
  egg: Infinity,
  magnet: 9,
  dash: 3.4,
  slow: 6,
  double: 10,
};

const MAGNET_REACH = 150;
const DASH_SPEED = 1.55;
const SLOWNESS = 0.62;

/** After a hit that the egg took, nothing hurts for a moment. */
const MERCY = 1.1;

export interface Input {
  jump: boolean;
  duck: boolean;
}

/** What happened in a step, for the sounds, the sparks, and the achievements. */
export type Event =
  | { kind: "jump" | "flap" | "land" | "near" | "eruption" | "calm" | "saved" }
  | { kind: "feather"; x: number; above: number; points: number }
  | { kind: "smash"; x: number; above: number; hazard: Hazard }
  | { kind: "power"; power: Power }
  | { kind: "end"; hazard: Hazard };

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
  /** How often the egg took a hit. */
  saves = 0;
  combo = 0;
  bestMultiplier = 1;
  eruptions = 0;
  readonly found = new Set<Power>();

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
  private erupting = false;

  constructor(readonly seed: number) {
    this.course = new Course(seed);
  }

  get meters() {
    return Math.floor(this.x / METER);
  }

  get night() {
    return nightAt(this.x / METER);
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
    const dash = this.powers.has("dash") ? DASH_SPEED : 1;

    return speedAt(this.x / METER) * dash;
  }

  get score() {
    return this.meters + this.points;
  }

  get isSafe() {
    return this.powers.has("dash") || this.mercy > 0;
  }

  /** Moves on by one TICK and tells what happened. */
  step(input: Input): Event[] {
    if (this.over) return [];

    // Slow time slows all but how quickly the powers run out.
    const time = this.powers.has("slow") ? TICK * SLOWNESS : TICK;
    const events: Event[] = [];

    this.wearOff();
    this.move(input, time, events);
    this.x += this.speed * time;
    this.things.push(...this.course.until(this.x + AHEAD));
    this.meet(events);
    this.things = this.things.filter((thing) => thing.x > this.x - BEHIND);
    this.erupt(events);

    return events;
  }

  private wearOff() {
    for (const [power, left] of this.powers) {
      if (left <= TICK) {
        this.powers.delete(power);

        // Coming out of a dash right in front of a rock would not be fair.
        if (power === "dash") this.mercy = MERCY;
      } else this.powers.set(power, left - TICK);
    }

    this.mercy = Math.max(0, this.mercy - TICK);
    this.comboLeft = Math.max(0, this.comboLeft - TICK);

    if (this.comboLeft === 0) this.combo = 0;
  }

  private move(input: Input, time: number, events: Event[]) {
    const pressed = input.jump && !this.held;

    this.held = input.jump;
    this.rose = input.duck && (pressed || this.rose);

    const duck = input.duck && !this.rose;

    this.wished = pressed ? EARLY : Math.max(0, this.wished - TICK);

    if (this.grounded && this.wished > 0) {
      this.rise = LEAP;
      this.wished = 0;
      this.flapped = false;
      this.glideLeft = GLIDE_SECONDS;
      events.push({ kind: "jump" });
    } else if (!this.grounded && pressed && !this.flapped) {
      this.rise = Math.max(this.rise, FLAP);
      this.wished = 0;
      this.flapped = true;
      events.push({ kind: "flap" });
    }

    this.ducking = duck && this.grounded;
    this.gliding = false;

    if (this.grounded) return;

    if (!input.jump && !this.flapped) this.rise = Math.min(this.rise, HOP);

    this.rise -= GRAVITY * time;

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
      events.push({ kind: "land" });
    }
  }

  private meet(events: Event[]) {
    const gone = new Set<Thing>();

    for (const thing of this.things) {
      if (thing.kind === "hazard") this.face(thing, gone, events);
      else if (this.reaches(thing)) {
        gone.add(thing);

        if (thing.kind === "gift") this.take(thing.power, events);
        else this.gather(thing.x, thing.above, events);
      }

      if (this.over) return;
    }

    if (gone.size > 0) this.things = this.things.filter((thing) => !gone.has(thing));
  }

  private get tall() {
    return this.ducking ? REACH.ducking : REACH.standing;
  }

  private reaches(thing: { kind: string; x: number; above: number }): boolean {
    const across = thing.x - this.x;
    const middle = this.height + this.tall / 2;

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
      across > -REACH.back - TAKES &&
      across < REACH.front + TAKES &&
      thing.above > this.height - TAKES &&
      thing.above < this.height + this.tall + TAKES
    );
  }

  private face(obstacle: Obstacle, gone: Set<Thing>, events: Event[]) {
    const { x, width, height, above, hazard } = obstacle;
    const left = x - width / 2;
    const right = x + width / 2;
    const isOver = this.x + REACH.front > left && this.x - REACH.back < right;

    if (!isOver) return;

    const over = this.height - (above + height);
    const under = above - (this.height + this.tall);
    const clear = Math.max(over, under);

    if (clear < 0) {
      if (this.powers.has("dash")) {
        gone.add(obstacle);
        this.smashed += 1;
        this.points += 25 * this.multiplier;
        this.build(2);
        events.push({ kind: "smash", x, above: above + height / 2, hazard });
      } else if (this.mercy > 0) return;
      else if (this.powers.has("egg")) {
        gone.add(obstacle);
        this.powers.delete("egg");
        this.mercy = MERCY;
        this.saves += 1;
        events.push({ kind: "saved" });
      } else {
        this.over = true;
        this.endedBy = hazard;
        events.push({ kind: "end", hazard });
      }

      return;
    }

    // Close over the top is brave. Under a high one everybody is close.
    if (over >= 0 && over < NEAR && !this.passed.has(obstacle) && !this.isSafe) {
      this.passed.add(obstacle);
      this.nears += 1;
      this.points += 15 * this.multiplier;
      this.build(3);
      events.push({ kind: "near" });
    }
  }

  private gather(x: number, above: number, events: Event[]) {
    const points = 5 * this.multiplier;

    this.feathers += 1;
    this.points += points;
    this.build(1);
    events.push({ kind: "feather", x, above, points });
  }

  private take(power: Power, events: Event[]) {
    this.powers.set(power, POWER_SECONDS[power]);
    this.found.add(power);
    events.push({ kind: "power", power });
  }

  private build(by: number) {
    this.combo += by;
    this.comboLeft = COMBO_SECONDS;
    this.bestMultiplier = Math.max(this.bestMultiplier, this.multiplier);
  }

  private erupt(events: Event[]) {
    const erupting = eruptsAt(this.x / METER);

    if (erupting === this.erupting) return;

    this.erupting = erupting;

    if (erupting) events.push({ kind: "eruption" });
    else {
      this.eruptions += 1;
      events.push({ kind: "calm" });
    }
  }

  /** From 0 to 1 and back to 0 while the volcano erupts. */
  get heat() {
    const into = (this.x / METER) % ERUPTION_EVERY;

    if (!eruptsAt(this.x / METER)) return 0;

    return Math.min(1, into / 15, (ERUPTION_LASTS - into) / 15);
  }
}
