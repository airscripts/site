import { DRIFTS, type Hazard, isLobbed, isOverhead, isTall, widthOf } from "./bodies";

/** Lengths are in units of the stage on which Pyro is drawn: standing, Pyro is about 65 high. */
const SLOWEST = 235;
const FASTEST = 540;

/** Units that make one meter on the board. */
export const METER = 20;

/** The run gets faster until here, in meters. */
export const FULL_SPEED = 4_000;

/** What comes towards Pyro sets out when it is this near. */
export const WAKES = 460;

/** How fast Pyro runs after so many METERS, in units for each second. */
export function speedAt(meters: number): number {
  const part = Math.min(1, meters / FULL_SPEED);

  // Quickly at first and then slower, so the start is never dull and the end never impossible.
  return SLOWEST + (FASTEST - SLOWEST) * (1 - (1 - part) ** 1.7);
}

/** The shortest time between two of them, from the first to the second, in seconds: a jump with its
 * landing takes longer than ducking, and a full jump longer than a short one. */
export function breath(first: Hazard, next: Hazard): number {
  // Whoever has to stay down must have landed, and must not take off yet.
  if (isLobbed(next)) return isOverhead(first) || isLobbed(first) ? 0.5 : 0.84;
  if (isLobbed(first)) return isOverhead(next) ? 0.5 : 0.74;

  if (isOverhead(first)) return isTall(next) ? 0.64 : 0.56;
  if (isOverhead(next)) return 0.7;

  return isTall(first) || isTall(next) ? 0.86 : 0.8;
}

/** How far HAZARD comes towards Pyro until they meet. */
export function leadOf(hazard: Hazard, speed: number): number {
  const drift = DRIFTS[hazard] ?? 0;

  return (WAKES * drift) / (speed + drift);
}

/** The room that HAZARD itself takes on the way to the next one. */
export const roomOf = (hazard: Hazard) => (widthOf(hazard) + 40) / 2;
