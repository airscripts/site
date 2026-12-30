export interface Stage {
  /** How far the raptor has grown: 0 is the egg, 2 has just hatched, 4 is grown, 5 comes home. */
  growth: number;
  /** What it says when it gets there. */
  says?: string;
}

/** One stage for each chapter of the story. */
export const stages: readonly Stage[] = [
  { growth: 0 },
  { growth: 0.75 },
  { growth: 1.42 },
  { growth: 2.3, says: "Meep!" },
  { growth: 2.95, says: "Look, no wings!" },
  { growth: 3.35, says: "Almost." },
  { growth: 3.9, says: "So many stars!" },
  { growth: 4.15, says: "LGTM." },
  { growth: 4.35, says: "Slow down?" },
  { growth: 4.65 },
  { growth: 5.6 },
];

/** From here on it is out of the egg. */
export const HATCHED = 1.75;

/** The night of the egg ends as it hatches, one more falls while the dreams are told, and the next
 * egg gets the dawn. */
export const FIRST_DAWN = { from: 1, to: 2.1 };
export const DUSK = { from: 4.35, to: 4.65 };
export const LAST_DAWN = { from: 5, to: 5.6 };
