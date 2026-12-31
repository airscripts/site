import type { Pose } from "../world/raptor";
import type { Plumage } from "../world/raptor/skins";
import { type Painting, put } from "../world/stamp";
import type { Boss } from "./bosses";
import type { Hazard } from "./bodies";
import { HAZARD_FRAMES } from "./hazards";
import type { Painter } from "./painter";
import { thicknessAt } from "./shell";
import { familyOf, hasNight, nameOf, paintSubject, placeIn, type Subject } from "./subjects";
import type { ZoneName } from "./zones";

/** So many pictures stay. At the largest size they take about 75 MB, and more while Pyro is very
 * large. */
const KEPT = 420;

/** So many of the last ones can be painted for another light before it comes. */
const RECIPES = 110;

/** So many things in motion are remembered as they were shown last. */
const FAMILIES = 60;

/** Without another thread, one picture ahead of time for so many that are shown. */
const PREPARES = 4;

export interface Look {
  night: number;
  plumage: Plumage;
  /** How large it is, compared with a grown one. */
  size: number;
  /** Whether a shell protects it. */
  shelled: boolean;
}

/** What was shown of one thing: its pictures, one over the other, and where they stand. */
interface Shot {
  name: string;
  layers: readonly Painting[];
  middle: number;
  feet: number;
}

const nameAt = (subject: Subject, night: number) =>
  hasNight(subject) ? `${nameOf(subject)} at ${night}` : nameOf(subject);

/** What one sees of Pyro: the shell, if there is one, and Pyro in it. */
export const raptorSubjects = (
  name: string,
  pose: Pose,
  { plumage, size, shelled }: Look,
): Subject[] => {
  const raptor = { name, pose, plumage, size };
  const subject: Subject = { kind: "raptor", ...raptor };

  return shelled ? [{ kind: "shell", ...raptor }, subject] : [subject];
};

/** All pictures of a hazard in ZONE. */
export const hazardSubjects = (hazard: Hazard, zone: ZoneName): Subject[] =>
  Array.from({ length: HAZARD_FRAMES[hazard] }, (_, frame) => ({
    kind: "hazard",
    hazard,
    frame,
    zone,
  }));

/** The lights in which a picture is needed: day, night, or both on the way between them. */
const lightsOf = (night: number) => (night === 0 || night === 1 ? [night] : [0, 1]);

/** Puts the newest at the end, so that the first is the one that nobody has needed longest. */
function keep<T>(all: Map<string, T>, name: string, one: T, most: number) {
  all.delete(name);
  all.set(name, one);

  if (all.size > most) all.delete(all.keys().next().value!);
}

/** Every picture is painted once and then only copied. The PAINTER does it ahead of time in another
 * thread. Without it, pictures are painted here. */
export class Sprites {
  private readonly pictures = new Map<string, Painting>();
  private readonly recipes = new Map<string, Subject>();
  /** The last pictures of each thing, for the moment in which the next one is not ready. */
  private readonly latest = new Map<string, Shot>();
  private scale = 0;
  private turn = 0;
  /** Whether the painter has shown that it can paint. */
  private isProven = false;

  constructor(private readonly painter?: Painter) {
    painter?.onPainted(({ name, scale, picture }) => {
      this.isProven = true;

      if (scale === this.scale) keep(this.pictures, name, picture, KEPT);
      else picture.close();
    });
  }

  /** What was painted for another size is of no use any more. */
  fit(scale: number) {
    if (scale === this.scale) return;

    this.scale = scale;
    this.pictures.clear();
    this.recipes.clear();
    this.latest.clear();
  }

  /** Whether this is a moment to paint something ahead of time. It is asked once for each picture
   * that is shown. */
  takeTurn(): boolean {
    if (this.painter?.isWorking) return this.painter.hasTime;

    this.turn += 1;

    return this.turn % PREPARES === 0;
  }

