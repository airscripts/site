import { drawEgg, drawNest, wobble } from "../egg";
import { clamp, ease, mix } from "../math";
import { drawBlades, drawForest, paintPalm } from "../plants";
import { drawRaptor } from "../raptor";
import type { View } from "../view";
import { Walk } from "../walk";
import { drawTurf } from "./stage";

/** Where the three palms stand, as parts of the width. */
const PALMS = [0.1, 0.34, 0.86] as const;

/** Out of the picture on the left, in units. */
const START = -60;

/** The last picture: Pyro comes home while the page ends. */
export class Ending {
  private palms: HTMLCanvasElement[] = [];
  private walk = new Walk(START);

  /** SEEN says how much of the picture is on the screen, from 0 to 1. */
  draw(view: View, time: number, seen: number, still: boolean) {
    const { context, width, height, ground, night } = view;
    const scale = Math.min(height / 84, width / 176);
    const home = width * (view.narrow ? 0.74 : 0.62);
    const goal = clamp(seen);

    view.prepare(() => {
      const unit = view.unit;

      // Smaller palms leave the sky to the page above.
      view.unit = unit * 0.72;
      this.palms = ([0, 1, 2] as const).map((index) => paintPalm(view, index));
      view.unit = unit;
    });

    const place = mix(START, home / scale - 74, ease(goal * 1.05));

    if (still) this.walk = new Walk(place);
    else this.walk.to(place, time);

    const { at, phase } = this.walk;
    const stride = Math.abs(this.walk.stride);

    context.clearRect(0, 0, width, height);
    this.drawLand(view);

    drawNest(context, home, ground + 2, Math.round(scale * 46), night);

    drawEgg(context, home, ground - scale * 5, scale * 0.46, {
      night,
      tilt: still ? 0 : wobble(time, 3, 18),
    });

    const pose = {
      phase,
      stride,
      sway: time * 1.6,
      blink: time % 3.3 < 0.12,
      look: (1 - stride) * 0.5,
      jaw: goal > 0.97 && stride === 0 && time % 5 < 0.9 ? 0.5 : 0,
    };

    drawRaptor(context, Math.round(at * scale), ground + 1, scale, pose, { night });
    drawBlades(view, width / 2, width / 2);
  }

  private drawLand(view: View) {
    const { context, width, height } = view;

    drawForest(view, {
      layer: "hill",
      base: 0.66,
      hills: 0.05,
      length: 34,
      speed: 0,
      seed: 2,
      crown: 12,
    });

    drawForest(view, {
      layer: "wood",
      base: 0.8,
      hills: 0.03,
      length: 24,
      speed: 0,
      seed: 5,
      crown: 10,
    });

    this.palms.forEach((palm, index) => {
      const x = Math.round(width * PALMS[index]! - palm.width / 2);

      context.drawImage(palm, x, Math.round(height * 0.92 - palm.height));
    });

    drawTurf(view);
  }
}
