import { randomFrom, seedOf } from "./random";

export interface Entry {
  name: string;
  score: number;
  /** Whether this is a run of the visitor. Everybody else is invented. */
  own: boolean;
}

/** Each a step further than the one before, so somebody is always just ahead. */
const LADDER = [
  ["Tricera Tops", 150],
  ["Stega Byte", 400],
  ["Bronto Burst", 800],
  ["Dino Might", 1_400],
  ["Ptera Dactyl", 2_300],
  ["Anky Losaurus", 3_600],
  ["Veloci Rapture", 5_500],
  ["Allo Allo", 8_500],
  ["Spino Saurus Rex", 13_000],
  ["Rex Machina", 20_000],
] as const;

/** How many lines a board shows. */
export const LINES = 10;

const byScore = (one: Entry, other: Entry) => other.score - one.score;

/** The rivals of all time, best first. */
export const rivals: readonly Entry[] = LADDER.map(([name, score]) => ({
  name,
  score,
  own: false,
})).sort(byScore);

/** How the same rivals do on the course of DAY: the same for everybody who plays that day. */
export function rivalsOf(day: string): Entry[] {
  const random = randomFrom(seedOf(day) ^ 0x5eed);

  return rivals
    .map((rival) => ({ ...rival, score: Math.round(rival.score * (0.45 + random() * 0.55)) }))
    .sort(byScore);
}

/** OTHERS and the best OWN runs in one list, best first. The best run is always on it. */
export function board(
  others: readonly Entry[],
  own: readonly number[],
): (Entry & { place: number })[] {
  const mine = own.map((score) => ({ name: "You", score, own: true }));

  // On a tie the visitor stands ahead: nobody loses to an invention by zero points.
  const all = [...mine, ...others]
    .sort(byScore)
    .map((entry, index) => ({ ...entry, place: index + 1 }));

  const shown = all.slice(0, LINES);
  const best = all.find((entry) => entry.own);

  return best && best.place > LINES ? [...shown.slice(0, -1), best] : shown;
}

/** The rival whom a run with SCORE passes next. */
export function nextRival(others: readonly Entry[], score: number): Entry | undefined {
  return others.findLast((rival) => rival.score > score);
}