  /** Has the first of SUBJECTS painted that is not there yet, and tells whether there was one. */
  prepare(subjects: Iterable<Subject>, night: number): boolean {
    for (const subject of subjects) {
      for (const light of hasNight(subject) ? lightsOf(night) : [0]) {
        const name = nameAt(subject, light);

        if (this.pictures.has(name) || this.isOrdered(name)) continue;

        if (this.painter?.isWorking) this.order(name, subject, light);
        else this.paint(name, subject, light);

        return true;
      }
    }

    return false;
  }

  /** The same for one of the last pictures, in a light that comes soon. */
  anticipate(night: number): boolean {
    return this.prepare([...this.recipes.values()].reverse(), night);
  }

  raptor(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    name: string,
    pose: Pose,
    look: Look,
  ) {
    // The shell stands on the ground, and Pyro stands in it.
    const floor = look.shelled ? ground - thicknessAt(this.scale) : ground;

    this.show(context, x, floor, raptorSubjects(name, pose, look), look.night);
  }

  egg(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    { crack, tilt, night, size }: { crack: number; tilt: number; night: number; size: number },
  ) {
    const cracked = Math.round(crack * 9) / 9;

    this.show(context, x, ground, [{ kind: "egg", crack: cracked, tilt, size }], night);
  }

  boss(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    boss: Boss,
    { frame, night }: { frame: number; night: number },
  ) {
    this.show(context, x, ground, [{ kind: "boss", boss, frame }], night);
  }

  hazard(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    hazard: Hazard,
    { night, time, zone }: { night: number; time: number; zone: ZoneName },
  ) {
    const frame = Math.floor(time * 11) % HAZARD_FRAMES[hazard];

    this.show(context, x, ground, [{ kind: "hazard", hazard, frame, zone }], night);
  }

  /** A picture that looks the same by day and by night, because one has to see it at once. */
  sign(context: CanvasRenderingContext2D, x: number, ground: number, subject: Subject) {
    this.show(context, x, ground, [subject], 0);
  }

  /** Copies the pictures of SUBJECTS, one over the other. */
  private show(
    context: CanvasRenderingContext2D,
    x: number,
    ground: number,
    subjects: readonly Subject[],
    night: number,
  ) {
    const lights = lightsOf(night);
    const shots = lights.map((light) => this.shotAt(subjects, light));
    const [first, over] = shots as [Shot, Shot?];

    // While the light changes, both are the same thing in the same place.
    first.layers.forEach((canvas, index) => {
      const upper = over?.name === first.name ? over.layers[index] : undefined;

      put(
        context,
        { canvas, ...(upper ? { over: upper, amount: night } : {}) },
        Math.round(x) - first.middle,
        Math.round(ground) - first.feet,
      );
    });
  }

  /** The pictures of SUBJECTS, or for a moment the last ones of the same thing. */
  private shotAt(subjects: readonly Subject[], night: number): Shot {
    const main = subjects.at(-1)!;
    const names = subjects.map((subject) => nameAt(subject, night));
    const family = `${familyOf(main)} at ${night}`;
    const last = this.latest.get(family);
    const isReady = names.every((name) => this.pictures.has(name));

    if (hasNight(main)) subjects.forEach((one) => keep(this.recipes, nameOf(one), one, RECIPES));

    if (!isReady && last && this.isProven && this.painter?.isWorking) {
      subjects.forEach((subject, index) => {
        if (!this.pictures.has(names[index]!)) this.order(names[index]!, subject, night);
      });

      return last;
    }

    const layers = subjects.map((subject, index) => {
      const name = names[index]!;
      const known = this.pictures.get(name);

      if (known) keep(this.pictures, name, known, KEPT);

      return known ?? this.paint(name, subject, night);
    });

    const shot = { name: nameOf(main), layers, ...placeIn(main, this.scale) };

    keep(this.latest, family, shot, FAMILIES);

    return shot;
  }

  private isOrdered(name: string) {
    return this.painter?.has({ name, scale: this.scale }) ?? false;
  }

  private order(name: string, subject: Subject, night: number) {
    this.painter?.order({ name, subject, scale: this.scale, night });
  }

  private paint(name: string, subject: Subject, night: number): Painting {
    const picture = paintSubject(subject, this.scale, night);

    keep(this.pictures, name, picture, KEPT);

    return picture;
  }
}
