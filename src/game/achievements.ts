import type { Plumage } from "../world/raptor/skins";
import { BODIES, isAttack } from "./bodies";
import { type Boss, BOSSES } from "./bosses";
import { POWERS } from "./course";
import { CREATURES } from "./creatures";
import { GUESTS, HAPPENINGS } from "./happenings";
import type { Book } from "./records";
import type { Run } from "./run";
import type { Trophy } from "./trophies";
import { isComplete, PLUMAGE_PRICES } from "./shop";
import type { ZoneName } from "./zones";

export interface Achievement {
  id: string;
  trophy: Trophy;
  name: string;
  text: string;
  /** Shown only as a question mark until it is found. */
  secret?: boolean;
  /** The feathers that it gives. */
  plumage?: Plumage;
  /** BOOK holds what came before RUN, which may still go on. */
  isMet(run: Run, book: Book): boolean;
}

const reach = (id: string, trophy: Trophy, name: string, meters: number): Achievement => ({
  id,
  trophy,
  name,
  text: `Run ${meters.toLocaleString("en-US")} meters.`,
  isMet: (run) => run.meters >= meters,
});

const enter = (
  id: string,
  trophy: Trophy,
  name: string,
  zone: ZoneName,
  text: string,
): Achievement => ({
  id,
  trophy,
  name,
  text,
  isMet: (run) => run.zones.has(zone),
});

const score = (id: string, trophy: Trophy, name: string, points: number): Achievement => ({
  id,
  trophy,
  name,
  text: `Score ${points.toLocaleString("en-US")} points.`,
  isMet: (run) => run.score >= points,
});

const collect = (id: string, trophy: Trophy, name: string, feathers: number): Achievement => ({
  id,
  trophy,
  name,
  text: `Collect ${feathers.toLocaleString("en-US")} feathers in one run.`,
  isMet: (run) => run.feathers >= feathers,
});

const gather = (id: string, trophy: Trophy, name: string, feathers: number): Achievement => ({
  id,
  trophy,
  name,
  text: `Collect ${feathers.toLocaleString("en-US")} feathers in all.`,
  isMet: (run, book) => book.feathers + run.feathers >= feathers,
});

const streak = (id: string, trophy: Trophy, name: string, days: number): Achievement => ({
  id,
  trophy,
  name,
  text: `Play the Daily Run ${days} days in a row.`,
  isMet: (_, book) => book.streak >= days,
});

const beat = (boss: Boss, name: string, text: string): Achievement => ({
  id: `beat-${boss}`,
  trophy: { tier: "silver", sign: { face: boss } },
  name,
  text,
  isMet: (run) => run.beaten.has(boss),
});

const times = (id: string, trophy: Trophy, name: string, runs: number): Achievement => ({
  id,
  trophy,
  name,
  text: `Run ${runs} times.`,
  isMet: (run, book) => book.runs + (run.over ? 1 : 0) >= runs,
});

/** What only a boss brings is not among it, because one could wait long for each of them. */
const LAND = Object.fromEntries(Object.entries(BODIES).filter(([name]) => !isAttack(name)));

/** Whether everything in ALL happened, before RUN or in it. */
const hasAll = (all: object, known: readonly string[], now: Iterable<string | undefined>) => {
  const seen = new Set<string | undefined>([...known, ...now]);

  return Object.keys(all).every((item) => seen.has(item));
};

