import type { Plumage } from "../world/raptor/skins";
import type { Book } from "./records";
import type { Run } from "./run";
import { POWERS } from "./course";

export interface Achievement {
  id: string;
  name: string;
  text: string;
  /** Shown only as a question mark until it is found. */
  secret?: boolean;
  /** The feathers that it gives. */
  plumage?: Plumage;
  /** BOOK holds what came before RUN, which may still go on. */
  isMet(run: Run, book: Book): boolean;
}

export const achievements: readonly Achievement[] = [
  {
    id: "steps",
    name: "First Steps",
    text: "Run 250 meters.",
    isMet: (run) => run.meters >= 250,
  },
  {
    id: "night",
    name: "Night Owl",
    text: "Run 500 meters, until the light changes.",
    plumage: "midnight",
    isMet: (run) => run.meters >= 500,
  },
  {
    id: "thief",
    name: "Fire Thief",
    text: "Get through an eruption of the volcano.",
    plumage: "ember",
    isMet: (run) => run.eruptions >= 1,
  },
  {
    id: "marathon",
    name: "Marathon",
    text: "Run 2,000 meters.",
    isMet: (run) => run.meters >= 2_000,
  },
  {
    id: "fluffy",
    name: "Fluffy",
    text: "Collect 100 feathers in one run.",
    isMet: (run) => run.feathers >= 100,
  },
  {
    id: "pillow",
    name: "Pillow Factory",
    text: "Collect 1,000 feathers in all.",
    plumage: "moss",
    isMet: (run, book) => book.feathers + run.feathers >= 1_000,
  },
  {
    id: "shave",
    name: "Close Shave",
    text: "Clear something by a hair.",
    isMet: (run) => run.nears >= 1,
  },
  {
    id: "daredevil",
    name: "Daredevil",
    text: "Ten close ones in one run.",
    isMet: (run) => run.nears >= 10,
  },
  {
    id: "fire",
    name: "On Fire",
    text: "Bring the combo to x8.",
    isMet: (run) => run.bestMultiplier >= 8,
  },
  {
    id: "eggcellent",
    name: "Eggcellent",
    text: "Let the shell take the hit.",
    isMet: (run) => run.saves >= 1,
  },
  {
    id: "unstoppable",
    name: "Unstoppable",
    text: "Break five things in one run.",
    isMet: (run) => run.smashed >= 5,
  },
  {
    id: "collector",
    name: "Collector",
    text: "Find all five powers in one run.",
    isMet: (run) => run.found.size === POWERS.length,
  },
  {
    id: "habit",
    name: "Daily Habit",
    text: "Play the Daily Run three days in a row.",
    isMet: (_, book) => book.streak >= 3,
  },
  {
    id: "again",
    name: "One More",
    text: "Run 50 times.",
    isMet: (run, book) => book.runs + (run.over ? 1 : 0) >= 50,
  },
  {
    id: "legend",
    name: "Living Legend",
    text: "Score 20,000 points.",
    plumage: "legend",
    isMet: (run) => run.score >= 20_000,
  },
  {
    id: "gravity",
    name: "Gravity Works",
    text: "Meet the very first thing on the way.",
    secret: true,
    isMet: (run) => run.over && run.meters < 30,
  },
  {
    id: "extinct",
    name: "Extinct",
    text: "Go the way of all the others: by meteor.",
    secret: true,
    isMet: (run) => run.endedBy === "meteor",
  },
];

/** What RUN has just earned and BOOK does not list yet. */
export const earned = (run: Run, book: Book) =>
  achievements.filter(({ id, isMet }) => !book.achievements.includes(id) && isMet(run, book));

/** The achievement that gives PLUMAGE. The one Pyro was born with needs none. */
export const sourceOf = (plumage: Plumage) =>
  achievements.find((achievement) => achievement.plumage === plumage);

export function isUnlocked(plumage: Plumage, book: Book): boolean {
  const source = sourceOf(plumage);

  return !source || book.achievements.includes(source.id);
}
