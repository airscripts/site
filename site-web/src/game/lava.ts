import { drawLava } from "../world/lava";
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

    // It never comes as far as the valley.
    if (run.isHome) {
      this.front = NOWHERE;

      return;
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

  draw(view: View, scale: number, time: number) {
    drawLava(view, this.front, scale, time);
  }
}
