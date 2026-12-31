import type { Speech } from "../hero/speech";
import type { Frame } from "../scripts/clock";
import { drawEgg, drawNest, wobble } from "../world/egg";
import { Landscape } from "../world/landscape";
import { clamp, ease, mix } from "../world/math";
import { drawRaptor } from "../world/raptor";
import { STEP } from "../world/raptor/leg";
import { drawBug, drawFlowers, drawTurtle } from "./props";
import { DUSK, FIRST_DAWN, HATCHED, LAST_DAWN } from "./stages";

/** How long it takes to grow from one chapter to the next, in seconds. */
const SECONDS = 1.7;

/** How much of a span has passed at VALUE, from 0 to 1. */
const passed = (value: number, { from, to }: { from: number; to: number }) =>
  clamp((value - from) / (to - from));

function nightAt(growth: number): number {
  if (growth < FIRST_DAWN.to) return 1 - ease(passed(growth, FIRST_DAWN));
  if (growth < LAST_DAWN.from) return ease(passed(growth, DUSK));

  return 1 - ease(passed(growth, LAST_DAWN));
}

/** The picture of the story: an egg hatches, and what comes out grows up, runs, and comes home. */
export class Growth {
  private readonly landscape: Landscape;

  private value = 0;
  private from = 0;
  private goal = 0;
  /** How much of the way from FROM to GOAL is done, from 0 to 1. */
  private way = 1;
  private phase = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly speech: Speech,
  ) {
    this.landscape = new Landscape(canvas, {
      lights: { wide: 0.22, narrow: 0.5 },
      volcano: { wide: 0.54, narrow: 0.2 },
      bare: true,
    });
  }

  growTo(goal: number, atOnce: boolean) {
    this.from = this.value;
    this.goal = goal;
    this.way = atOnce ? 1 : 0;
  }

  /** COVERED is how many screen pixels at the top belong to the card. */
  draw({ time, step, still }: Frame, cell: number, covered: number) {
    const { landscape } = this;
    const { view } = landscape;
    const before = this.value;

    landscape.fit(cell);
    view.follow(step);
    this.way = Math.min(1, this.way + step / SECONDS);
    this.value = mix(this.from, this.goal, ease(this.way));

    const { value } = this;
    const speed = still ? 0 : Math.abs(value - before) / Math.max(step, 0.01);

    view.night = nightAt(value);
    landscape.toNight = value > 3 && value < LAST_DAWN.from;

    const ending = ease((value - 4.9) / 0.6);
    const full = this.fullScale(covered / cell);
    const narrowed = view.narrow ? 1 - ending * 0.36 : 1;
    const scale = mix(full * 0.55, full, ease((value - 2) / 2.2)) * narrowed;
    const x = Math.round(view.width * 0.5 - ending * 40 * scale);

    if (before < HATCHED && value >= HATCHED && !still) {
      landscape.particles.burst(view.width * 0.5, view.ground - 14 * view.unit, 60);
    }

    if (!still && value >= HATCHED && value < 5.3) {
      const turn = step * (6 + Math.min(5, speed * 3));

      this.phase += turn;
      view.offset += ((turn * STEP) / Math.PI) * scale;
    }

    landscape.drawBehind(time, !still);

    if (value < HATCHED) this.drawEggOnly(x, full, time, still || speed > 0.1, still);
    else this.drawRaptor(x, scale, time);

    this.drawCompany(scale, time);
    landscape.drawInFront(x, 120 * scale, time);

    this.speech.moveTo((x + 34 * scale) * cell, (view.ground - 74 * scale) * cell);
  }

  /** The raptor is as tall as the card above leaves room for. */
  private fullScale(covered: number): number {
    const { view } = this.landscape;
    const { width, height, ground, unit, narrow } = view;
    const free = Math.max(34, ground - covered - 30 * unit);
    const share = innerWidth < 900 ? 0.36 : 0.46;

    return Math.min(free / 74, (height * share) / 66, (width * (narrow ? 0.9 : 0.56)) / 142);
  }

  private drawEggOnly(x: number, scale: number, time: number, moving: boolean, still: boolean) {
    const { context, night } = this.landscape.view;
    const ground = this.landscape.view.ground + 1;
    const strength = 0.08 + this.value * 0.07;
    const shaking = moving ? Math.sin(time * 22) * strength : wobble(time, 2.6, 22, strength);

    drawNest(context, x, ground + 2, Math.round(scale * 54), night);

    drawEgg(context, x, ground - scale * 5, scale * 0.82, {
      night,
      tilt: still ? 0 : shaking,
      crack: clamp((this.value - 0.55) / 1.05),
      peek: time % 3.4 > 0.2,
    });
  }

  private drawRaptor(x: number, scale: number, time: number) {
    const { value } = this;
    const { view } = this.landscape;
    const { context, night } = view;
    const ground = view.ground + 1;
    const isHome = value > 4.95;
    const isHopping = value > 2.8 && value < 3.75;
    const hop = isHopping ? Math.max(0, Math.sin(time * 3)) : 0;

    if (isHome) {
      const arrival = ease((value - 4.95) / 0.55);
      const nest = mix(view.width + 30, x + 80 * scale, arrival);

      drawNest(context, nest, ground + 1, Math.round(scale * 42), night);

      drawEgg(context, nest, ground - scale * 4, scale * 0.48, {
        night,
        tilt: wobble(time, 2, 20),
      });
    }

    const pose = {
      age: clamp((value - 2) / 2.2),
      phase: this.phase,
      stride: value < 5.3 ? 1 : 0,
      shell: value < 2.75,
      look: value < 2.8 ? Math.sin(time * 2) * 0.6 : isHome ? 0.7 : 0,
      jaw: this.speech.isTalking ? 0.55 : 0,
      flap: hop ? 0.5 + Math.sin(time * 24) * 0.5 : 0,
      blink: time % 3.3 < 0.13,
      sway: time * 1.6,
    };

    drawRaptor(context, x, ground - hop * 11 * scale, scale, pose, { night });
  }

  /** Whoever else is in the picture: a bug, a turtle, and the flowers at the end. */
  private drawCompany(scale: number, time: number) {
    const { value } = this;
    const { view } = this.landscape;
    const { width, unit } = view;
    const ground = view.ground + 1;

    if (value > 1.95 && value < 2.9) {
      const x = width * 0.5 + scale * 66 + Math.sin(time * 1.7) * 8 * unit;
      const y = ground - scale * 44 - Math.abs(Math.sin(time * 5)) * 7 * unit;

      drawBug(view, x, y, time);
    }

    const slow = Math.min(clamp((value - 4.16) / 0.16), clamp((4.6 - value) / 0.2));

    if (slow > 0) {
      const size = Math.max(1, Math.round(scale * 1.6));
      const place = Math.min(width * 0.5 + 105 * scale, width - 9 * size);

      drawTurtle(view, mix(width + 40, place, ease(slow)), ground, size, time);
    }

    if (value > LAST_DAWN.from) {
      drawFlowers(view, ground, scale, clamp((value - 5.05) / 0.55), time);
    }
  }
}
