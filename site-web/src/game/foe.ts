import { BEAST_FRAMES } from "../world/beasts";
import { YELLOW } from "../world/palette";
import type { Particles } from "../world/particles";
import type { View } from "../world/view";
import { clamp, ease } from "../world/math";
import { DRIFTS, FLIES, type Hazard, liftOf, widthOf } from "./bodies";
import { type Boss, BOSSES } from "./bosses";
import type { Obstacle } from "./course";
import type { Run } from "./run";
import { EMBER_FRAMES } from "./signs";
import { hazardSubjects, type Sprites } from "./sprites";
import type { Subject } from "./subjects";

/** How far it stands from the right edge, and how far from Pyro at most, in units. The rest of its
 * tail does not fit, but its head has room to throw something. */
const EDGE = 44;
const REACH = 440;

/** How long it takes to come and to go, and how long an ember flies, in seconds. */
const ARRIVES = 0.9;
const FLIGHT = 0.32;
const HURTS = 0.4;

/** How long it gathers its strength before something comes out of it, and with that is a warning. */
const WINDS = 0.45;

/** How long it takes to throw something, to stomp when something bursts out of the ground, and to
 * rear up when it gets angry. What it does comes at the end of the first WINDS seconds. */
const MOVES = { attack: 0.8, stomp: 0.7, rage: 1.1 };

/** How fast it can move, in units for each second. */
const TURNS = 420;

/** An angry one glows: so many sparks a second for each round. */
const GLOWS = 16;
const GLOW = [YELLOW, "#ff7a3c", "#ff5c9f"];

/** How each thing comes from the boss: thrown or breathed out of its mouth, off its tail, on wings
 * from behind it, as a crack that runs through the ground, or from the sky. All others burst out of
 * the ground at its feet. */
const COMES: Partial<Record<Hazard, "mouth" | "breath" | "tail" | "wing" | "crack" | "sky">> = {
  snowball: "mouth",
  bomb: "mouth",
  fireball: "mouth",
  frost: "breath",
  roar: "breath",
  boulder: "tail",
  high: "wing",
  low: "wing",
  swift: "wing",
  fissure: "crack",
  lava: "crack",
  lake: "crack",
  meteor: "sky",
};

/** Where the mouth of each boss is, or the tail of the one that throws with it: how far ahead of
 * its middle, and how high above the ground, in units. */
const MOUTHS: Record<Boss, { ahead: number; up: number }> = {
  trike: { ahead: 54, up: 30 },
  ptera: { ahead: 60, up: 82 },
  magma: { ahead: 60, up: 66 },
  anky: { ahead: 48, up: 18 },
  rex: { ahead: 62, up: 72 },
  spino: { ahead: 70, up: 68 },
};

const TAIL = { behind: 78, up: 52 };

/** How far ahead of its middle the ground breaks, and how far something needs to be there whole. */
const FEET = 24;
const RISES = 64;

/** So far from Pyro a fish leaps out of the ground. */
const LEAPS = 236;

/** What gathers in the mouth before it comes out. */
const CHARGES: Partial<Record<Hazard, readonly [string, string, string]>> = {
  snowball: ["#3b82c4", "#9fdcf7", "#ffffff"],
  frost: ["#3b82c4", "#9fdcf7", "#ffffff"],
  bomb: ["#5f36a4", "#d68bff", "#ffffff"],
  fireball: ["#e8503a", "#ff9a2e", "#fff3a0"],
  roar: ["#ff5c9f", "#ff9a2e", "#fff3a0"],
};

/** How something that a boss threw is seen on its way to Pyro. */
export interface Arrival {
  /** How much higher than usual it is, in units. */
  above: number;
  /** From 0, still hidden in the ground, to 1. */
  part: number;
  /** Whether it opens to the sides instead of upwards. */
  isFlat?: boolean;
  /** What is further away than this, in units from Pyro, is still inside the boss. */
  mouth?: number;
  /** Whether the boss stands before it. */
  isBehind?: boolean;
}

interface Place {
  view: View;
  scale: number;
  stand: number;
}

/** How fast HAZARD and Pyro come together. */
const closing = (run: Run, hazard: Hazard) => run.speed + (DRIFTS[hazard] ?? 0);

/** All pictures of BOSS, of what it throws, and of what Pyro throws back. A roller is made of what
 * lies around in its land, so it is painted once it is on the way. */
function companyOf(boss: Boss): Subject[] {
  const thrown = new Set(BOSSES[boss].rounds.flat(2));

  thrown.delete("roller");

  return [
    ...Array.from({ length: BEAST_FRAMES }, (_, frame): Subject => ({ kind: "boss", boss, frame })),
    ...Array.from({ length: EMBER_FRAMES }, (_, frame): Subject => ({ kind: "ember", frame })),
    ...[...thrown].flatMap((hazard) => hazardSubjects(hazard, "meadow")),
  ];
}

