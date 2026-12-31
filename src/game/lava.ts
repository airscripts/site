import { clamp } from "../world/math";
import type { View } from "../world/view";
import type { Run } from "./run";

/** How far the front of the lava is from the left edge, in units. */
const NEAR = 14;
const NEARER = 30;
const OUTRUN = -14;
const NOWHERE = -60;

/** How quickly it moves to where it should be: a part of the way in each second. */
const HURRY = 1.8;

/** Units in a second, once nobody runs away any more. */
const FLOOD = 90;

/** How high it stands, how long its rounded front is, and how thick it lies on the ground. */
const HIGH = 26;
const NOSE = 20;
const FLOOR = 2.4;

/** From the glowing skin down to the inside, with how thick each layer is, in units. */
const LAYERS = [
  ["#6b2014", 0.8],
  ["#fff3a0", 1.6],
  ["#ffc23e", 3],
  ["#ff8c2b", 6],
  ["#e8503a", 9],
  ["#c43a3a", 99],
] as const;

/** The lava that comes after Pyro. It only follows: what is on the way ends a run, and the lava shows
 * how much time an egg has left. */
export class Lava {
  /** How far it has come, in units from the left edge. */
  front = NOWHERE;
  private run: Run | undefined;

  /** Moves on by SECONDS, where Pyro stands STAND units from the left edge. */
  follow(run: Run, seconds: number, stand: number) {
    // Each run begins ahead of it, wherever the last one ended.
    if (run !== this.run) {
      this.run = run;
      this.front = NOWHERE;
    }

    if (run.hatching) {
      this.front = NEAR + (stand - 24 - NEAR) * (1 - run.hatching.hope);
      if (!run.over) return;
    }

    if (run.over) {
      this.front = Math.min(this.front + FLOOD * seconds, stand + 40);

      return;
    }

    const isOutrun = run.isStrong || run.riding || run.chicks > 0;
    const wanted =
      run.zone === "beyond" ? NOWHERE : isOutrun ? OUTRUN : run.growth < 1 ? NEARER : NEAR;

    this.front += (wanted - this.front) * Math.min(1, HURRY * seconds);
  }

  draw({ context, ground }: View, scale: number, time: number) {
    const front = Math.round(this.front * scale);
    const tip = front + 8 * scale;

    if (tip <= 0) return;

    this.glow(context, ground, tip, scale, time);

    // It flows over the ground and never cuts into it, so both keep their own edge.
    const floor = ground + Math.round(FLOOR * scale);

    for (let x = 0; x < tip; x += 1) {
      const wave =
        Math.sin(x / (9 * scale) - time * 5) * 2.2 + Math.sin(x / (4 * scale) + time * 3.4) * 1.1;
      const near = clamp((tip - x) / (NOSE * scale));
      const high = (HIGH + wave * near) * Math.sqrt(1 - (1 - near) ** 2);
      const bottom = floor - Math.round((1 - near) ** 3 * FLOOR * scale);

      let from = Math.min(bottom - 1, Math.round(ground - high * scale));

      for (const [color, thick] of LAYERS) {
        const to = Math.min(bottom, from + Math.max(1, Math.round(thick * scale)));

        context.fillStyle = color;
        context.fillRect(x, from, 1, to - from);
        from = to;

        if (from >= bottom) break;
      }

      context.fillStyle = LAYERS[0][0];
      context.fillRect(x, bottom, 1, Math.max(1, Math.round(0.8 * scale)));
    }

    // Darker crusts drift along on it.
    context.fillStyle = "#8a2433";

    for (let crust = 0; crust * 34 < this.front - 16; crust += 1) {
      const x = Math.round((crust * 34 + 6 + Math.sin(time * 1.3 + crust) * 3) * scale);
      const y = Math.round(ground - (5 + ((crust * 5) % 8)) * scale);

      context.fillRect(x, y, Math.round(9 * scale), Math.max(1, Math.round(1.6 * scale)));
    }
  }

  /** The light that it throws ahead on the ground, in steps. */
  private glow(
    context: CanvasRenderingContext2D,
    ground: number,
    tip: number,
    scale: number,
    time: number,
  ) {
    const far = 30 + Math.sin(time * 4) * 3;

    for (const part of [1, 0.66, 0.36]) {
      context.fillStyle = "rgb(255 140 43 / 26%)";
      context.fillRect(0, ground + 1, Math.round(tip + far * part * scale), Math.round(3 * scale));
    }
  }
}
