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

const HIGH = 26;

/** From the glowing skin down to the dark inside, with how thick each layer is, in units. */
const LAYERS = [
  ["#fff3a0", 1.4],
  ["#ffc23e", 3],
  ["#ff8c2b", 6],
  ["#e8503a", 11],
  ["#a8283a", 99],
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

    const isOutrun = run.isStrong || run.riding;
    const wanted =
      run.zone === "beyond" ? NOWHERE : isOutrun ? OUTRUN : run.growth < 1 ? NEARER : NEAR;

    this.front += (wanted - this.front) * Math.min(1, HURRY * seconds);
  }

  draw({ context, height, ground }: View, scale: number, time: number) {
    const front = Math.round(this.front * scale);

    for (let x = 0; x < front + 8 * scale; x += 1) {
      const wave =
        Math.sin(x / (9 * scale) - time * 5) * 2.4 + Math.sin(x / (4 * scale) + time * 3.4) * 1.2;
      const steep = clamp((front + 8 * scale - x) / (22 * scale));
      const top = Math.round(ground - (HIGH + wave) * Math.sqrt(steep) * scale) + 1;

      let from = top;

      for (const [color, thick] of LAYERS) {
        const to = Math.min(height, from + Math.max(1, Math.round(thick * scale)));

        context.fillStyle = color;
        context.fillRect(x, from, 1, to - from);
        from = to;

        if (from >= height) break;
      }
    }
  }
}
