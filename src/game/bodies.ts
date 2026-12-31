/** What stands in the way. */
export type Hazard =
  | "rock"
  | "rocks"
  | "log"
  | "fern"
  | "bones"
  | "ice"
  | "crystal"
  | "lava"
  | "lake"
  | "roller"
  | "low"
  | "high"
  | "swift"
  | "meteor"
  /** Only a boss has these two: a stone that takes a full jump, and a shock that runs along. */
  | "pillar"
  | "wave";

/** A part of a body, around the place where it stands: from left to right, and from low to high. */
export type Box = readonly [left: number, right: number, low: number, high: number];

/** The boxes follow what is drawn, so what looks like a hit is one. They leave out a hair's breadth
 * all around, and what is thin: beaks, tails, twigs, and flames. */
export const BODIES: Record<Hazard, readonly Box[]> = {
  rock: [[-9, 10, 0, 17]],
  rocks: [[-26, 25, 0, 17]],
  log: [[-20, 19, 0, 21]],
  fern: [
    [-5, 5, 0, 20],
    [-12, 12, 18, 30],
  ],
  bones: [
    [-22, 22, 0, 16],
    [-14, 16, 14, 25],
  ],
  ice: [
    [-13, 13, 0, 16],
    [-5, 6, 14, 32],
  ],
  crystal: [
    [-16, 16, 0, 15],
    [-7, 8, 13, 27],
  ],
  lava: [[-27, 27, 0, 3]],
  lake: [[-46, 46, 0, 3]],
  roller: [
    [-11, 11, 2, 22],
    [-7, 7, 0, 25],
  ],
  low: [[-20, 13, 16, 29]],
  high: [[-20, 13, 57, 70]],
  swift: [[-20, 13, 57, 70]],
  meteor: [[-9, 9, 0, 17]],
  pillar: [
    [-16, 14, 0, 18],
    [-10, 9, 16, 38],
    [-8, 4, 36, 50],
  ],
  wave: [[-13, 11, 0, 14]],
};

/** How far above the ground a flying one is drawn. */
export const FLIES: Partial<Record<Hazard, number>> = { low: 10, high: 51, swift: 51 };

/** How fast some of them come towards Pyro, in units for each second. */
export const DRIFTS: Partial<Record<Hazard, number>> = { roller: 85, swift: 130, wave: 150 };

export const isOverhead = (hazard: Hazard) => hazard === "high" || hazard === "swift";

export const LEGS: Box = [-12, 18, 0, 36];

/** Pyro's legs, trunk, and head, without the tail feathers, which nothing hurts. */
export const POSES: Record<"running" | "ducking" | "flying", readonly Box[]> = {
  running: [LEGS, [-28, 24, 37, 48], [14, 50, 54, 66]],
  ducking: [
    [-12, 18, 0, 26],
    [-28, 26, 24, 38],
    [16, 50, 34, 46],
  ],
  flying: [
    [-10, 16, 4, 36],
    [-28, 24, 37, 48],
    [14, 50, 54, 66],
  ],
};

export const widthOf = (hazard: Hazard) => {
  const boxes = BODIES[hazard];
  const right = Math.max(...boxes.map((box) => box[1]));

  return right - Math.min(...boxes.map((box) => box[0]));
};

/** BOXES of somebody who is SIZE times as large. */
export const sized = (boxes: readonly Box[], size: number): readonly Box[] =>
  size === 1
    ? boxes
    : boxes.map(([left, right, low, high]) => [left * size, right * size, low * size, high * size]);

/** How far apart two bodies are where one is above the other, or nothing when neither is. A number
 * below zero says that they touch. */
export function gapBetween(
  own: readonly Box[],
  height: number,
  others: readonly Box[],
  across: number,
): number | undefined {
  let gap: number | undefined;

  for (const [left, right, low, high] of own) {
    for (const [otherLeft, otherRight, otherLow, otherHigh] of others) {
      if (right <= otherLeft + across || left >= otherRight + across) continue;

      const between = Math.max(low + height - otherHigh, otherLow - high - height);

      gap = Math.min(gap ?? Infinity, between);
    }
  }

  return gap;
}
