/** Numbers between 0 and 1 that are the same for the same SEED, so a course can be run again. */
export function randomFrom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;

    let mixed = Math.imul(state ^ (state >>> 15), state | 1);

    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** The day of a visitor as they see it, such as 2026-12-31. */
export function dayOf(date: Date): string {
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()];

  return parts.map((part) => String(part).padStart(2, "0")).join("-");
}

/** The course of a DAY, which is the same for everybody. */
export const seedOf = (day: string) =>
  [...day].reduce(
    (seed, letter) => Math.imul(seed ^ letter.charCodeAt(0), 16777619),
    2166136261,
  ) >>> 0;
