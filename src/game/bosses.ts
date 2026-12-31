import type { Beast } from "../world/beasts";
import type { Hazard } from "./bodies";
import { breath, leadOf, METER, roomOf, speedAt } from "./pace";

/** Who stands up to Pyro now and then. */
export type Boss = Beast;

/** What comes one after the other, without a moment to rest. */
type Path = readonly Hazard[];

interface Manner {
  title: string;
  /** Two paths for each round, and each round is harder than the one before. */
  rounds: readonly (readonly [Path, Path])[];
}

/** Each of them asks for something else: a rhythm, a look at the sky, hot feet, or quick ones. */
export const BOSSES: Record<Boss, Manner> = {
  trike: {
    title: "Frostbite",
    rounds: [
      [
        ["ice", "crystal", "ice", "ice"],
        ["crystal", "ice", "pillar", "ice"],
      ],
      [
        ["ice", "pillar", "crystal", "ice", "ice"],
        ["pillar", "ice", "pillar", "crystal", "ice"],
      ],
      [
        ["ice", "crystal", "pillar", "ice", "pillar", "crystal"],
        ["wave", "ice", "pillar", "ice", "wave", "pillar"],
      ],
    ],
  },
  ptera: {
    title: "Queen Ptera",
    rounds: [
      [
        ["high", "low", "high", "low"],
        ["low", "high", "high", "low", "high"],
      ],
      [
        ["swift", "low", "high", "swift", "low"],
        ["high", "pillar", "high", "low", "high"],
      ],
      [
        ["swift", "low", "swift", "low", "high", "swift"],
        ["pillar", "high", "low", "swift", "pillar", "high", "low"],
      ],
    ],
  },
  magma: {
    title: "Magmasaur",
    rounds: [
      [
        ["meteor", "lava", "meteor", "lava"],
        ["lake", "meteor", "lava", "lake"],
      ],
      [
        ["lava", "pillar", "lake", "meteor", "lava"],
        ["meteor", "meteor", "lake", "pillar", "lava"],
      ],
      [
        ["lake", "pillar", "lake", "meteor", "wave", "lava"],
        ["wave", "lava", "pillar", "lake", "meteor", "lake"],
      ],
    ],
  },
  anky: {
    title: "Wrecking Ball",
    rounds: [
      [
        ["log", "roller", "log", "rocks"],
        ["roller", "rocks", "roller", "log"],
      ],
      [
        ["wave", "log", "roller", "rocks", "wave"],
        ["log", "log", "pillar", "roller", "rocks"],
      ],
      [
        ["wave", "roller", "log", "pillar", "rocks", "wave"],
        ["roller", "high", "log", "wave", "pillar", "roller"],
      ],
    ],
  },
  rex: {
    title: "King Rex",
    rounds: [
      [
        ["bones", "high", "bones", "rocks"],
        ["wave", "bones", "high", "rocks"],
      ],
      [
        ["wave", "rocks", "high", "wave", "bones"],
        ["bones", "pillar", "high", "bones", "wave"],
      ],
      [
        ["wave", "high", "wave", "pillar", "high", "bones"],
        ["pillar", "high", "wave", "bones", "pillar", "wave"],
      ],
    ],
  },
  spino: {
    title: "Sailback",
    rounds: [
      [
        ["lake", "low", "lake", "low"],
        ["low", "high", "lake", "low"],
      ],
      [
        ["lake", "high", "lake", "low", "high"],
        ["wave", "low", "lake", "pillar", "low"],
      ],
      [
        ["lake", "low", "high", "lake", "wave", "low"],
        ["pillar", "lake", "high", "wave", "lake", "pillar"],
      ],
    ],
  },
};

export interface Fight {
  boss: Boss;
  /** The meters between which it lasts. */
  from: number;
  to: number;
  /** So many embers chase it away. */
  health: number;
  /** The meter at which each path begins. The first of every two begins a round. */
  paths: readonly number[];
}

/** The first boss takes so many embers, and every next one of a run more, up to the most. A fight
 * has eighteen of them, so there is less and less to miss. */
export const HEALTH = { first: 9, more: 2, most: 13 };

export const healthOf = (before: number) =>
  Math.min(HEALTH.most, HEALTH.first + HEALTH.more * before);

/** What a win brings. */
export const SPOILS = { feathers: 100, points: 1_500 };

/** Seconds without anything on the way: while a boss arrives, after a path, and after a round. */
const PAUSES = { entrance: 1.7, path: 1.9, round: 2.6 };

/** How much of the usual time is left between two things in each round. */
const HASTE = [1, 0.95, 0.9] as const;

/** Where the embers of an opening lie: how far into it, and how high. Later ones ask for a jump, and
 * then for a flap at its top. */
const OPENINGS: readonly (readonly (readonly [part: number, above: number])[])[] = [
  [
    [0.3, 34],
    [0.68, 98],
  ],
  [
    [0.3, 98],
    [0.68, 128],
  ],
  [
    [0.3, 128],
    [0.68, 138],
  ],
];

interface Throw {
  hazard: Hazard;
  x: number;
  /** The way to the next one. */
  way: number;
}

interface Plan {
  fight: Fight;
  throws: readonly Throw[];
  embers: readonly { x: number; above: number }[];
  /** In the middle of the rest after a round. */
  gifts: readonly number[];
  /** Where the usual way goes on. */
  end: number;
}

/** One that Pyro meets on the way through a path: over what one jumps, or under what one ducks. */
const besides = ({ hazard, x }: Throw) => ({
  x,
  above: hazard === "high" || hazard === "swift" ? 16 : hazard === "pillar" ? 118 : 98,
});

/** Lays out the whole fight with BOSS from X on, after so many BEFORE it. */
export function planFight(boss: Boss, x: number, before: number, fate: () => number): Plan {
  const throws: Throw[] = [];
  const embers: { x: number; above: number }[] = [];
  const gifts: number[] = [];
  const paths: number[] = [];
  const from = x / METER;

  let at = x + speedAt(from) * PAUSES.entrance;

  BOSSES[boss].rounds.forEach((both, round) => {
    const order = fate() < 0.5 ? both : [...both].reverse();

    order.forEach((path, turn) => {
      // Whatever runs towards Pyro sets out later, so the rest before it is as long as any other.
      at += leadOf(path[0]!, speedAt(at / METER));
      paths.push(at / METER);

      const thrown = path.map((hazard, index): Throw => {
        const next = path[index + 1];
        const speed = speedAt(at / METER);
        const seconds = next ? breath(hazard, next) * HASTE[round]! : 0;
        const way = speed * seconds + roomOf(hazard) + (next ? leadOf(next, speed) : 0);
        const one = { hazard, x: at, way };

        at += way;

        return one;
      });

      throws.push(...thrown);

      // Neither the first nor the last, so it lies where one is busy.
      embers.push(besides(thrown[1 + Math.floor(fate() * (path.length - 2))]!));

      const rest = speedAt(at / METER) * (turn === 0 ? PAUSES.path : PAUSES.round);

      embers.push(...OPENINGS[round]!.map(([part, above]) => ({ x: at + rest * part, above })));
      if (turn === 1 && round < 2) gifts.push(at + rest * 0.5);
      at += rest;
    });
  });

  const fight = { boss, from, to: at / METER, health: healthOf(before), paths };

  return { fight, throws, embers, gifts, end: at };
}
