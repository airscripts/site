import { BEAST_FRAMES } from "../world/beasts";
import type { View } from "../world/view";
import type { Boss } from "./bosses";
import type { Run } from "./run";
import { ember } from "./signs";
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
  private flights: { age: number; from: number }[] = [];
  private run: Run | undefined;
  private drawn = 0;

  constructor(private readonly sprites: Sprites) {}

  /** An ember leaves Pyro at the height FROM, in units. */
  throw(from: number) {
    this.flights.push({ age: 0, from });
  }

  follow(run: Run, step: number) {
    if (run !== this.run) {
      this.run = run;
      this.here = 0;
      this.flights = [];
    }

    if (run.boss) {
      this.boss = run.boss;
      this.isBeaten = false;
    } else if (this.flights.length === 0) this.isBeaten = run.health === 0;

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

  draw(place: Place, time: number, isStill: boolean) {
    const { boss, here, hurt } = this;

    if (!boss || here === 0) return;

    const { view, scale, stand } = place;
    const { context, ground, night } = view;
    const x = this.at(place);
    const frame = isStill ? 1 : BEAST_FRAMES - 1 - (Math.floor(time * 11) % BEAST_FRAMES);
    const height = boss === "ptera" ? 30 + (isStill ? 0 : Math.sin(time * 3) * 7) : 0;

    // It steps backwards, as fast as the ground passes. Who is beaten leaves with a jump.
    const jump = this.isBeaten ? Math.sin(here * Math.PI) * 46 : 0;
    const shove = hurt > 0 ? 9 * (hurt / HURTS) : 0;
    const isBlinking = hurt > 0 && !isStill && (time * 14) % 1 < 0.4;

    if (!isBlinking) {
      this.sprites.boss(context, x + shove * scale, ground + 1 - (height + jump) * scale, boss, {
        frame,
        night,
      });
    }

    for (const { age, from } of this.flights) {
      const part = age / FLIGHT;
      const up = from + (48 + height * 0.6 - from) * part + Math.sin(part * Math.PI) * 26;

      this.sprites.sign(context, stand + (x - stand) * part, ground - up * scale, "ember", ember);
    }
  }
}
