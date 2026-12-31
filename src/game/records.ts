import { type Plumage, PLUMAGE_NAMES } from "../world/raptor/skins";
import { earned, isUnlocked } from "./achievements";
import { dayOf } from "./random";
import type { Run } from "./run";
import {
  emptyKit,
  type Kit,
  type Levels,
  priceOf,
  type Supplies,
  SUPPLIES,
  type Supply,
  type Upgrade,
  UPGRADES,
} from "./shop";

/** How many own runs a board remembers. */
const KEPT = 5;
const LIMIT = 1e9;

export interface Settings {
  sound: boolean;
  /** Whether a tune plays along, when there is sound. */
  music: boolean;
  /** Everything a little slower. */
  easy: boolean;
  /** Undefined follows the system. */
  calm?: boolean;
  plumage: Plumage;
}

/** What all runs together did. */
interface Totals {
  smashed: number;
  nears: number;
  /** How often Pyro came through all zones. */
  laps: number;
  /** Everything that ended a run, came over the land, or was met at least once. */
  ends: string[];
  survived: string[];
  met: string[];
  powers: string[];
  hatched: number;
  gilded: number;
  /** Who was chased away at least once, and how often in all. */
  beaten: string[];
  victories: number;
}

/** Everything the game remembers. It never leaves the browser. */
export interface Book extends Settings, Kit {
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
  /** Feathers left in the shop. */
  spent: number;
  totals: Totals;
}

export const emptyBook = (): Book => ({
  sound: false,
  music: true,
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
  spent: 0,
  totals: {
    smashed: 0,
    nears: 0,
    laps: 0,
    ends: [],
    survived: [],
    met: [],
    powers: [],
    hatched: 0,
    gilded: 0,
    beaten: [],
    victories: 0,
  },
  ...emptyKit(),
});

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= LIMIT;

const count = (value: unknown, otherwise = 0) => (isCount(value) ? value : otherwise);

const texts = (value: unknown) =>
  Array.isArray(value) ? value.filter((item) => typeof item === "string").slice(0, 100) : [];

const keepBest = (scores: number[]) => scores.sort((one, other) => other - one).slice(0, KEPT);

const scoresIn = (value: unknown) => keepBest(Array.isArray(value) ? value.filter(isCount) : []);

function totalsIn(value: unknown): Totals {
  const saved = isObject(value) ? value : {};

  return {
    smashed: count(saved.smashed),
    nears: count(saved.nears),
    laps: count(saved.laps),
    ends: texts(saved.ends),
    survived: texts(saved.survived),
    met: texts(saved.met),
    powers: texts(saved.powers),
    hatched: count(saved.hatched),
    gilded: count(saved.gilded),
    beaten: texts(saved.beaten),
    victories: count(saved.victories),
  };
}

function levelsIn(value: unknown): Levels {
  const { levels } = emptyKit();

  for (const name of Object.keys(levels) as Upgrade[]) {
    const level = isObject(value) ? count(value[name]) : 0;

    levels[name] = Math.min(level, UPGRADES[name].prices.length);
  }

  return levels;
}

function suppliesIn(value: unknown): Supplies {
  const { supplies } = emptyKit();

  for (const name of Object.keys(supplies) as Supply[]) {
    supplies[name] = isObject(value) && value[name] === true;
  }

  return supplies;
}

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

  Object.assign(book, {
    sound: saved.sound === true,
    music: saved.music !== false,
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
    achievements: texts(saved.achievements),
    spent: Math.min(count(saved.spent), count(saved.feathers)),
    totals: totalsIn(saved.totals),
    levels: levelsIn(saved.levels),
    supplies: suppliesIn(saved.supplies),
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

const both = (known: string[], more: Iterable<string | undefined>) => [
  ...new Set([...known, ...[...more].filter((item) => item !== undefined)]),
];

/** TOTALS with what RUN did. */
const addUp = (totals: Totals, run: Run): Totals => ({
  smashed: totals.smashed + run.smashed,
  nears: totals.nears + run.nears,
  laps: totals.laps + run.lap,
  ends: both(totals.ends, [run.endedBy]),
  survived: both(totals.survived, run.survived),
  met: both(totals.met, run.met),
  powers: both(totals.powers, run.found),
  hatched: totals.hatched + run.hatched,
  gilded: totals.gilded + run.gilded,
  beaten: both(totals.beaten, run.beaten),
  victories: totals.victories + run.victories,
});

/** The feathers one can spend. */
export const purseOf = (book: Book) => book.feathers - book.spent;

/** BOOK after buying the next step of NAME, or the same book when it is too dear or complete. */
export function buyUpgrade(book: Book, name: Upgrade): Book {
  const price = priceOf(name, book.levels);

  if (price === undefined || price > purseOf(book)) return book;

  const levels = { ...book.levels, [name]: book.levels[name] + 1 };

  return { ...book, levels, spent: book.spent + price };
}

/** BOOK after packing NAME for the next run, or the same book when that cannot be. */
export function buySupply(book: Book, name: Supply): Book {
  const { price } = SUPPLIES[name];

  if (book.supplies[name] || price > purseOf(book)) return book;

  return {
    ...book,
    supplies: { ...book.supplies, [name]: true },
    spent: book.spent + price,
  };
}

/** BOOK after an Endless Run took along what was packed. */
export const unpack = (book: Book): Book => ({ ...book, supplies: emptyKit().supplies });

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

    next.daily = { day, scores: keepBest([...today.daily.scores, run.score]) };
    next.streak = isFirst ? today.streak + 1 : book.streak;
  }

  // What this run adds to the sums is counted by the achievements themselves.
  const met = earned(run, { ...next, feathers: book.feathers });

  next.runs = book.runs + 1;
  next.totals = addUp(book.totals, run);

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

/** Without storage the records last until the page is left. */
export function saveBook(book: Book) {
  try {
    localStorage.setItem(KEY, JSON.stringify(book));
  } catch {
    // The game goes on.
  }
}
