import { clamp } from "../world/math";
import type { Landscape } from "../world/landscape";
import { drawRaptor } from "../world/raptor";
import { STEP } from "../world/raptor/leg";
import type { Place } from "../world/sky";
import type { Eruption } from "./eruption";

/** How many turns of its legs Pyro makes in a second at full speed, in radians. */
const PACE = 7.4;

/** How much of the way its head turns in one usual step. */
const TURN = 0.16;

const JUMP_SECONDS = 1 / 1.5;

/** Pyro, who runs through the landscape, stops now and then, and watches the pointer. */
export class Pyro {
  /** Where the mouth was in the last picture. */
  mouth: Place = { x: 0, y: 0 };

  private phase = 0;
  private speed = 1;
  private wanted = 1;
  private changesIn = 7;
  /** From 1, taking off, to 0, back on the ground. */
  private leap = 0;
  private look = 0;
  private jaw = 0;
  private scare = 0;
  private steps = 0;

  constructor(private readonly landscape: Landscape) {}

  get x() {
    const { view } = this.landscape;

    return Math.round(view.width * (view.narrow ? 0.62 : 0.7));
  }

  get scale() {
    const { width, height, narrow } = this.landscape.view;

    return Math.min(3.2, (height * 0.47) / 66, (width * (narrow ? 0.98 : 0.56)) / 142);
  }

  /** How high above the ground the feet are. */
  get lift() {
    return Math.sin(clamp(this.leap) * Math.PI) * 15 * this.landscape.view.unit;
  }

  stopFor(seconds: number) {
    this.wanted = 0;
    this.changesIn = seconds;
  }

  runFor(seconds: number) {
    this.wanted = 1;
    this.changesIn = seconds;
  }

  jump() {
    if (this.leap <= 0) this.leap = 1;

    this.jaw = 1;
  }

  /** Stops and ducks, as whoever remembers a falling star would. */
  duck() {
    this.stopFor(2.6);
    this.scare = 1;
  }

  update(step: number) {
    this.changesIn -= step;

    if (this.changesIn < 0) {
      if (this.wanted) this.stopFor(2 + Math.random() * 1.6);
      else this.runFor(7 + Math.random() * 6);
    }

    this.speed += (this.wanted - this.speed) * Math.min(1, step * 4.5);

    if (Math.abs(this.wanted - this.speed) < 0.02) this.speed = this.wanted;

    const slowest = this.speed > 0 ? 0.25 : 0;
    const turn = step * PACE * Math.max(this.speed, slowest);

    this.phase += turn;
    this.landscape.view.offset += ((turn * STEP) / Math.PI) * this.scale * this.speed;

    if (this.leap > 0) this.leap -= step / JUMP_SECONDS;

    this.jaw = Math.max(0, this.jaw - step * 1.1);
    this.scare = Math.max(0, this.scare - step / 2.4);
    this.kickDust();
  }

  /** POINTER is where the visitor points across the picture, from 0 to 1, if they do. */
  draw(time: number, still: boolean, eruption: Eruption, pointer: number | undefined) {
    const { view } = this.landscape;
    const { mood } = eruption;
    const isScared = this.scare > 0;
    const isInAir = this.lift > 0;

    let target = 0;

    if (mood.looksBack) target = -1;
    else if (isScared) target = 1.2;
    else if (pointer !== undefined) {
      target = clamp((pointer * view.width - this.x) / (view.width * 0.4), -1, 1);
    }

    this.look += (target - this.look) * (still ? 1 : 1 - (1 - TURN) ** view.pace);

    const pose = {
      phase: this.phase,
      stride: isInAir ? 0.7 : this.speed,
      look: this.look,
      jaw: mood.hasMouthful ? 0 : Math.max(this.jaw, mood.isProud ? 0.5 : 0),
      flap: isInAir ? 0.55 + Math.sin(time * 22) * 0.45 : mood.ruffled ? 0.12 : 0,
      blink: time % 3.7 < 0.13,
      sway: time * 1.6,
      crouch: isScared || mood.isAfraid ? 0.3 : 0,
    };

    const feet = view.ground + 1 - this.lift;
    const [x, y] = drawRaptor(view.context, this.x, feet, this.scale, pose, { night: view.night });

    this.mouth = { x, y };
  }

  private kickDust() {
    const steps = Math.floor(this.phase / Math.PI);

    if (steps === this.steps || this.speed <= 0.5 || this.leap > 0) return;

    const { view, particles } = this.landscape;

    this.steps = steps;
    particles.kick(this.x + 8 * this.scale, view.ground - 1);
  }
}
