import type { Beast } from "../world/beasts";
import type { Hazard } from "./bodies";

/** Who stands up to Pyro now and then. */
export type Boss = Beast;

interface Manner {
  title: string;
  /** What it throws in one breath: one of these after the other, by chance. */
  attacks: readonly (readonly Hazard[])[];
}

/** Each of them asks for something else: a rhythm, a look at the sky, hot feet, or quick ones. */
export const BOSSES: Record<Boss, Manner> = {
  trike: {
    title: "Frostbite",
    attacks: [["ice"], ["crystal"], ["ice", "ice"], ["crystal", "ice"]],
  },
  ptera: {
    title: "Queen Ptera",
    attacks: [["high"], ["low"], ["swift"], ["high", "low"], ["low", "high"]],
  },
  magma: { title: "Magmasaur", attacks: [["meteor"], ["lava"], ["lake"], ["lava", "meteor"]] },
  anky: { title: "Wrecking Ball", attacks: [["roller"], ["log"], ["rocks"], ["log", "log"]] },
  rex: {
    title: "King Rex",
    attacks: [["bones"], ["rocks"], ["bones", "bones"], ["rock", "high", "rock"]],
  },
  spino: { title: "Sailback", attacks: [["lake"], ["low"], ["lake", "low"], ["low", "lake"]] },
};

export interface Fight {
  boss: Boss;
  /** The meters between which it lasts. */
  from: number;
  to: number;
}

/** So many embers chase one away. There are more of them on the way than it takes. */
export const HEALTH = 3;

/** What a win brings. */
export const SPOILS = { feathers: 60, points: 500 };