/** Shows the boss: how it comes, how it is hit, and how it leaves. */
export class Foe {
  private boss: Boss | undefined;
  /** From 0, not there, to 1, in its place. */
  private here = 0;
  private hurt = 0;
  private isBeaten = false;
  private move: { kind: keyof typeof MOVES; left: number } | undefined;
  private charge: { hazard: Hazard; left: number } | undefined;
  private round = 0;
  /** How far its move has taken it towards Pyro and up, in units. */
  readonly stir = { ahead: 0, up: 0 };
  private last = 0;
  /** What it threw already. */
  private readonly launched = new WeakSet<Obstacle>();
  private flights: { age: number; from: number }[] = [];
  private run: Run | undefined;
  /** Whether it stays where it is, for whoever wants less motion. */
  private isStill = false;

  constructor(private readonly sprites: Sprites) {}

  /** An ember leaves Pyro at the height FROM, in units. */
  throw(from: number) {
    this.flights.push({ age: 0, from });
  }

  /** It moves when it throws something, and more so when it gets angry. */
  act(kind: keyof typeof MOVES) {
    this.move = { kind, left: MOVES[kind] };
  }

  follow(run: Run, step: number, isStill: boolean) {
    this.isStill = isStill;

    if (run !== this.run) {
      this.run = run;
      this.here = 0;
      this.last = run.x;
      this.flights = [];
      this.move = undefined;
      this.charge = undefined;
      this.stir.ahead = 0;
      this.stir.up = 0;
    }

    // It waits for the egg, because the fall took away what it was about to throw.
    if (run.hatching) {
      this.move = undefined;
      this.charge = undefined;
    }

    // Its moves keep the time of the run, which can be slower than that of the visitor.
    const passed = Math.min(step * 2, (run.x - this.last) / run.speed);

    this.last = run.x;

    if (this.charge) {
      this.charge.left -= passed;
      if (this.charge.left <= 0) this.charge = undefined;
    }

    if (this.move) {
      this.move.left -= passed;
      if (this.move.left <= 0) this.move = undefined;
    }

    if (run.boss) {
      this.boss = run.boss;
      this.isBeaten = false;
      this.round = run.round;
    } else if (this.flights.length === 0) this.isBeaten ||= run.health === 0;

    // One move can end another one, and still it never leaps.
    const { ahead, up } = this.wanted;
    const most = TURNS * step;

    this.stir.ahead += clamp(ahead - this.stir.ahead, -most, most);
    this.stir.up += clamp(up - this.stir.up, -most, most);

    // Whoever is beaten throws nothing any more.
    if (!run.boss) this.charge = undefined;

    const isStaying = run.boss !== undefined || this.flights.length > 0;
    const by = step / ARRIVES;

    this.here = Math.max(0, Math.min(1, this.here + (isStaying ? by : -by)));
    this.hurt = Math.max(0, this.hurt - step);

    for (const flight of this.flights) flight.age += step;

    if (this.flights.some(({ age }) => age >= FLIGHT)) this.hurt = HURTS;
    this.flights = this.flights.filter(({ age }) => age < FLIGHT);
  }

  /** Where it stands in the picture once it is there. */
  private home({ view, scale, stand }: Place) {
    return Math.min(view.width - EDGE * scale, stand + REACH * scale);
  }

  /** Where it is now. */
  private at(where: Place) {
    const { view, scale } = where;
    const place = this.home(where);

    // Quickly at first, and then slower.
    return place + (1 - this.here) ** 2 * (EDGE * 3 * scale + view.width - place);
  }

  /** Whether something gathers in its mouth. */
  get isWarning() {
    return this.charge !== undefined;
  }

  /** How much of the way to the front it has come, for whoever makes room for it. */
  get presence() {
    return ease(this.here);
  }

  /** How THING comes out of the boss, ACROSS units from Pyro, or nothing while it is not there. The
   * rules know nothing of this: when it matters, it is where they have it. */
  arrival(thing: Obstacle, across: number, run: Run, place: Place): Arrival | undefined {
    const { hazard } = thing;
    const { boss } = this;
    const way = COMES[hazard] ?? "ground";

    if (!boss || way === "sky") return { above: 0, part: 1 };

    const middle = (this.home(place) - place.stand) / place.scale;
    const { ahead, up } = MOUTHS[boss];
    const mouth = middle - ahead - this.stir.ahead;
    const half = widthOf(hazard) / 2;
    const isSpat = way === "mouth" || way === "breath";

    const start = isSpat
      ? middle - ahead + half
      : way === "tail"
        ? middle + TAIL.behind
        : // A fish leaps where its bow begins.
          Math.min(middle - FEET, hazard === "fish" ? LEAPS : Infinity);

    if (way !== "wing") this.windUp(thing, isSpat, (across - start) / closing(run, hazard));

    if (way === "wing") return { above: 0, part: 1, isBehind: across > middle - ahead };
    if (across > start) return undefined;

    if (way === "ground" || way === "crack") {
      return {
        above: 0,
        part: ease(clamp((start - across) / RISES)),
        isFlat: way === "crack",
      };
    }

    // Halfway to Pyro it is as high as the rules have it.
    const left = ease(clamp((across / start - 0.55) / 0.45));
    const high = (FLIES[hazard] ?? 0) + liftOf(hazard, across) + (way === "breath" ? 66 : 14);

    if (way === "tail") {
      return {
        above: left * (TAIL.up - high) + Math.sin(left * Math.PI) * 30,
        part: 1,
        isBehind: across > middle,
      };
    }

    return { above: left * (up - high), part: 1, mouth };
  }

