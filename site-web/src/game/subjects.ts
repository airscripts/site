import { BEAST_FRAMES, drawBeast, drawPtero } from "../world/beasts";
import { drawEgg, drawNest } from "../world/egg";
import { feather } from "../world/feather";
import { drawRaptor, type Pose } from "../world/raptor";
import type { Plumage } from "../world/raptor/skins";
import { drawSprite, type Material, type SpritePart } from "../world/sprite";
import { createCanvas } from "../world/stamp";
import type { Hazard } from "./bodies";
import type { Boss } from "./bosses";
import type { Power } from "./course";
import type { Guest } from "./happenings";
import { paintHazard } from "./hazards";
import type { KeepsakeName } from "./keepsakes";
import { RELICS } from "./relics";
import { paintShell } from "./shell";
import { doom, drawGuest, ember, EMBER_FRAMES, LEGEND_SIZE, legend, mound, token } from "./signs";
import type { ZoneName } from "./zones";

/** Pyro in one moment, whose NAME stands for the pose. */
interface Raptor {
  name: string;
  pose: Pose;
  plumage: Plumage;
  /** How large it is, compared with a grown one. */
  size: number;
}

/** What a picture shows, in plain data, so that another thread can paint it too. */
export type Subject =
  | ({ kind: "raptor" | "shell" } & Raptor)
  | { kind: "egg"; crack: number; tilt: number; size: number }
  /** The friendly ptero that carries Pyro. */
  | { kind: "mount"; frame: number }
  | { kind: "boss"; boss: Boss; frame: number }
  | { kind: "hazard"; hazard: Hazard; frame: number; zone: ZoneName }
  | { kind: "feather"; material: Material }
  | { kind: "gift"; power: Power }
  | { kind: "guest"; guest: Guest; frame: number }
  | { kind: "keepsake"; keepsake: KeepsakeName }
  | { kind: "ember" | "doom" | "mound"; frame: number }
  | { kind: "legend" | "nest" };

/** Room for the largest picture, in units of the stage: tail, claws, and open feathers. */
const WIDTH = 184;
const ABOVE = 102;
const BELOW = 6;

/** How large the ptero is that carries Pyro. */
const MOUNT = 1.9;
export const MOUNT_FRAMES = 6;

/** How large the last meteor is, compared with what lies on the way. */
const DOOM = 1.4;

/** How wide the nest is, in units. */
const NEST = 46;

/** The age is part of it, because two stages can be of nearly the same size. */
export const raptorName = (
  name: string,
  { shell, age = 1 }: Pose,
  plumage: Plumage,
  size: number,
) => `raptor ${name} ${size.toFixed(2)} ${age.toFixed(2)} ${shell} ${plumage}`;

/** What tells one picture from all others of the same size and light. */
export function nameOf(subject: Subject): string {
  switch (subject.kind) {
    case "raptor":
    case "shell":
      return `${subject.kind} ${raptorName(subject.name, subject.pose, subject.plumage, subject.size)}`;
    case "egg":
      return `egg ${subject.crack} ${subject.tilt} ${subject.size.toFixed(2)}`;
    case "boss":
      return `boss ${subject.boss} ${subject.frame}`;
    case "hazard":
      return `${familyOf(subject)} ${subject.frame}`;
    case "guest":
      return `guest ${subject.guest} ${subject.frame}`;
    case "feather":
      return `feather ${subject.material}`;
    case "gift":
      return `gift ${subject.power}`;
    case "keepsake":
      return `keepsake ${subject.keepsake}`;
    case "mount":
    case "ember":
    case "doom":
    case "mound":
      return `${subject.kind} ${subject.frame}`;
    default:
      return subject.kind;
  }
}

/** Pyro stays Pyro, however it looks and whatever it does. Only the small ones are somebody else. */
function whoIs({ name, pose }: Raptor) {
  const [word] = name.split(" ");

  return word === "chick" || word === "hatched" ? `${word} ${pose.shell}` : "pyro";
}

/** What the pictures of one thing in motion have in common: any of them can stand in for the next
 * one for a moment. */
export function familyOf(subject: Subject): string {
  switch (subject.kind) {
    case "raptor":
    case "shell":
      return whoIs(subject);
    case "egg":
      return `egg ${subject.size.toFixed(2)}`;
    case "boss":
      return `boss ${subject.boss}`;
    case "hazard":
      return `hazard ${subject.hazard} ${subject.hazard === "roller" ? subject.zone : ""}`;
    case "guest":
      return `guest ${subject.guest}`;
    case "mount":
    case "ember":
    case "doom":
    case "mound":
      return subject.kind;
    default:
      return nameOf(subject);
  }
}

/** Whether it looks different at night. The others have to be seen at once, so they never change. */
export const hasNight = ({ kind }: Subject) =>
  kind === "raptor" || kind === "egg" || kind === "boss" || kind === "hazard";

const sizeOf = (subject: Subject) => {
  if (subject.kind === "raptor" || subject.kind === "shell") return Math.max(1, subject.size);

  return subject.kind === "mount" ? MOUNT : 1;
};

/** Where the middle and the ground are in the picture of SUBJECT. */
export function placeIn(subject: Subject, scale: number) {
  const large = scale * sizeOf(subject);

  return { middle: Math.round((WIDTH / 2) * large), feet: Math.round(ABOVE * large) };
}

/** Paints SUBJECT for a stage of SCALE, by day, which is 0, or by night, which is 1. */
export function paintSubject(subject: Subject, scale: number, night: number): HTMLCanvasElement {
  const { middle, feet } = placeIn(subject, scale);
  const context = createCanvas(middle * 2, feet + Math.ceil(BELOW * scale));

  const sprite = (parts: readonly SpritePart[], large = 1) =>
    drawSprite(context, parts, middle, feet, scale * large);

  switch (subject.kind) {
    case "raptor": {
      const { pose, plumage, size } = subject;

      drawRaptor(context, middle, feet, scale * size, pose, { night, plumage });
      break;
    }
    case "shell":
      paintShell(context, paintSubject({ ...subject, kind: "raptor" }, scale, 0), scale);
      break;
    case "egg": {
      const { crack, tilt, size } = subject;

      drawEgg(context, middle, feet, scale * size, { crack, tilt, peek: true, night });
      break;
    }
    case "mount": {
      const beat = (subject.frame / MOUNT_FRAMES) * BEAST_FRAMES;

      drawPtero(context, "rose", beat, middle, feet, scale * MOUNT, { ahead: true });
      break;
    }
    case "boss":
      drawBeast(context, subject.boss, subject.frame, middle, feet, scale, night);
      break;
    case "hazard": {
      const { hazard, frame, zone } = subject;

      paintHazard(context, hazard, middle, feet, scale, { frame, night, zone });
      break;
    }
    case "guest":
      drawGuest(context, subject.guest, subject.frame, middle, feet, scale);
      break;
    case "feather":
      sprite(feather(subject.material));
      break;
    case "gift":
      sprite(token(subject.power));
      break;
    case "keepsake":
      sprite(RELICS[subject.keepsake], LEGEND_SIZE);
      break;
    case "legend":
      sprite(legend(), LEGEND_SIZE);
      break;
    case "ember":
      sprite(ember(subject.frame / EMBER_FRAMES));
      break;
    case "doom":
      sprite(doom(subject.frame), DOOM);
      break;
    case "mound":
      sprite(mound(subject.frame));
      break;
    case "nest":
      drawNest(context, middle, feet, NEST * scale);
      break;
  }

  return context.canvas;
}
