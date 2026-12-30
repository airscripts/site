import type { Power } from "./course";

/** What stays once it is bought, step by step. */
export type Upgrade = "magnet" | "dash" | "slow" | "double" | "luck";

/** What is used up by the next Endless Run. */
export type Supply = "egg" | "start" | "phoenix";

interface Offer {
  name: string;
  text: string;
}

export const UPGRADES: Record<Upgrade, Offer & { prices: readonly number[] }> = {
  magnet: {
    name: "Stronger Magnet",
    text: "Lasts 2 s longer.",
    prices: [80, 200, 450, 900, 1_800],
  },
  dash: { name: "Longer Dash", text: "Lasts 0.6 s longer.", prices: [120, 300, 700, 1_400, 2_800] },
  slow: {
    name: "Deeper Breath",
    text: "Slow Time, 1 s longer.",
    prices: [80, 200, 450, 900, 1_800],
  },
  double: {
    name: "Double Trouble",
    text: "Lasts 2 s longer.",
    prices: [100, 250, 600, 1_200, 2_400],
  },
  luck: { name: "Lucky Bone", text: "Powers come sooner.", prices: [250, 800, 2_500] },
};

export const SUPPLIES: Record<Supply, Offer & { price: number }> = {
  egg: { name: "Packed Egg", text: "Start with an Egg Shield.", price: 60 },
  start: { name: "Head Start", text: "Dash through the first 300 meters.", price: 120 },
  phoenix: { name: "Phoenix Feather", text: "Get up once after the end.", price: 250 },
};

/** How much longer one step makes a power last, in seconds. */
const LONGER: Partial<Record<Power, number>> = { magnet: 2, dash: 0.6, slow: 1, double: 2 };

export type Levels = Record<Upgrade, number>;
export type Supplies = Record<Supply, boolean>;

/** What a run begins with. The Daily Run begins with nothing, so it is the same for everybody. */
export interface Kit {
  levels: Levels;
  supplies: Supplies;
}

export const emptyKit = (): Kit => ({
  levels: { magnet: 0, dash: 0, slow: 0, double: 0, luck: 0 },
  supplies: { egg: false, start: false, phoenix: false },
});

export const extraSeconds = (power: Power, levels: Levels) =>
  power === "egg" ? 0 : (LONGER[power] ?? 0) * levels[power];

/** From 0 to 1: how much sooner powers come. */
export const luckOf = (levels: Levels) => levels.luck * 0.12;

/** What the next step of UPGRADE costs, or nothing when it is complete. */
export const priceOf = (upgrade: Upgrade, levels: Levels): number | undefined =>
  UPGRADES[upgrade].prices[levels[upgrade]];

export const isComplete = (levels: Levels) =>
  (Object.keys(UPGRADES) as Upgrade[]).every((name) => priceOf(name, levels) === undefined);
