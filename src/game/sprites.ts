import type { Plumage } from "../world/raptor/skins";
import { drawRaptor, type Pose } from "../world/raptor";
import { drawSprite, type SpritePart } from "../world/sprite";
import { createCanvas } from "../world/stamp";
import type { Hazard } from "./bodies";
import { HAZARD_FRAMES, paintHazard } from "./hazards";
import type { ZoneName } from "./zones";

/** Room for the largest picture, in units of the stage: tail, claws, and open feathers. */
const WIDTH = 184;
const ABOVE = 102;
const BELOW = 6;

/** Steps between day and night. Each needs its own pictures. */
const NIGHTS = 6;

/** Pictures for one turn of the legs. */
export const STRIDES = 20;

/** So many pictures stay. At the largest size they take about 50 MB. */
const KEPT = 200;

/** Every picture is painted once and then only copied, which leaves time for 60 of them a second. */
export class Sprites {
  private pictures = new Map<string, HTMLCanvasElement>();
  private scale = 0;

  /** What was painted for another size is of no use any more. */
  fit(scale: number) {
    if (scale === this.scale) return;

    this.scale = scale;
    this.pictures.clear();
  }

  raptor(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    name: string,
    pose: Pose,
    { night, plumage }: { night: number; plumage: Plumage },
  ) {
    const step = Math.round(night * NIGHTS);

    this.draw(context, x, ground, `raptor ${name} ${plumage} ${step}`, (inner, middle, feet) => {
      drawRaptor(inner, middle, feet, this.scale, pose, { night: step / NIGHTS, plumage });
    });
  }

  hazard(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    hazard: Hazard,
    { night, time, zone }: { night: number; time: number; zone: ZoneName },
  ) {
    const step = Math.round(night * NIGHTS);
    const frame = Math.floor(time * 11) % HAZARD_FRAMES[hazard];

    this.draw(
      context,
      x,
      ground,
      `${hazard} ${frame} ${step} ${hazard === "roller" ? zone : ""}`,
      (inner, middle, feet) => {
        paintHazard(inner, hazard, middle, feet, this.scale, { frame, night: step / NIGHTS, zone });
      },
    );
  }

  /** A picture that looks the same by day and by night, because one has to see it at once. */
  sign(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    name: string,
    parts: () => SpritePart[],
  ) {
    this.draw(context, x, ground, name, (inner, middle, feet) => {
      drawSprite(inner, parts(), middle, feet, this.scale);
    });
  }

  private draw(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    name: string,
    paint: (context: CanvasRenderingContext2D, middle: number, feet: number) => void,
  ) {
    const middle = Math.round((WIDTH / 2) * this.scale);
    const feet = Math.round(ABOVE * this.scale);

    let picture = this.pictures.get(name);

    if (!picture) {
      const inner = createCanvas(middle * 2, feet + Math.ceil(BELOW * this.scale));

      paint(inner, middle, feet);
      picture = inner.canvas;
    }

    // The last one used moves to the end, so the first is the one that nobody has needed longest.
    this.pictures.delete(name);
    this.pictures.set(name, picture);

    if (this.pictures.size > KEPT) this.pictures.delete(this.pictures.keys().next().value!);

    context.drawImage(picture, Math.round(x) - middle, Math.round(ground) - feet);
  }
}
