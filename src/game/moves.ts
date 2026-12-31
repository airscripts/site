import type { Foot, Pose } from "../world/raptor";
import { clamp, mix } from "../world/math";

/** What Pyro's body does at one moment of a jump. */
interface Moment {
  /** How fast it rises there: 1 as at the start, 0 at the top, and -1 as it comes down. */
  rise: number;
  pitch: number;
  crouch: number;
  flap: number;
  look: number;
  near: Foot;
  far: Foot;
}

/** The legs push off and stay behind, are drawn up at the top, and reach out for the ground. */
const JUMP: readonly Moment[] = [
  {
    rise: 1,
    pitch: 0.24,
    crouch: 0,
    flap: 0.05,
    look: 0.5,
    near: { ahead: -15, up: -8, heel: 0.95, toe: 1.05 },
    far: { ahead: -9, up: -5, heel: 0.85, toe: 0.95 },
  },
  {
    rise: 0.62,
    pitch: 0.16,
    crouch: 0,
    flap: 0.3,
    look: 0.4,
    near: { ahead: -11, up: 3, heel: 1.05, toe: 1.25 },
    far: { ahead: -1, up: 8, heel: 0.7, toe: 0.9 },
  },
  {
    rise: 0,
    pitch: 0.02,
    crouch: 0.1,
    flap: 0.62,
    look: 0.2,
    near: { ahead: 1, up: 12, heel: 0.55, toe: 0.7 },
    far: { ahead: 9, up: 15, heel: 0.25, toe: 0.4 },
  },
  {
    rise: -0.6,
    pitch: -0.07,
    crouch: 0.05,
    flap: 0.85,
    look: 0,
    near: { ahead: 9, up: 4, heel: -0.2, toe: 0.15 },
    far: { ahead: 2, up: 7, heel: 0.1, toe: 0.3 },
  },
  {
    rise: -1,
    pitch: 0.05,
    crouch: 0,
    flap: 0.7,
    look: 0,
    near: { ahead: 14, up: -3, heel: -0.5, toe: -0.2 },
    far: { ahead: 5, up: -1, heel: -0.3, toe: -0.05 },
  },
];

const footBetween = (one: Foot, other: Foot, part: number): Foot => ({
  ahead: mix(one.ahead, other.ahead, part),
  up: mix(one.up, other.up, part),
  heel: mix(one.heel, other.heel, part),
  toe: mix(one.toe, other.toe, part),
});

/** So many pictures show a jump from its start to its end. */
export const JUMP_FRAMES = 13;

/** The picture that fits a RISE between 1 and -1. */
export const jumpFrame = (rise: number) =>
  Math.round(((1 - clamp(rise, -1, 1)) / 2) * (JUMP_FRAMES - 1));

/** How the body is held in that picture. */
export function jumpPose(frame: number): Pose {
  const rise = 1 - (frame / (JUMP_FRAMES - 1)) * 2;
  const next = Math.max(
    1,
    JUMP.findIndex((moment) => moment.rise <= rise),
  );
  const one = JUMP[next - 1]!;
  const other = JUMP[next]!;
  const part = (one.rise - rise) / (one.rise - other.rise);

  return {
    stride: 0,
    pitch: mix(one.pitch, other.pitch, part),
    crouch: mix(one.crouch, other.crouch, part),
    flap: mix(one.flap, other.flap, part),
    look: mix(one.look, other.look, part),
    feet: [footBetween(one.near, other.near, part), footBetween(one.far, other.far, part)],
  };
}

/** How long Pyro bends its legs before it is seen to leave the ground, and how long it takes to be
 * where the rules have it, in seconds. The jump itself begins with the press. */
export const LOADS = 0.05;
const CATCHES_UP = 0.13;

/** Low on both legs, with the arms back. */
export const LOADED: Pose = {
  stride: 0,
  pitch: -0.05,
  crouch: 0.75,
  look: 0.6,
  feet: [
    { ahead: 5, up: 0, heel: -0.75, toe: 0 },
    { ahead: -5, up: 0, heel: -0.6, toe: 0 },
  ],
};

/** How much of its height one sees, so many SECONDS after a jump began. */
export function heightSeen(seconds: number): number {
  const part = clamp((seconds - LOADS * 0.4) / (CATCHES_UP - LOADS * 0.4));

  return part * part * (3 - 2 * part);
}

/** The first steps after a landing: the knees take the weight, and then it runs on. */
const WEIGHT = [0.35, 0.62, 0.66, 0.54, 0.4, 0.26, 0.14, 0.05] as const;

/** How low Pyro is, PART of a whole turn of the legs after it landed. */
export const weightAt = (part: number) => WEIGHT[Math.floor(part * 20)] ?? 0;
