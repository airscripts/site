import type { Plumage } from "../world/raptor/skins";
import { BEAST_FRAMES, drawBeast, drawPtero } from "../world/beasts";
import { drawEgg } from "../world/egg";
import { drawRaptor, type Pose } from "../world/raptor";
import { createCanvas, type Picture, put } from "../world/stamp";
import type { Hazard } from "./bodies";
import type { Boss } from "./bosses";
import { HAZARD_FRAMES, paintHazard } from "./hazards";
import { paintShell, thicknessAt } from "./shell";
import type { ZoneName } from "./zones";

/** Room for the largest picture, in units of the stage: tail, claws, and open feathers. */
const WIDTH = 184;
const ABOVE = 102;
const BELOW = 6;

/** So many pictures stay. At the largest size they take about 45 MB, and up to three times as much
 * if all of them show a very large Pyro. */
const KEPT = 250;

/** So many of the last ones can be painted for another light before it comes. */
const RECIPES = 110;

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

/** How to paint something at NIGHT, which is 0 or 1. What is between them is both pictures. */
interface Recipe {
  size: number;
  paint(context: CanvasRenderingContext2D, place: Place, night: number): void;
}

const nameAt = (name: string, night: number) => `${name} at ${night}`;

/** The age is part of it, because two stages can be of nearly the same size. */
export const raptorName = (
  name: string,
  { shell, age = 1 }: Pose,
  plumage: Plumage,
  size: number,
) => `raptor ${name} ${size.toFixed(2)} ${age.toFixed(2)} ${shell} ${plumage}`;

/** How large the ptero is that carries Pyro. */
const MOUNT = 1.9;
export const MOUNT_FRAMES = 6;

/** Every picture is painted once and then only copied, which leaves time for 60 of them a second. */
export class Sprites {
  private readonly pictures = new Map<string, HTMLCanvasElement>();
  private readonly recipes = new Map<string, Recipe>();
  private scale = 0;

  /** What was painted for another size is of no use any more. */
  fit(scale: number) {
    if (scale === this.scale) return;

    this.scale = scale;
    this.pictures.clear();
    this.recipes.clear();
  }

  /** Paints one of the last pictures for a light that comes soon, and tells whether there was one. */
  anticipate(night: number): boolean {
    for (const [name, recipe] of [...this.recipes].reverse()) {
      if (this.pictures.has(nameAt(name, night))) continue;

      this.paintAt(name, recipe, night);

      return true;
    }

    return false;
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

    // The shell stands on the ground, and Pyro stands in it.
    const floor = shell ? ground - thicknessAt(this.scale) : ground;

    if (shell) this.copy(context, x, floor, shell, look.size);
    this.copy(context, x, floor, raptor, look.size);
  }

  /** Whether it has been painted, so that nobody has to wait for it. */
  isReady(name: string, pose: Pose, { night, plumage, size, shelled }: Look) {
    const known = raptorName(name, pose, plumage, size);
    const hasShell = !shelled || this.pictures.has(`shell ${known}`);

    return hasShell && this.pictures.has(nameAt(known, Math.round(night)));
  }

  /** Paints what is not there yet, without showing it. */
  prepare(name: string, pose: Pose, { night, plumage, size, shelled }: Look) {
    const known = raptorName(name, pose, plumage, size);

    const raptor = this.lit(known, night, {
      size,
      paint: (inner, { middle, feet }, night) => {
        drawRaptor(inner, middle, feet, this.scale * size, pose, { night, plumage });
      },
    });

    if (!shelled) return { raptor };

    const canvas = this.picture(`shell ${known}`, size, (inner) => {
      paintShell(inner, raptor.canvas, this.scale);
    });

    return { raptor, shell: { canvas } };
  }

  egg(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    { crack, tilt, night, size }: { crack: number; tilt: number; night: number; size: number },
  ) {
    const cracked = Math.round(crack * 9) / 9;

    const egg = this.lit(`egg ${cracked} ${tilt} ${size.toFixed(2)}`, night, {
      size: 1,
      paint: (inner, { middle, feet }, night) => {
        drawEgg(inner, middle, feet, this.scale * size, {
          crack: cracked,
          tilt,
          peek: true,
          night,
        });
      },
    });

    this.copy(context, x, ground, egg);
  }

  /** The friendly ptero that carries Pyro, looking ahead, at one of MOUNT_FRAMES. */
  mount(context: CanvasRenderingContext2D, x: number, ground: number, frame: number) {
    this.copy(context, x, ground, { canvas: this.paintMount(frame) }, MOUNT);
  }

  /** Paints one picture of it that is not there yet, and tells whether there was one. */
  prepareMount(): boolean {
    for (let frame = 0; frame < MOUNT_FRAMES; frame += 1) {
      if (this.pictures.has(`mount ${frame}`)) continue;

      this.paintMount(frame);

      return true;
    }

    return false;
  }

  private paintMount(frame: number) {
    return this.picture(`mount ${frame}`, MOUNT, (inner, { middle, feet }) => {
      const beat = (frame / MOUNT_FRAMES) * BEAST_FRAMES;

      drawPtero(inner, "rose", beat, middle, feet, this.scale * MOUNT, { ahead: true });
    });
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
    return this.lit(`${boss} ${frame}`, night, {
      size: 1,
      paint: (inner, { middle, feet }, night) => {
        drawBeast(inner, boss, frame, middle, feet, this.scale, night);
      },
    });
  }

  hazard(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    hazard: Hazard,
    { night, time, zone }: { night: number; time: number; zone: ZoneName },
  ) {
    const frame = Math.floor(time * 11) % HAZARD_FRAMES[hazard];

    this.copy(context, x, ground, this.prepareHazard(hazard, { frame, night, zone }));
  }

  prepareHazard(
    hazard: Hazard,
    { frame, night, zone }: { frame: number; night: number; zone: ZoneName },
  ) {
    return this.lit(`${hazard} ${frame} ${hazard === "roller" ? zone : ""}`, night, {
      size: 1,
      paint: (inner, { middle, feet }, night) => {
        paintHazard(inner, hazard, middle, feet, this.scale, { frame, night, zone });
      },
    });
  }

  /** A picture that looks the same by day and by night, because one has to see it at once. */
  sign(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    name: string,
    paint: (context: CanvasRenderingContext2D, x: number, ground: number, scale: number) => void,
  ) {
    const canvas = this.picture(name, 1, (inner, { middle, feet }) => {
      paint(inner, middle, feet, this.scale);
    });

    this.copy(context, x, ground, { canvas });
  }

  /** The picture by day, the one by night, or both on the way from one to the other. */
  private lit(name: string, night: number, recipe: Recipe): Picture {
    // The last one used moves to the end.
    this.recipes.delete(name);
    this.recipes.set(name, recipe);

    if (this.recipes.size > RECIPES) this.recipes.delete(this.recipes.keys().next().value!);
    if (night === 0 || night === 1) return { canvas: this.paintAt(name, recipe, night) };

    return {
      canvas: this.paintAt(name, recipe, 0),
      over: this.paintAt(name, recipe, 1),
      amount: night,
    };
  }

  private paintAt(name: string, { size, paint }: Recipe, night: number) {
    return this.picture(nameAt(name, night), size, (inner, place) => paint(inner, place, night));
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
    picture: Picture,
    size = 1,
  ) {
    const { middle, feet } = this.placeFor(size);

    put(context, picture, Math.round(x) - middle, Math.round(ground) - feet);
  }
}
