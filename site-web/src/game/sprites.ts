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

/** So many moments of one thing are waited for at once. */
const AWAITED = 12;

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
  /** Each by day and by night, so far as it was seen in that light. */
  layers: readonly (readonly (Painting | undefined)[])[];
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

const LIGHTS = [0, 1];

/** So little of the other light is not missed for a moment. */
const FAINT = 0.1;

/** Whether what was seen in SHOT looks right in the light of NIGHT, too. */
function isLike({ layers }: Shot, night: number) {
  const isLit = (light: number) => layers.every((lights) => lights[light]);
  const nearest = Math.round(night);

  return isLit(nearest) && (isLit(1 - nearest) || Math.abs(night - nearest) < FAINT);
}

/** The lights in which a picture is needed: day, night, or both on the way between them. */
export const lightsOf = (night: number) => (night === 0 || night === 1 ? [night] : LIGHTS);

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
  /** The moments of each thing that were ordered and could not be shown yet, the newest first. */
  private readonly awaited = new Map<string, (readonly Subject[])[]>();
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
    this.awaited.clear();
  }

  /** Whether this is a moment to paint something ahead of time. It is asked once for each picture
   * that is shown. */
  takeTurn(): boolean {
    if (this.painter?.isWorking) return this.painter.hasTime;

    this.turn += 1;

    return this.turn % PREPARES === 0;
  }

  /** Whether all of SUBJECTS can be shown at once. */
  has(subjects: readonly Subject[], night: number): boolean {
    return this.isReady(subjects, lightsOf(night));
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
    const { layers, middle, feet } = this.shotOf(subjects, night);
    const left = Math.round(x) - middle;
    const top = Math.round(ground) - feet;

    for (const [day, dark] of layers) {
      if (day && dark) put(context, { canvas: day, over: dark, amount: night }, left, top);
      else put(context, { canvas: (day ?? dark)! }, left, top);
    }
  }

  /** The pictures of SUBJECTS, or for a moment others of the same thing. */
  private shotOf(subjects: readonly Subject[], night: number): Shot {
    const main = subjects.at(-1)!;
    const lights = lightsOf(night);
    const family = familyOf(main);

    if (hasNight(main)) subjects.forEach((one) => keep(this.recipes, nameOf(one), one, RECIPES));

    if (!this.isReady(subjects, lights) && this.isProven && this.painter?.isWorking) {
      const other = this.standIn(family, subjects, night);

      if (other) return other;
    }

    this.awaited.delete(family);

    return this.compose(family, subjects, lights);
  }

  /** What is shown while SUBJECTS are painted: the newest moment that has arrived meanwhile, so that
   * legs go on, or else what was shown last. */
  private standIn(family: string, subjects: readonly Subject[], night: number): Shot | undefined {
    const last = this.latest.get(family);

    if (!last || !isLike(last, night)) return undefined;

    const lights = lightsOf(night);
    const awaited = this.awaited.get(family) ?? [];
    const newest = awaited.findIndex((moment) => this.isReady(moment, lights));

    for (const subject of subjects) {
      for (const light of lights) this.request(subject, light);
    }

    const isNew = !awaited.some((moment) => nameOf(moment.at(-1)!) === nameOf(subjects.at(-1)!));

    // Whatever is older than the newest is of no use any more.
    const left = newest < 0 ? awaited : awaited.slice(0, newest + 1);

    this.awaited.set(family, (isNew ? [subjects, ...left] : left).slice(0, AWAITED));

    return newest < 0 ? last : this.compose(family, awaited[newest]!, lights);
  }

  private isReady(subjects: readonly Subject[], lights: readonly number[]) {
    return subjects.every((subject) =>
      lights.every((light) => this.pictures.has(nameAt(subject, light))),
    );
  }

  /** Both lights always show the same moment, or whatever moves would flash into daylight. */
  private compose(family: string, subjects: readonly Subject[], lights: readonly number[]): Shot {
    const layers = subjects.map((subject) =>
      LIGHTS.map((light) => (lights.includes(light) ? this.pictureOf(subject, light) : undefined)),
    );

    const shot = { layers, ...placeIn(subjects.at(-1)!, this.scale) };

    keep(this.latest, family, shot, FAMILIES);

    return shot;
  }

  private pictureOf(subject: Subject, light: number): Painting {
    const name = nameAt(subject, light);
    const known = this.pictures.get(name);

    if (known) keep(this.pictures, name, known, KEPT);

    return known ?? this.paint(name, subject, light);
  }

  private request(subject: Subject, light: number) {
    const name = nameAt(subject, light);

    if (!this.pictures.has(name)) this.order(name, subject, light);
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
