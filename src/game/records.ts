import { type Plumage, PLUMAGE_NAMES } from "../world/raptor/skins";
import { earned, isUnlocked } from "./achievements";
import { dayOf } from "./random";
import type { Run } from "./run";

/** How many own runs a board remembers. */
const KEPT = 5;
const LIMIT = 1e9;

export interface Settings {
  sound: boolean;
  /** Everything a little slower. */
  easy: boolean;
  /** Undefined follows the system. */
  calm?: boolean;
  plumage: Plumage;
}

/** Everything the game remembers. It never leaves the browser. */
export interface Book extends Settings {
  runs: number;
  feathers: number;
  meters: number;
  multiplier: number;
  /** The best scores, highest first. */
  scores: number[];
  daily: { day: string; scores: number[] };
  /** Days in a row with a Daily Run, up to the last one played. */
  streak: number;
  achievements: string[];
}

export const emptyBook = (): Book => ({
  sound: false,
  easy: false,
  plumage: "dawn",
  runs: 0,
  feathers: 0,
  meters: 0,
  multiplier: 1,
  scores: [],
  daily: { day: "", scores: [] },
  streak: 0,
  achievements: [],
});

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= LIMIT;

const count = (value: unknown, otherwise = 0) => (isCount(value) ? value : otherwise);

const keepBest = (scores: number[]) => scores.sort((one, other) => other - one).slice(0, KEPT);

const scoresIn = (value: unknown) => keepBest(Array.isArray(value) ? value.filter(isCount) : []);

/** Reads TEXT and replaces whatever is missing or broken, so an old or edited book never stops the
 * game. */
export function parseBook(text: string | null): Book {
  const book = emptyBook();

  let saved: unknown;

  try {
    saved = JSON.parse(text ?? "");
  } catch {
    return book;
  }

  if (!isObject(saved)) return book;

  const daily = isObject(saved.daily) ? saved.daily : {};
  const names = Array.isArray(saved.achievements) ? saved.achievements : [];

  Object.assign(book, {
    sound: saved.sound === true,
    easy: saved.easy === true,
    runs: count(saved.runs),
    feathers: count(saved.feathers),
    meters: count(saved.meters),
    multiplier: count(saved.multiplier, 1),
    scores: scoresIn(saved.scores),
    daily: {
      day: typeof daily.day === "string" ? daily.day.slice(0, 10) : "",
      scores: scoresIn(daily.scores),
    },
    streak: count(saved.streak),
    achievements: names.filter((name) => typeof name === "string"),
  } satisfies Partial<Book>);

  if (typeof saved.calm === "boolean") book.calm = saved.calm;

  const plumage = PLUMAGE_NAMES.find((name) => name === saved.plumage);

  if (plumage && isUnlocked(plumage, book)) book.plumage = plumage;

  return book;
}

const dayBefore = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);

  return dayOf(new Date(year!, month! - 1, date! - 1));
};

/** The book of DAY: a new day begins with an empty board, and a missed one ends the streak. */
export function turnTo(book: Book, day: string): Book {
  if (book.daily.day === day) return book;

  const goesOn = book.daily.day === dayBefore(day);

  return { ...book, daily: { day: book.daily.day, scores: [] }, streak: goesOn ? book.streak : 0 };
}

/** BOOK after RUN, which was the one of DAY when that is given. */
export function write(book: Book, run: Run, day?: string): Book {
  const next: Book = {
    ...book,
    feathers: book.feathers + run.feathers,
    meters: Math.max(book.meters, run.meters),
    multiplier: Math.max(book.multiplier, run.bestMultiplier),
    scores: keepBest([...book.scores, run.score]),
  };

  if (day !== undefined) {
    const isFirst = book.daily.day !== day;
    const today = turnTo(book, day);

    next.daily = { day, scores: keepBest([...(isFirst ? [] : book.daily.scores), run.score]) };
    next.streak = isFirst ? today.streak + 1 : book.streak;
  }

  // Feathers and runs of this run are counted by the achievements themselves.
  const met = earned(run, { ...next, feathers: book.feathers });

  next.runs = book.runs + 1;
  next.achievements = [...book.achievements, ...met.map(({ id }) => id)];

  return next;
}

const KEY = "pyro-run";

export function loadBook(): Book {
  try {
    return parseBook(localStorage.getItem(KEY));
  } catch {
    return emptyBook();
  }
}

/** Tells whether the browser keeps it. */
export function saveBook(book: Book): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(book));

    return true;
  } catch {
    return false;
  }
}