  /** Begins to throw THING so early that it is ready when it comes out, in so many SECONDS. */
  private windUp(thing: Obstacle, isSpat: boolean, seconds: number) {
    if (seconds > WINDS || this.launched.has(thing)) return;

    this.launched.add(thing);
    this.act(isSpat || thing.hazard === "boulder" ? "attack" : "stomp");
    if (isSpat) this.charge = { hazard: thing.hazard, left: WINDS };
  }

  /** Such pictures take long to paint, so they are made before the boss is there. Tells whether
   * there was one to paint. */
  prepare(run: Run, { night }: View): boolean {
    return run.coming !== undefined && this.sprites.prepare(companyOf(run.coming), night);
  }

  /** Sparks of anger, and many more of them once it is beaten. */
  glow(place: Place, particles: Particles, step: number) {
    const { boss, here, isBeaten, round } = this;

    if (!boss || here < 0.1) return;
    if (Math.random() > step * GLOWS * (isBeaten ? 4 : round)) return;

    const { view, scale } = place;
    const x = this.at(place) + (Math.random() * 90 - 45) * scale;
    const y = view.ground - (12 + Math.random() * 70) * scale;

    if (isBeaten) return particles.burst(x, y, 9);

    particles.add({
      x,
      y,
      speedX: 0.3,
      speedY: -0.5 - Math.random() * 0.6,
      size: Math.random() < 0.5 ? 2 : 1,
      life: 0,
      color: GLOW[Math.floor(Math.random() * GLOW.length)]!,
    });
  }

  /** How far its move should have taken it towards Pyro and up, in units. */
  private get wanted() {
    if (!this.move || this.isStill) return { ahead: 0, up: 0 };

    const { kind, left } = this.move;
    const part = 1 - left / MOVES[kind];

    // An angry one stamps twice.
    if (kind === "rage") return { ahead: 10, up: Math.abs(Math.sin(part * Math.PI * 2)) * 24 };

    const passed = MOVES[kind] - left;
    const back = clamp(passed / WINDS);
    const forth = clamp((passed - WINDS) / (MOVES[kind] - WINDS));

    // It rises on its legs, and the ground breaks when it comes down.
    if (kind === "stomp") return { ahead: 4, up: Math.sin(back * Math.PI) * 30 };

    // It leans back while it gathers its strength, and then lunges.
    return forth === 0
      ? { ahead: -12 * ease(back), up: 7 * ease(back) }
      : { ahead: -12 + 34 * Math.sin(forth * Math.PI) + 12 * forth, up: 7 * (1 - forth) };
  }

  /** What gathers in its mouth, larger and larger, so one knows what will come. */
  private drawCharge(x: number, y: number, { view, scale }: Place) {
    if (!this.charge) return;

    const { hazard, left } = this.charge;
    const colors = CHARGES[hazard];

    if (!colors) return;

    const { brush } = view;
    const size = (3 + 9 * (1 - left / WINDS)) * scale;

    colors.forEach((color, ring) => {
      const radius = Math.round(size * (1 - ring * 0.3));

      brush.color = color;

      for (let row = -radius; row <= radius; row += 1) {
        const wide = Math.round(Math.sqrt(radius * radius - row * row));

        if (wide > 0) brush.dot(x - wide, y + row, wide * 2, 1);
      }
    });
  }

  draw(place: Place, time: number, isStill: boolean) {
    const { boss, here, hurt } = this;

    if (!boss || here === 0) return;

    const { view, scale, stand } = place;
    const { context, ground, night } = view;
    const x = this.at(place);
    const frame = isStill
      ? 1
      : BEAST_FRAMES - 1 - (Math.floor(time * (11 + this.round * 2)) % BEAST_FRAMES);
    const height = boss === "ptera" ? 30 + (isStill ? 0 : Math.sin(time * 3) * 7) : 0;

    // It steps backwards, as fast as the ground passes. Who is beaten leaves with a jump.
    const jump = this.isBeaten ? Math.sin(here * Math.PI) * 46 : 0;
    const { ahead, up } = this.stir;
    const shove = 14 * (hurt / HURTS) - ahead;

    this.sprites.boss(context, x + shove * scale, ground + 1 - (height + jump + up) * scale, boss, {
      frame,
      night,
    });

    const { ahead: reach, up: lip } = MOUTHS[boss];

    this.drawCharge(x + (shove - reach) * scale, ground - (lip + up) * scale, place);

    const turn = isStill ? 0 : Math.floor(time * 12) % EMBER_FRAMES;

    for (const { age, from } of this.flights) {
      const part = age / FLIGHT;
      const rise = from + (48 + height * 0.6 - from) * part + Math.sin(part * Math.PI) * 26;

      this.sprites.sign(context, stand + (x - stand) * part, ground - rise * scale, {
        kind: "ember",
        frame: turn,
      });
    }
  }
}
