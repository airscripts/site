import { BEAST_FRAMES } from "../world/beasts";
import { YELLOW } from "../world/palette";
import type { Particles } from "../world/particles";
import type { View } from "../world/view";
import type { Boss } from "./bosses";
import type { Run } from "./run";
import { ember, EMBER_FRAMES } from "./signs";
import type { Sprites } from "./sprites";

/** How far it stands from the right edge, and how far from Pyro at most, in units. */
const EDGE = 74;
const REACH = 500;

/** From this distance on, one sees early enough what it throws, so things may come from behind it. */
const FAR = 400;

/** One picture ahead of time for so many that are shown. */
const PREPARES = 3;

/** How long it takes to come and to go, and how long an ember flies, in seconds. */
const ARRIVES = 0.9;
const FLIGHT = 0.32;
const HURTS = 0.4;

/** How long it lunges when it throws something, and how long it rears up when it gets angry. */
const MOVES = { attack: 0.5, rage: 1.1 };

/** An angry one glows: so many sparks a second for each round. */
const GLOWS = 16;
const GLOW = [YELLOW, "#ff7a3c", "#ff5c9f"];

interface Place {
  view: View;
  scale: number;
  stand: number;
}

/** Shows the boss: how it comes, how it is hit, and how it leaves. */
export class Foe {
  private boss: Boss | undefined;
  /** From 0, not there, to 1, in its place. */
  private here = 0;
  private hurt = 0;
  private isBeaten = false;
  private move: { kind: keyof typeof MOVES; left: number } | undefined;
  private round = 0;
  private flights: { age: number; from: number }[] = [];
  private run: Run | undefined;
  private drawn = 0;

  constructor(private readonly sprites: Sprites) {}

  /** An ember leaves Pyro at the height FROM, in units. */
  throw(from: number) {
    this.flights.push({ age: 0, from });
  }

  /** It moves when it throws something, and more so when it gets angry. */
  act(kind: keyof typeof MOVES) {
    this.move = { kind, left: MOVES[kind] };
  }

  follow(run: Run, step: number) {
    if (run !== this.run) {
      this.run = run;
      this.here = 0;
      this.flights = [];
      this.move = undefined;
    }

    if (this.move) {
      this.move.left -= step;
      if (this.move.left <= 0) this.move = undefined;
    }

    if (run.boss) {
      this.boss = run.boss;
      this.isBeaten = false;
      this.round = run.round;
    } else if (this.flights.length === 0) this.isBeaten ||= run.health === 0;

    const isStaying = run.boss !== undefined || this.flights.length > 0;
    const by = step / ARRIVES;

    this.here = Math.max(0, Math.min(1, this.here + (isStaying ? by : -by)));
    this.hurt = Math.max(0, this.hurt - step);

    for (const flight of this.flights) flight.age += step;

    if (this.flights.some(({ age }) => age >= FLIGHT)) this.hurt = HURTS;
    this.flights = this.flights.filter(({ age }) => age < FLIGHT);
  }

  /** Where it stands in the picture. */
  private at({ view, scale, stand }: Place) {
    const place = Math.min(view.width - EDGE * scale, stand + REACH * scale);

    // Quickly at first, and then slower.
    return place + (1 - this.here) ** 2 * (EDGE * 3 * scale + view.width - place);
  }

  /** Whether it stands far enough away to hide what comes. */
  isFar(place: Place) {
    return this.here > 0 && this.at(place) - place.stand > FAR * place.scale;
  }

  /** What is further away than this has not been thrown yet. */
  edge(place: Place) {
    return this.isFar(place) ? this.at(place) : Infinity;
  }

  /** Such a picture takes long to paint, so they are made before the boss is there. */
  prepare(run: Run, { night }: View) {
    if (!run.coming) return;

    this.drawn += 1;

    if (this.drawn % PREPARES === 0) {
      this.sprites.prepareBoss(run.coming, (this.drawn / PREPARES) % BEAST_FRAMES, night);
    }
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

  /** How far its move takes it towards Pyro and up, in units. */
  private get stir() {
    if (!this.move) return { ahead: 0, up: 0 };

    const { kind, left } = this.move;
    const part = 1 - left / MOVES[kind];

    // An angry one stamps twice.
    if (kind === "rage") return { ahead: 10, up: Math.abs(Math.sin(part * Math.PI * 2)) * 24 };

    return { ahead: Math.sin(part * Math.PI) * 34, up: Math.sin(part * Math.PI) * 5 };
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
    const { ahead, up } = isStill ? { ahead: 0, up: 0 } : this.stir;
    const shove = 14 * (hurt / HURTS) - ahead;

    this.sprites.boss(context, x + shove * scale, ground + 1 - (height + jump + up) * scale, boss, {
      frame,
      night,
    });

    const turn = Math.floor(time * 12) % EMBER_FRAMES;

    for (const { age, from } of this.flights) {
      const part = age / FLIGHT;
      const rise = from + (48 + height * 0.6 - from) * part + Math.sin(part * Math.PI) * 26;

      this.sprites.sign(
        context,
        stand + (x - stand) * part,
        ground - rise * scale,
        `ember ${turn}`,
        () => ember(turn / EMBER_FRAMES),
      );
    }
  }
}
