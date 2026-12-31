import { type Plumage, PLUMAGE_NAMES } from "../world/raptor/skins";
import { achievements, earned, isUnlocked } from "./achievements";
import { BODIES } from "./bodies";
import { BOSSES } from "./bosses";
import { POWERS } from "./course";
import { GUESTS, HAPPENINGS } from "./happenings";
import { KEEPSAKE_NAMES, type KeepsakeName } from "./keepsakes";
import { dayOf } from "./random";
import { type Creature, CREATURE_NAMES } from "./creatures";
import type { Run } from "./run";
import { CHAPTERS } from "./saga";
import {
  emptyKit,
  type Kit,
  type Levels,
  PLUMAGE_PRICES,
  priceOf,
  type Supplies,
  SUPPLIES,
  type Supply,
  type Upgrade,
  UPGRADES,
  comebackPrice,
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
  meters: number;
  seconds: number;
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

interface Story {
  /** The furthest chapter one may begin with, or the number of chapters after the end. */
  chapter: number;
  finished: number;
  /** The fewest seconds from the first chapter to the end in one run, or 0. */
  best: number;
}

/** Everything the game remembers. It never leaves the browser. */
export interface Book extends Settings, Kit {
  runs: number;
  feathers: number;
  meters: number;
  multiplier: number;
  /** The best scores of the Endless Run, highest first. */
  scores: number[];
  /** The best scores of the last day with a Daily Run, and the best one of all days. */
  daily: { day: string; scores: number[]; best: number };
  /** Days in a row with a Daily Run, up to the last one played. */
  streak: number;
  achievements: string[];
  /** Feathers left in the shop. */
  spent: number;
  /** Legendary Feathers found, those of them that are gone, and the plumages they bought. */
  legends: number;
  legendsSpent: number;
  owned: Plumage[];
  story: Story;
  keepsakes: KeepsakeName[];
  /** How often Pyro met each animal. */
  seen: Partial<Record<Creature, number>>;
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
  daily: { day: "", scores: [], best: 0 },
  streak: 0,
  achievements: [],
  spent: 0,
  legends: 0,
  legendsSpent: 0,
  owned: [],
  story: { chapter: 0, finished: 0, best: 0 },
  keepsakes: [],
  seen: {},
  totals: {
    meters: 0,
    seconds: 0,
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

/** What of VALUE is one of KNOWN, each once: anything else would only take up room. */
const those = (value: unknown, known: readonly string[]) =>
  Array.isArray(value) ? known.filter((item) => value.includes(item)) : [];

/** ONE and MORE together, and no more than comes back from a saved book. */
const sum = (one: number, more: number) => Math.min(LIMIT, one + more);

const keepBest = (scores: number[]) => scores.sort((one, other) => other - one).slice(0, KEPT);

const scoresIn = (value: unknown) => keepBest(Array.isArray(value) ? value.filter(isCount) : []);

/** Every run together is at least as long as the FARTHEST one, also in a book from before that was
 * counted. */
function totalsIn(value: unknown, farthest: number): Totals {
  const saved = isObject(value) ? value : {};

  return {
    meters: Math.max(farthest, count(saved.meters)),
    seconds: count(saved.seconds),
    smashed: count(saved.smashed),
    nears: count(saved.nears),
    laps: count(saved.laps),
    ends: those(saved.ends, Object.keys(BODIES)),
    survived: those(saved.survived, Object.keys(HAPPENINGS)),
    met: those(saved.met, Object.keys(GUESTS)),
    powers: those(saved.powers, POWERS),
    hatched: count(saved.hatched),
    gilded: count(saved.gilded),
    beaten: those(saved.beaten, Object.keys(BOSSES)),
    victories: count(saved.victories),
  };
}

function storyIn(value: unknown): Story {
  const saved = isObject(value) ? value : {};

  return {
    chapter: Math.min(count(saved.chapter), CHAPTERS.length),
    finished: count(saved.finished),
    best: count(saved.best),
  };
}

function seenIn(value: unknown): Book["seen"] {
  const saved = isObject(value) ? value : {};

  return Object.fromEntries(
    CREATURE_NAMES.map((name) => [name, count(saved[name])]).filter(([, times]) => times !== 0),
  );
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
  try {
    return bookIn(JSON.parse(text ?? ""));
  } catch {
    return emptyBook();
  }
}

/** The book in SAVED, which may be anything. */
export function bookIn(saved: unknown): Book {
  const book = emptyBook();

  if (!isObject(saved)) return book;

  const daily = isObject(saved.daily) ? saved.daily : {};
  const totals = totalsIn(saved.totals, count(saved.meters));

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
      best: Math.max(count(daily.best), ...scoresIn(daily.scores)),
    },
    streak: count(saved.streak),
    achievements: those(
      saved.achievements,
      achievements.map(({ id }) => id),
    ),
    spent: Math.min(count(saved.spent), count(saved.feathers)),
    legends: count(saved.legends),
    legendsSpent: Math.min(count(saved.legendsSpent), count(saved.legends)),
    owned: those(saved.owned, Object.keys(PLUMAGE_PRICES)) as Plumage[],
    story: storyIn(saved.story),
    keepsakes: those(saved.keepsakes, KEEPSAKE_NAMES) as KeepsakeName[],
    // An older book tells of the animals only through the bosses that were beaten.
    seen: { ...Object.fromEntries(totals.beaten.map((boss) => [boss, 1])), ...seenIn(saved.seen) },
    totals,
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

  return { ...book, daily: { ...book.daily, scores: [] }, streak: goesOn ? book.streak : 0 };
}

const both = (known: string[], more: Iterable<string | undefined>) => [
  ...new Set([...known, ...[...more].filter((item) => item !== undefined)]),
];

/** TOTALS with what RUN did. */
const addUp = (totals: Totals, run: Run): Totals => ({
  meters: sum(totals.meters, run.meters),
  seconds: sum(totals.seconds, Math.round(run.seconds)),
  smashed: sum(totals.smashed, run.smashed),
  nears: sum(totals.nears, run.nears),
  laps: sum(totals.laps, run.lap),
  ends: both(totals.ends, [run.endedBy]),
  survived: both(totals.survived, run.survived),
  met: both(totals.met, run.met),
  powers: both(totals.powers, run.found),
  hatched: sum(totals.hatched, run.hatched),
  gilded: sum(totals.gilded, run.gilded),
  beaten: both(totals.beaten, run.beaten),
  victories: sum(totals.victories, run.victories),
});

/** The best score of the Endless Run or, when IS_DAILY, of every Daily Run so far. */
export const bestOf = (book: Book, isDaily: boolean) =>
  isDaily ? book.daily.best : (book.scores[0] ?? 0);

/** The feathers one can spend. */
export const purseOf = (book: Book) => book.feathers - book.spent;

/** The Legendary Feathers one still has. */
export const legendsOf = (book: Book) => book.legends - book.legendsSpent;

/** BOOK after buying PLUMAGE, or the same book when it is too dear or bought already. */
export function buyPlumage(book: Book, plumage: Plumage): Book {
  const price = PLUMAGE_PRICES[plumage];

  if (price === undefined || price > legendsOf(book) || book.owned.includes(plumage)) return book;

  return {
    ...book,
    owned: [...book.owned, plumage],
    plumage,
    legendsSpent: book.legendsSpent + price,
  };
}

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

/** What STORY says after RUN told a part of it. */
function tell(story: Story, run: Run): Story {
  const { chapter, finished, best } = story;
  const isWhole = run.isHome && run.chapter === 0;
  const seconds = Math.ceil(run.seconds);

  return {
    chapter: Math.max(chapter, run.reached ?? 0),
    finished: sum(finished, run.isHome ? 1 : 0),
    best: isWhole ? Math.min(best || Infinity, seconds) : best,
  };
}

const meet = (seen: Book["seen"], run: Run): Book["seen"] => {
  const next = { ...seen };

  for (const [name, times] of run.seen) next[name] = sum(next[name] ?? 0, times);

  return next;
};

/** BOOK after RUN, which was the one of DAY when that is given. */
export function write(book: Book, run: Run, day?: string): Book {
  const next: Book = {
    ...book,
    feathers: sum(book.feathers, run.feathers),
    meters: Math.max(book.meters, run.meters),
    multiplier: Math.max(book.multiplier, run.bestMultiplier),
    legends: sum(book.legends, run.legends),
    seen: meet(book.seen, run),
  };

  // The three ways to run are never compared.
  if (run.chapter !== undefined) next.story = tell(book.story, run);
  else if (day === undefined) {
    next.scores = keepBest([...book.scores, run.score]);
  } else {
    const isFirst = book.daily.day !== day;
    const today = turnTo(book, day);

    next.daily = {
      day,
      scores: keepBest([...today.daily.scores, run.score]),
      best: Math.max(book.daily.best, run.score),
    };

    next.streak = isFirst ? sum(today.streak, 1) : book.streak;
  }

  // What this run adds to the sums is counted by the achievements themselves.
  const met = earned(run, {
    ...next,
    feathers: book.feathers,
    legends: book.legends,
    seen: book.seen,
  });

  next.runs = sum(book.runs, 1);
  next.totals = addUp(book.totals, run);

  next.achievements = [...book.achievements, ...met.map(({ id }) => id)];

  return next;
}

/** What a run added to the sums of a book. */
export type Share = Pick<Book, "feathers" | "legends"> & {
  score: number | undefined;
  seen: ReadonlyMap<Creature, number>;
  totals: Pick<Totals, (typeof SUMS)[number]>;
};

const SUMS = [
  "meters",
  "seconds",
  "smashed",
  "nears",
  "laps",
  "hatched",
  "gilded",
  "victories",
] as const satisfies readonly (keyof Totals)[];

/** What RUN adds to a book right now. */
export function shareOf(run: Run): Share {
  const { feathers, legends, score, chapter, seen } = run;
  const totals = addUp(emptyBook().totals, run);

  return {
    feathers,
    legends,
    score: chapter === undefined ? score : undefined,
    seen: new Map(seen),
    totals,
  };
}

/**
 * BOOK without SHARE, for a run that goes on after it was written. It is written again as a whole, and until then the
 * book that is saved keeps the first part.
 */
export function without(book: Book, share: Share): Book {
  const less = (all: number, part: number) => Math.max(0, all - part);
  const totals = { ...book.totals };
  const seen = { ...book.seen };
  const scores = [...book.scores];
  const place = share.score === undefined ? -1 : scores.indexOf(share.score);

  for (const name of SUMS) totals[name] = less(totals[name], share.totals[name]);
  for (const [name, times] of share.seen) seen[name] = less(seen[name] ?? 0, times);
  if (place >= 0) scores.splice(place, 1);

  return {
    ...book,
    runs: less(book.runs, 1),
    feathers: less(book.feathers, share.feathers),
    legends: less(book.legends, share.legends),
    totals,
    seen,
    scores,
  };
}

/** BOOK after paying for the way back into RUN, or nothing when there are too few Legendary Feathers. */
export function payComeback(book: Book, run: Run): Book | undefined {
  const price = comebackPrice(run.revived);

  if (price > legendsOf(book)) return undefined;

  return { ...book, legendsSpent: book.legendsSpent + price };
}

/** What nobody with this BOOK has found yet. */
export const wantedOf = (book: Book) =>
  KEEPSAKE_NAMES.filter((name) => !book.keepsakes.includes(name));

/** BOOK with the keepsake NAME, which nobody finds twice. */
export const withKeepsake = (book: Book, name: KeepsakeName): Book =>
  book.keepsakes.includes(name) ? book : { ...book, keepsakes: [...book.keepsakes, name] };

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
