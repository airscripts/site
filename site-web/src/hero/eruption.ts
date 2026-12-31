import { mix, smooth } from "../world/math";
import { YELLOW } from "../world/palette";
import type { Landscape } from "../world/landscape";
import { drawFlame } from "../world/volcano";
import type { Pyro } from "./pyro";
import type { Speech } from "./speech";

/** What happens when, in seconds after the volcano was woken. */
const TREMBLE = 0.1;
const FEAR = 0.9;
const THROW = 2.3;
const JUMP = 3.05;
const CATCH = 3.45;
const SWALLOW = 4.15;
const RUN = 4.7;
const END = 8;

/** Pyroraptor means fire thief: the volcano erupts, and Pyro steals a flame. */
export class Eruption {
  /** Seconds since it began, or nothing while the volcano sleeps. */
  private at: number | undefined;

  constructor(
    private readonly landscape: Landscape,
    private readonly pyro: Pyro,
    private readonly speech: Speech,
  ) {}

  get isRunning() {
    return this.at !== undefined;
  }

  start() {
    this.at ??= 0;
  }

  /** Moves on by STEP seconds. */
  update(step: number) {
    if (this.at === undefined) return;

    const before = this.at;
    const now = before + step;
    const reached = (moment: number) => before < moment && now >= moment;
    const { landscape, pyro, speech } = this;
    const { volcano, particles } = landscape;
    const { mouth } = pyro;

    this.at = now;
    volcano.heat = smooth(0.4, 1, now) * (1 - smooth(4.4, 6.2, now));

    if (now > 0.6 && now < 4.4 && Math.random() < step * 11) {
      particles.throwStone(landscape.crater);
    }

    this.shake(now);

    if (reached(TREMBLE)) pyro.stopFor(99);
    if (reached(FEAR)) speech.say("Uh oh.", 1.2);
    if (reached(JUMP)) pyro.jump();
    if (reached(CATCH)) particles.burst(mouth.x, mouth.y, 34);
    if (reached(4)) speech.answer("Pyroraptor. It means fire thief.", 3.2);

    if (reached(SWALLOW)) {
      for (let puff = 0; puff < 6; puff += 1) {
        volcano.puffs.push({
          x: mouth.x + puff,
          y: mouth.y - puff,
          life: 0.3 + puff * 0.07,
          size: 0.45,
          speed: 0.7,
        });
      }
    }

    if (reached(RUN)) pyro.runFor(99);
    if (reached(7.6)) speech.say("Worth it.");
    if (reached(END)) this.stop();
  }

  /** How Pyro looks while it happens. */
  get mood() {
    const now = this.at ?? -1;

    return {
      looksBack: now > 0.3 && now < 3.4,
      isAfraid: now > 0.6 && now < 2.9,
      isProud: now > CATCH && now < SWALLOW,
      hasMouthful: now > SWALLOW && now < 6,
      ruffled: now > 0.6 && now < 3,
    };
  }

  /** The flame on its way to Pyro, and then in its mouth. */
  draw(time: number, still: boolean) {
    const now = this.at;

    if (now === undefined) return;

    const { view, particles, crater } = this.landscape;
    const { mouth, scale } = this.pyro;

    if (now > THROW && now < CATCH) {
      const t = (now - THROW) / (CATCH - THROW);
      const x = mix(crater.x, mouth.x, t);
      const y = mix(crater.y, mouth.y, t) - Math.sin(t * Math.PI) * view.height * 0.2;

      drawFlame(view.brush, x, y, 1.2 * view.unit, time);

      if (Math.random() < 0.8 * view.pace) {
        particles.add({ x, y, speedX: 0, speedY: -0.1, size: 1, life: 0.3, color: "#ff9a2e" });
      }
    }

    if (!this.mood.isProud) return;

    const size = 1 - ((now - CATCH) / 0.7) * 0.6;

    drawFlame(view.brush, mouth.x - scale * 4, mouth.y, size * view.unit, time);

    if (still || Math.random() >= 0.5 * view.pace) return;

    particles.add({
      x: mouth.x,
      y: mouth.y - 3,
      speedX: -1.2 - Math.random(),
      speedY: -0.4 - Math.random() * 0.4,
      size: 1,
      life: 0.2,
      color: Math.random() < 0.5 ? YELLOW : "#ff7a3c",
    });
  }

  private shake(now: number) {
    const { canvas, cell } = this.landscape.view;
    const x = Math.round(Math.sin(now * 47)) * cell;
    const y = Math.round(Math.cos(now * 39)) * cell;

    canvas.style.translate = now < 4 ? `${x}px ${y}px` : "";
  }

  private stop() {
    this.at = undefined;
    this.pyro.runFor(5);
    this.landscape.volcano.heat = 0;
    this.landscape.particles.clearStones();
    this.landscape.view.canvas.style.translate = "";
  }
}
