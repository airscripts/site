import type { Plumage } from "../world/raptor/skins";
import type { Power } from "./course";

/** How much longer one step makes a power last, in seconds. The others stay as they are, so the shop
 * stays short. */
const LONGER = { magnet: 2, dash: 0.6, slow: 1, double: 2, ride: 0.8, rex: 0.8, gold: 1 };

type Lasting = keyof typeof LONGER;

/** What stays once it is bought, step by step. */
export type Upgrade = Lasting | "luck";

/** What is used up by the next Endless Run. */
export type Supply = "egg" | "start" | "phoenix";

interface Offer {
  name: string;
  text: string;
}

export const UPGRADES: Record<Upgrade, Offer & { prices: readonly number[] }> = {
  magnet: {
    name: "Stronger Magnet",
    text: `Lasts ${LONGER.magnet} s longer.`,
    prices: [80, 200, 450, 900, 1_800],
  },
  dash: {
    name: "Longer Dash",
    text: `Lasts ${LONGER.dash} s longer.`,
    prices: [120, 300, 700, 1_400, 2_800],
  },
  slow: {
    name: "Deeper Breath",
    text: `Slow Time, ${LONGER.slow} s longer.`,
    prices: [80, 200, 450, 900, 1_800],
  },
  double: {
    name: "Double Trouble",
    text: `Lasts ${LONGER.double} s longer.`,
    prices: [100, 250, 600, 1_200, 2_400],
  },
  ride: {
    name: "Loyal Ptero",
    text: `Carries you ${LONGER.ride} s longer.`,
    prices: [120, 300, 700, 1_400, 2_800],
  },
  rex: {
    name: "Bigger Bones",
    text: `Rex Mode, ${LONGER.rex} s longer.`,
    prices: [120, 300, 700, 1_400, 2_800],
  },
  gold: {
    name: "Golden Claws",
    text: `Lasts ${LONGER.gold} s longer.`,
    prices: [100, 250, 600, 1_200, 2_400],
  },
  luck: { name: "Lucky Bone", text: "Powers come sooner.", prices: [250, 800, 2_500] },
};

export const SUPPLIES: Record<Supply, Offer & { price: number }> = {
  egg: { name: "Packed Shell", text: "Start with an Egg Shield.", price: 60 },
  start: { name: "Head Start", text: "Dash through about 300 meters.", price: 120 },
  phoenix: { name: "Warm Egg", text: "Your egg is warm from the start.", price: 250 },
};

/** What some of Pyro's plumages cost, in Legendary Feathers. The others are won. */
export const PLUMAGE_PRICES: Partial<Record<Plumage, number>> = { obsidian: 3, aurora: 6 };

/** What it costs to come back into a run after so many times, in Legendary Feathers. */
export const comebackPrice = (times: number) => 2 ** times;

export type Levels = Record<Upgrade, number>;
export type Supplies = Record<Supply, boolean>;

/** What a run begins with. The Daily Run begins with nothing, so it is the same for everybody. */
export interface Kit {
  levels: Levels;
  supplies: Supplies;
}

export const emptyKit = (): Kit => ({
  levels: { magnet: 0, dash: 0, slow: 0, double: 0, ride: 0, rex: 0, gold: 0, luck: 0 },
  supplies: { egg: false, start: false, phoenix: false },
});

const isLasting = (power: Power): power is Lasting => power in LONGER;

export const extraSeconds = (power: Power, levels: Levels) =>
  isLasting(power) ? LONGER[power] * levels[power] : 0;

/** From 0 to 1: how much sooner powers come. */
export const luckOf = (levels: Levels) => levels.luck * 0.12;

/** What the next step of UPGRADE costs, or nothing when it is complete. */
export const priceOf = (upgrade: Upgrade, levels: Levels): number | undefined =>
  UPGRADES[upgrade].prices[levels[upgrade]];

export const hasComplete = (levels: Levels) =>
  (Object.keys(UPGRADES) as Upgrade[]).some((name) => priceOf(name, levels) === undefined);