const feats: readonly Achievement[] = [
  reach("steps", { tier: "bronze", sign: { pyro: 0.35 }, plaque: "250" }, "Off And Running", 250),
  reach("marathon", { tier: "silver", sign: "foot", plaque: "2K" }, "Marathon", 2_000),
  reach("ultra", { tier: "gold", sign: "flag", plaque: "5K" }, "Ultra Marathon", 5_000),
  reach(
    "continental",
    { tier: "gold", sign: "continents", plaque: "10K" },
    "Continental Drift",
    10_000,
  ),

  {
    ...enter(
      "night",
      { tier: "bronze", sign: "moon" },
      "Night Owl",
      "pass",
      "Reach the Frozen Pass.",
    ),
    plumage: "midnight",
  },
  enter(
    "spelunker",
    { tier: "silver", sign: { hazard: "crystal", size: 0.75 } },
    "Spelunker",
    "cave",
    "Reach the Crystal Cave.",
  ),
  enter(
    "beyond",
    { tier: "silver", sign: "planet" },
    "Beyond",
    "beyond",
    "Reach what lies after the Lava Fields.",
  ),
  {
    id: "world",
    trophy: { tier: "gold", sign: "globe" },
    name: "Around The World",
    text: "Come back to the Dawn Meadow.",
    isMet: (run) => run.lap >= 1,
  },

  score("points", { tier: "bronze", sign: "warm", plaque: "5K" }, "Getting Warm", 5_000),
  {
    ...score("legend", { tier: "gold", sign: "star", plaque: "20K" }, "Living Legend", 20_000),
    plumage: "legend",
  },
  score("myth", { tier: "gold", sign: "temple", plaque: "60K" }, "Myth", 60_000),
  score("deity", { tier: "gold", sign: "sun", plaque: "150K" }, "Local Deity", 150_000),

  collect("fluffy", { tier: "bronze", sign: "feather", plaque: "150" }, "Fluffy", 150),
  collect("feathered", { tier: "silver", sign: "feathers", plaque: "400" }, "Overdressed", 400),
  {
    ...gather("pillow", { tier: "silver", sign: "pillow", plaque: "1K" }, "Pillow Factory", 1_000),
    plumage: "moss",
  },
  gather("mattress", { tier: "gold", sign: "mattress", plaque: "25K" }, "Mattress Empire", 25_000),

  {
    id: "shave",
    trophy: { tier: "bronze", sign: "razor" },
    name: "Close Shave",
    text: "Clear something by a hair.",
    isMet: (run) => run.nears >= 1,
  },
  {
    id: "daredevil",
    trophy: { tier: "silver", sign: "devil", plaque: "10" },
    name: "Daredevil",
    text: "Ten close ones in one run.",
    isMet: (run) => run.nears >= 10,
  },
  {
    id: "barber",
    trophy: { tier: "gold", sign: "pole", plaque: "500" },
    name: "Barber",
    text: "500 close ones in all.",
    isMet: (run, book) => book.totals.nears + run.nears >= 500,
  },
  {
    id: "fire",
    trophy: { tier: "silver", sign: "fire", plaque: "x8" },
    name: "On Fire",
    text: "Bring the combo to x8.",
    isMet: (run) => run.bestMultiplier >= 8,
  },
  {
    id: "wildfire",
    trophy: { tier: "gold", sign: "wildfire", plaque: "x16" },
    name: "Wildfire",
    text: "Bring the combo to x16, with a little help.",
    isMet: (run) => run.bestMultiplier >= 16,
  },

  {
    id: "thief",
    trophy: { tier: "silver", sign: "volcano" },
    name: "Fire Thief",
    text: "Get through an eruption of the volcano.",
    plumage: "ember",
    isMet: (run) => run.survived.has("eruption"),
  },
  {
    id: "weather",
    trophy: { tier: "silver", sign: "umbrella" },
    name: "All Weather",
    text: "Get through every kind of event.",
    isMet: (run, book) => hasAll(HAPPENINGS, book.totals.survived, run.survived),
  },
  {
    id: "stormy",
    trophy: { tier: "gold", sign: "storm", plaque: "4" },
    name: "Stormy Day",
    text: "Get through four kinds of events in one run.",
    isMet: (run) => run.survived.size >= 4,
  },

  beat("trike", "Ice Breaker", "Beat Frostbite."),
  beat("ptera", "Checkmate", "Beat Queen Ptera."),
  beat("magma", "Fire Fighter", "Beat Magmasaur."),
  beat("anky", "Ball Games", "Beat Wrecking Ball."),
  beat("rex", "Long Live Pyro", "Beat King Rex."),
  beat("spino", "Out Of The Sails", "Beat Sailback."),
  {
    id: "slayer",
    trophy: { tier: "gold", sign: "sword" },
    name: "Who Is Extinct Now?",
    text: "Beat every boss.",
    isMet: (run, book) => hasAll(BOSSES, book.totals.beaten, run.beaten),
  },
  {
    id: "clean",
    trophy: { tier: "gold", sign: "shield" },
    name: "Not A Scratch",
    text: "Beat a boss without being hit.",
    isMet: (run) => run.cleanVictories >= 1,
  },
  {
    id: "rush",
    trophy: { tier: "gold", sign: "swords", plaque: "3" },
    name: "Boss Rush",
    text: "Beat three bosses in one run.",
    isMet: (run) => run.victories >= 3,
  },
  {
    id: "chain",
    trophy: { tier: "gold", sign: "bone", plaque: "25" },
    name: "Food Chain",
    text: "Beat 25 bosses in all.",
    isMet: (run, book) => book.totals.victories + run.victories >= 25,
  },

  {
    id: "eggcellent",
    trophy: { tier: "bronze", sign: "shell" },
    name: "Eggcellent",
    text: "Let the shell take the hit.",
    isMet: (run) => run.saves >= 1,
  },
  {
    id: "omelette",
    trophy: { tier: "silver", sign: "omelette" },
    name: "Omelette",
    text: "Let three shells take the hit in one run.",
    isMet: (run) => run.saves >= 3,
  },
  {
    id: "unstoppable",
    trophy: { tier: "bronze", sign: "rubble" },
    name: "Unstoppable",
    text: "Break ten things in one run.",
    isMet: (run) => run.smashed >= 10,
  },
  {
    id: "demolition",
    trophy: { tier: "gold", sign: "hammer", plaque: "1K" },
    name: "Demolition",
    text: "Break 1,000 things in all.",
    isMet: (run, book) => book.totals.smashed + run.smashed >= 1_000,
  },
  {
    id: "collector",
    trophy: { tier: "silver", sign: "six" },
    name: "Collector",
    text: "Find six different powers in one run.",
    isMet: (run) => run.found.size >= 6,
  },
  {
    id: "powers",
    trophy: { tier: "silver", sign: "bag" },
    name: "Power Tour",
    text: "Find every power there is.",
    isMet: (run, book) =>
      POWERS.every((power) => run.found.has(power) || book.totals.powers.includes(power)),
  },
  {
    id: "ride",
    trophy: { tier: "bronze", sign: { hazard: "low", size: 0.62 } },
    name: "Frequent Flyer",
    text: "Collect 25 feathers on one Ptero Ride.",
    isMet: (run) => run.bestRide >= 25,
  },
  {
    id: "rex",
    trophy: { tier: "silver", sign: { hazard: "bones", size: 0.5 } },
    name: "Rextinction",
    text: "Break ten things in one Rex Mode. Bigger Bones help.",
    isMet: (run) => run.bestRex >= 10,
  },
  {
    id: "midas",
    trophy: { tier: "silver", sign: "coins", plaque: "100" },
    name: "Midas",
    text: "Turn 100 things into feathers in all.",
    isMet: (run, book) => book.totals.gilded + run.gilded >= 100,
  },
  {
    id: "parent",
    trophy: { tier: "bronze", sign: "chicks" },
    name: "Helicopter Parent",
    text: "Bring both chicks through a whole Pack.",
    isMet: (run) => run.families >= 1,
  },

  {
    id: "rebirth",
    trophy: { tier: "bronze", sign: { pyro: 0 } },
    name: "Out Of The Shell",
    text: "Hatch again after a fall.",
    isMet: (run) => run.hatched >= 1,
  },
  {
    id: "early",
    trophy: { tier: "silver", sign: "dawn" },
    name: "Early Bird",
    text: "Hatch with two and a half seconds to spare.",
    isMet: (run) => run.earliest >= 2.5,
  },
  {
    id: "lives",
    trophy: { tier: "silver", sign: "eggs" },
    name: "Three Lives",
    text: "Hatch twice in one run.",
    isMet: (run) => run.hatched >= 2,
  },
  {
    id: "phoenix",
    trophy: { tier: "gold", sign: "phoenix", plaque: "25" },
    name: "Phoenix",
    text: "Hatch 25 times in all.",
    isMet: (run, book) => book.totals.hatched + run.hatched >= 25,
  },

  {
    id: "story",
    trophy: { tier: "gold", sign: "valley" },
    name: "The Last Egg",
    text: "Bring it home, at the end of the story.",
    isMet: (run) => run.isHome,
  },
  {
    id: "quill",
    trophy: { tier: "bronze", sign: "quill" },
    name: "Once In A Lifetime",
    text: "Find a Legendary Feather. It will not be the last.",
    isMet: (run) => run.legends >= 1,
  },
  {
    id: "naturalist",
    trophy: { tier: "silver", sign: "book" },
    name: "Field Work",
    text: "Meet every animal in the Field Guide.",
    isMet: (run, book) => hasAll(CREATURES, Object.keys(book.seen), run.seen.keys()),
  },

  {
    id: "purist",
    trophy: { tier: "gold", sign: "drop" },
    name: "Purist",
    text: "Run 2,000 meters without a single power.",
    isMet: (run) => run.meters >= 2_000 && run.taken === 0,
  },
  {
    id: "minimalist",
    trophy: { tier: "bronze", sign: "dotted" },
    name: "Minimalist",
    text: "Run 150 meters without a feather.",
    isMet: (run) => (run.bareMeters ?? run.meters) >= 150,
  },
  {
    id: "flightless",
    trophy: { tier: "gold", sign: "penguin" },
    name: "Flightless",
    text: "Run 2,500 meters without a flap.",
    isMet: (run) => run.meters >= 2_500 && run.flaps === 0,
  },
  {
    id: "hangtime",
    trophy: { tier: "bronze", sign: "glass" },
    name: "Hang Time",
    text: "Stay in the air for two seconds.",
    isMet: (run) => run.longestAir >= 2,
  },

  {
    id: "customer",
    trophy: { tier: "bronze", sign: "nest" },
    name: "Nest Egg",
    text: "Buy something in The Nest.",
    isMet: (_, book) => book.spent > 0,
  },
  {
    id: "tycoon",
    trophy: { tier: "gold", sign: "hat" },
    name: "Feather Tycoon",
    text: "Buy every upgrade in The Nest.",
    isMet: (_, book) => isComplete(book.levels),
  },

  streak("habit", { tier: "bronze", sign: "calendar", plaque: "3" }, "Daily Habit", 3),
  streak("month", { tier: "gold", sign: "month", plaque: "30" }, "Creature Of Habit", 30),
  times("again", { tier: "silver", sign: "again", plaque: "50" }, "One More", 50),
  times("evolution", { tier: "gold", sign: "helix", plaque: "500" }, "Evolution Takes Time", 500),

  {
    id: "gravity",
    trophy: { tier: "bronze", sign: "apple" },
    name: "Gravity Works",
    text: "Meet the very first thing on the way.",
    secret: true,
    isMet: (run) => run.over && run.meters < 30,
  },
  {
    id: "extinct",
    trophy: { tier: "bronze", sign: { hazard: "meteor", size: 0.72 } },
    name: "Extinct",
    text: "Go the way of all the others: by meteor.",
    secret: true,
    isMet: (run) => run.endedBy === "meteor",
  },
  {
    id: "snack",
    trophy: { tier: "bronze", sign: "drumstick" },
    name: "Snack",
    text: "End a run in front of a boss.",
    secret: true,
    isMet: (run) => run.over && run.boss !== undefined,
  },
  {
    id: "selection",
    trophy: { tier: "gold", sign: "skull" },
    name: "Natural Selection",
    text: "Let everything the seven lands have end a run.",
    secret: true,
    isMet: (run, book) => hasAll(LAND, book.totals.ends, [run.endedBy]),
  },
  {
    id: "golden",
    trophy: { tier: "silver", sign: { guest: "golden", size: 0.62 } },
    name: "Goldfinger",
    text: "Catch a golden ptero.",
    secret: true,
    isMet: (run) => run.met.has("golden"),
  },
  {
    id: "family",
    trophy: { tier: "silver", sign: { guest: "chicken", size: 0.72 } },
    name: "Family Reunion",
    text: "Meet a chicken, your great-grandchild.",
    secret: true,
    isMet: (run) => run.met.has("chicken"),
  },
  {
    id: "contact",
    trophy: { tier: "gold", sign: { guest: "visitor", size: 0.5 } },
    name: "First Contact",
    text: "Meet a visitor from very far away.",
    secret: true,
    isMet: (run) => run.met.has("visitor"),
  },
  {
    id: "guests",
    trophy: { tier: "silver", sign: "balloons" },
    name: "Good Company",
    text: "Meet every guest there is.",
    secret: true,
    isMet: (run, book) => hasAll(GUESTS, book.totals.met, run.met),
  },
];

/** The last one asks for all the others, those of the same moment too. */
const everything: Achievement = {
  id: "everything",
  trophy: { tier: "platinum", sign: "crown" },
  name: "Apex",
  text: "Win every other trophy.",
  isMet: (run, book) =>
    feats.every(({ id, isMet }) => book.achievements.includes(id) || isMet(run, book)),
};

export const achievements: readonly Achievement[] = [...feats, everything];

/** The one trophy that asks for all the others. */
export const isLast = ({ trophy }: Achievement) => trophy.tier === "platinum";

/** What RUN has just earned and BOOK does not list yet. */
export const earned = (run: Run, book: Book) =>
  achievements.filter(({ id, isMet }) => !book.achievements.includes(id) && isMet(run, book));

/** The achievement that gives PLUMAGE. The one Pyro was born with needs none, and some are bought. */
export const sourceOf = (plumage: Plumage) =>
  achievements.find((achievement) => achievement.plumage === plumage);

export function isUnlocked(plumage: Plumage, book: Book): boolean {
  if (plumage in PLUMAGE_PRICES) return book.owned.includes(plumage);

  const source = sourceOf(plumage);

  return !source || book.achievements.includes(source.id);
}
