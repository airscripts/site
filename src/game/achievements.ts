import type { Plumage } from "../world/raptor/skins";
import { BODIES } from "./bodies";
import { POWERS } from "./course";
import { GUESTS, HAPPENINGS } from "./happenings";
import type { Book } from "./records";
import type { Run } from "./run";
import { isComplete } from "./shop";
import type { ZoneName } from "./zones";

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

const reach = (id: string, name: string, meters: number): Achievement => ({
  id,
  name,
  text: `Run ${meters.toLocaleString("en-US")} meters.`,
  isMet: (run) => run.meters >= meters,
});

const enter = (id: string, name: string, zone: ZoneName, text: string): Achievement => ({
  id,
  name,
  text,
  isMet: (run) => run.zones.has(zone),
});

const score = (id: string, name: string, points: number): Achievement => ({
  id,
  name,
  text: `Score ${points.toLocaleString("en-US")} points.`,
  isMet: (run) => run.score >= points,
});

const collect = (id: string, name: string, feathers: number): Achievement => ({
  id,
  name,
  text: `Collect ${feathers.toLocaleString("en-US")} feathers in one run.`,
  isMet: (run) => run.feathers >= feathers,
});

const gather = (id: string, name: string, feathers: number): Achievement => ({
  id,
  name,
  text: `Collect ${feathers.toLocaleString("en-US")} feathers in all.`,
  isMet: (run, book) => book.feathers + run.feathers >= feathers,
});

const streak = (id: string, name: string, days: number): Achievement => ({
  id,
  name,
  text: `Play the Daily Run ${days} days in a row.`,
  isMet: (_, book) => book.streak >= days,
});

const times = (id: string, name: string, runs: number): Achievement => ({
  id,
  name,
  text: `Run ${runs} times.`,
  isMet: (run, book) => book.runs + (run.over ? 1 : 0) >= runs,
});

/** Whether everything in ALL happened, before RUN or in it. */
const hasAll = (all: object, known: readonly string[], now: Iterable<string | undefined>) => {
  const seen = new Set<string | undefined>([...known, ...now]);

  return Object.keys(all).every((item) => seen.has(item));
};

