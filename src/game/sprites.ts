import type { Plumage } from "../world/raptor/skins";
import { drawBeast } from "../world/beasts";
import { drawEgg } from "../world/egg";
import { drawRaptor, type Pose } from "../world/raptor";
import { drawSprite, type SpritePart } from "../world/sprite";
import { createCanvas } from "../world/stamp";
import type { Hazard } from "./bodies";
import type { Boss } from "./bosses";
import { HAZARD_FRAMES, paintHazard } from "./hazards";
import { paintShell } from "./shell";
import type { ZoneName } from "./zones";

/** Room for the largest picture, in units of the stage: tail, claws, and open feathers. */
const WIDTH = 184;
const ABOVE = 102;
const BELOW = 6;

/** Steps between day and night. Each needs its own pictures. */
const NIGHTS = 6;

/** So many pictures stay. At the largest size they take about 36 MB, and up to three times as much
 * if all of them show a very large Pyro. */
const KEPT = 200;

interface Look {
  night: number;
  plumage: Plumage;
  /** How large it is, compared with a grown one. */
  size: number;
  /** Whether a shell protects it. */
  shelled: boolean;
}

/** Where the middle and the ground are in a picture. */
interface Place {
  middle: number;
  feet: number;
}

type Paint = (context: CanvasRenderingContext2D, place: Place) => void;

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
    look: Look,
  ) {
    const { raptor, shell } = this.prepare(name, pose, look);

    if (shell) this.copy(context, x, ground, shell, look.size);
    this.copy(context, x, ground, raptor, look.size);
  }

  /** Paints what is not there yet, without showing it. */
  prepare(name: string, pose: Pose, { night, plumage, size, shelled }: Look) {
    const step = Math.round(night * NIGHTS);
    const known = `${name} ${size.toFixed(2)} ${pose.shell}`;

    const raptor = this.picture(`raptor ${known} ${plumage} ${step}`, size, (inner, place) => {
      drawRaptor(inner, place.middle, place.feet, this.scale * size, pose, {
        night: step / NIGHTS,
        plumage,
      });
    });

    if (!shelled) return { raptor };

    const shell = this.picture(`shell ${known}`, size, (inner) => {
      paintShell(inner, raptor, this.scale);
    });

    return { raptor, shell };
  }

  egg(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    { crack, tilt, night, size }: { crack: number; tilt: number; night: number; size: number },
  ) {
    const step = Math.round(night * NIGHTS);
    const cracked = Math.round(crack * 9) / 9;

    this.draw(
      context,
      x,
      ground,
      `egg ${cracked} ${tilt} ${size.toFixed(2)} ${step}`,
      (inner, { middle, feet }) => {
        drawEgg(inner, middle, feet, this.scale * size, {
          crack: cracked,
          tilt,
          peek: true,
          night: step / NIGHTS,
        });
      },
    );
  }

  /** The friendly ptero that carries Pyro, looking ahead. */
  mount(context: CanvasRenderingContext2D, x: number, ground: number, frame: number) {
    const size = 1.9;

    const mount = this.picture(`mount ${frame}`, size, (inner, { middle, feet }) => {
      inner.translate(middle * 2, 0);
      inner.scale(-1, 1);
      paintHazard(inner, "low", middle, feet, this.scale * size, {
        frame,
        night: 0,
        zone: "meadow",
      });
    });

    this.copy(context, x, ground, mount, size);
  }

  boss(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    boss: Boss,
    { frame, night }: { frame: number; night: number },
  ) {
    this.copy(context, x, ground, this.prepareBoss(boss, frame, night));
  }

  /** Paints one picture of BOSS that is not there yet, without showing it. */
  prepareBoss(boss: Boss, frame: number, night: number) {
    const step = Math.round(night * NIGHTS);

    return this.picture(`${boss} ${frame} ${step}`, 1, (inner, { middle, feet }) => {
      drawBeast(inner, boss, frame, middle, feet, this.scale, step / NIGHTS);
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
      (inner, { middle, feet }) => {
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
    this.draw(context, x, ground, name, (inner, { middle, feet }) => {
      drawSprite(inner, parts(), middle, feet, this.scale);
    });
  }

  private draw(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    name: string,
    paint: Paint,
  ) {
    this.copy(context, x, ground, this.picture(name, 1, paint));
  }

  /** A larger one needs a larger picture. */
  private placeFor(size: number): Place {
    const scale = this.scale * Math.max(1, size);

    return { middle: Math.round((WIDTH / 2) * scale), feet: Math.round(ABOVE * scale) };
  }

  private picture(name: string, size: number, paint: Paint): HTMLCanvasElement {
    const { middle, feet } = this.placeFor(size);

    let picture = this.pictures.get(name);

    if (!picture) {
      const inner = createCanvas(middle * 2, feet + Math.ceil(BELOW * this.scale));

      paint(inner, { middle, feet });
      picture = inner.canvas;
    }

    // The last one used moves to the end, so the first is the one that nobody has needed longest.
    this.pictures.delete(name);
    this.pictures.set(name, picture);

    if (this.pictures.size > KEPT) this.pictures.delete(this.pictures.keys().next().value!);

    return picture;
  }

  private copy(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    picture: HTMLCanvasElement,
    size = 1,
  ) {
    const { middle, feet } = this.placeFor(size);

    context.drawImage(picture, Math.round(x) - middle, Math.round(ground) - feet);
  }
}