const feats: readonly Achievement[] = [
  reach("steps", "First Steps", 250),
  reach("marathon", "Marathon", 2_000),
  reach("ultra", "Ultra Marathon", 5_000),
  reach("continental", "Continental Drift", 10_000),

  {
    ...enter("night", "Night Owl", "pass", "Reach the Frozen Pass."),
    plumage: "midnight",
  },
  enter("spelunker", "Spelunker", "cave", "Reach the Crystal Cave."),
  enter("beyond", "Beyond", "beyond", "Reach what lies after the Lava Fields."),
  {
    id: "world",
    name: "Around The World",
    text: "Come back to the Dawn Meadow.",
    isMet: (run) => run.lap >= 1,
  },

  score("points", "Getting Warm", 5_000),
  { ...score("legend", "Living Legend", 20_000), plumage: "legend" },
  score("myth", "Myth", 60_000),
  score("deity", "Local Deity", 150_000),

  collect("fluffy", "Fluffy", 150),
  collect("feathered", "Overdressed", 400),
  { ...gather("pillow", "Pillow Factory", 1_000), plumage: "moss" },
  gather("mattress", "Mattress Empire", 25_000),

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
    id: "barber",
    name: "Barber",
    text: "500 close ones in all.",
    isMet: (run, book) => book.totals.nears + run.nears >= 500,
  },
  {
    id: "fire",
    name: "On Fire",
    text: "Bring the combo to x8.",
    isMet: (run) => run.bestMultiplier >= 8,
  },
  {
    id: "wildfire",
    name: "Wildfire",
    text: "Bring the combo to x16, with a little help.",
    isMet: (run) => run.bestMultiplier >= 16,
  },

  {
    id: "thief",
    name: "Fire Thief",
    text: "Get through an eruption of the volcano.",
    plumage: "ember",
    isMet: (run) => run.survived.has("eruption"),
  },
  {
    id: "weather",
    name: "All Weather",
    text: "Get through every kind of event.",
    isMet: (run, book) => hasAll(HAPPENINGS, book.totals.survived, run.survived),
  },
  {
    id: "stormy",
    name: "Stormy Day",
    text: "Get through four kinds of events in one run.",
    isMet: (run) => run.survived.size >= 4,
  },

  {
    id: "eggcellent",
    name: "Eggcellent",
    text: "Let the shell take the hit.",
    isMet: (run) => run.saves >= 1,
  },
  {
    id: "omelette",
    name: "Omelette",
    text: "Let three shells take the hit in one run.",
    isMet: (run) => run.saves >= 3,
  },
  {
    id: "unstoppable",
    name: "Unstoppable",
    text: "Break ten things in one run.",
    isMet: (run) => run.smashed >= 10,
  },
  {
    id: "demolition",
    name: "Demolition",
    text: "Break 1,000 things in all.",
    isMet: (run, book) => book.totals.smashed + run.smashed >= 1_000,
  },
  {
    id: "collector",
    name: "Collector",
    text: "Find six different powers in one run.",
    isMet: (run) => run.found.size >= 6,
  },
  {
    id: "powers",
    name: "Power Tour",
    text: "Find every power there is.",
    isMet: (run, book) =>
      POWERS.every((power) => run.found.has(power) || book.totals.powers.includes(power)),
  },
  {
    id: "ride",
    name: "Frequent Flyer",
    text: "Collect 25 feathers on one Ptero Ride.",
    isMet: (run) => run.bestRide >= 25,
  },
  {
    id: "rex",
    name: "Rextinction",
    text: "Break ten things in one Rex Mode. Bigger Bones help.",
    isMet: (run) => run.bestRex >= 10,
  },
  {
    id: "midas",
    name: "Midas",
    text: "Turn 100 things into feathers in all.",
    isMet: (run, book) => book.totals.gilded + run.gilded >= 100,
  },
  {
    id: "parent",
    name: "Helicopter Parent",
    text: "Bring both chicks through a whole Pack.",
    isMet: (run) => run.families >= 1,
  },

  {
    id: "rebirth",
    name: "Out Of The Shell",
    text: "Hatch again after a fall.",
    isMet: (run) => run.hatched >= 1,
  },
  {
    id: "early",
    name: "Early Bird",
    text: "Hatch with two and a half seconds to spare.",
    isMet: (run) => run.earliest >= 2.5,
  },
  {
    id: "lives",
    name: "Three Lives",
    text: "Hatch twice in one run.",
    isMet: (run) => run.hatched >= 2,
  },
  {
    id: "phoenix",
    name: "Phoenix",
    text: "Hatch 50 times in all.",
    isMet: (run, book) => book.totals.hatched + run.hatched >= 50,
  },

  {
    id: "purist",
    name: "Purist",
    text: "Run 2,000 meters without a single power.",
    isMet: (run) => run.meters >= 2_000 && run.taken === 0,
  },
  {
    id: "minimalist",
    name: "Minimalist",
    text: "Run 150 meters without a feather.",
    isMet: (run) => (run.bareMeters ?? run.meters) >= 150,
  },
  {
    id: "flightless",
    name: "Flightless",
    text: "Run 2,500 meters without a flap.",
    isMet: (run) => run.meters >= 2_500 && run.flaps === 0,
  },
  {
    id: "hangtime",
    name: "Hang Time",
    text: "Stay in the air for two seconds.",
    isMet: (run) => run.longestAir >= 2,
  },

  {
    id: "customer",
    name: "Nest Egg",
    text: "Buy something in The Nest.",
    isMet: (_, book) => book.spent > 0,
  },
  {
    id: "tycoon",
    name: "Feather Tycoon",
    text: "Buy every upgrade in The Nest.",
    isMet: (_, book) => isComplete(book.levels),
  },

  streak("habit", "Daily Habit", 3),
  streak("month", "Creature Of Habit", 30),
  times("again", "One More", 50),
  times("evolution", "Evolution Takes Time", 500),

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
  {
    id: "selection",
    name: "Natural Selection",
    text: "Let everything that can end a run end one.",
    secret: true,
    isMet: (run, book) => hasAll(BODIES, book.totals.ends, [run.endedBy]),
  },
  {
    id: "golden",
    name: "Goldfinger",
    text: "Catch a golden ptero.",
    secret: true,
    isMet: (run) => run.met.has("golden"),
  },
  {
    id: "family",
    name: "Family Reunion",
    text: "Meet a chicken, your great-grandchild.",
    secret: true,
    isMet: (run) => run.met.has("chicken"),
  },
  {
    id: "contact",
    name: "First Contact",
    text: "Meet a visitor from very far away.",
    secret: true,
    isMet: (run) => run.met.has("visitor"),
  },
  {
    id: "guests",
    name: "Good Company",
    text: "Meet every guest there is.",
    secret: true,
    isMet: (run, book) => hasAll(GUESTS, book.totals.met, run.met),
  },
];

/** The last one asks for all the others, those of the same moment too. */
const everything: Achievement = {
  id: "everything",
  name: "Apex",
  text: "Do everything else on this list.",
  isMet: (run, book) =>
    feats.every(({ id, isMet }) => book.achievements.includes(id) || isMet(run, book)),
};

export const achievements: readonly Achievement[] = [...feats, everything];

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
