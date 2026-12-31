import type { Beast } from "../world/beasts";
import { type Hazard, isLobbed, isOverhead, isTall, widthOf } from "./bodies";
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

/** Each of them has weapons of its own: Frostbite rolls snow and breathes frost, the Queen lays eggs
 * and stirs up cyclones, and so on. Its paths mix them with what lies on the way anyway. */
export const BOSSES: Record<Boss, Manner> = {
  trike: {
    title: "Frostbite",
    rounds: [
      [
        ["ice", "snowball", "frost", "ice"],
        ["frost", "ice", "snowball", "ice"],
      ],
      [
        ["snowball", "frost", "snowball", "pillar", "ice"],
        ["ice", "pillar", "frost", "snowball", "ice"],
      ],
      [
        ["frost", "snowball", "pillar", "frost", "snowball", "ice"],
        ["snowball", "snowball", "frost", "pillar", "ice", "frost"],
      ],
    ],
  },
  ptera: {
    title: "Queen Ptera",
    rounds: [
      [
        ["bomb", "high", "bomb", "low"],
        ["low", "cyclone", "high", "bomb"],
      ],
      [
        ["cyclone", "swift", "bomb", "low", "swift"],
        ["bomb", "bomb", "high", "cyclone", "swift"],
      ],
      [
        ["swift", "cyclone", "swift", "bomb", "high", "cyclone"],
        ["bomb", "cyclone", "high", "swift", "bomb", "low", "swift"],
      ],
    ],
  },
  magma: {
    title: "Magmasaur",
    rounds: [
      [
        ["fireball", "meteor", "fireball", "lava"],
        ["geyser", "lava", "fireball", "lake"],
      ],
      [
        ["fireball", "geyser", "meteor", "fireball", "lake"],
        ["meteor", "meteor", "geyser", "fireball", "geyser"],
      ],
      [
        ["geyser", "fireball", "lake", "geyser", "meteor", "fireball"],
        ["fireball", "lake", "fireball", "geyser", "lava", "geyser"],
      ],
    ],
  },
  anky: {
    title: "Wrecking Ball",
    rounds: [
      [
        ["roller", "boulder", "spikes", "boulder"],
        ["boulder", "roller", "boulder", "spikes"],
      ],
      [
        ["wave", "boulder", "roller", "spikes", "boulder"],
        ["spikes", "boulder", "wave", "boulder", "roller"],
      ],
      [
        ["boulder", "spikes", "wave", "boulder", "pillar", "roller"],
        ["wave", "roller", "boulder", "spikes", "boulder", "wave"],
      ],
    ],
  },
  rex: {
    title: "King Rex",
    rounds: [
      [
        ["roar", "bones", "roar", "fissure"],
        ["wave", "roar", "bones", "roar"],
      ],
      [
        ["fissure", "roar", "wave", "roar", "bones"],
        ["roar", "wave", "fissure", "roar", "wave"],
      ],
      [
        ["wave", "roar", "fissure", "roar", "wave", "pillar"],
        ["roar", "fissure", "wave", "roar", "pillar", "roar", "fissure"],
      ],
    ],
  },
  spino: {
    title: "Sailback",
    rounds: [
      [
        ["tide", "fish", "lake", "fish"],
        ["fish", "tide", "low", "fish"],
      ],
      [
        ["tide", "low", "fish", "tide", "lake"],
        ["lake", "fish", "tide", "fish", "low"],
      ],
      [
        ["fish", "tide", "lake", "fish", "tide", "low"],
        ["tide", "fish", "low", "tide", "fish", "lake", "tide"],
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
  /** The meter at which the boss makes ready for each path. The first of every two begins a round. */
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
const PAUSES = { entrance: 2.5, path: 1.9, round: 2.6 };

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

/** One that Pyro meets on the way through a path: over what one jumps, or under all the others. */
const besides = ({ hazard, x }: Throw) => ({
  x,
  above: isOverhead(hazard) || isLobbed(hazard) ? 16 : isTall(hazard) ? 118 : 98,
});

/** Lays out the whole fight with BOSS from X on, after so many BEFORE it. */
export function planFight(boss: Boss, x: number, before: number, fate: () => number): Plan {
  const throws: Throw[] = [];
  const embers: { x: number; above: number }[] = [];
  const gifts: number[] = [];
  const paths: number[] = [];
  const from = x / METER;

  let rest = speedAt(from) * PAUSES.entrance;
  let at = x + rest;

  BOSSES[boss].rounds.forEach((both, round) => {
    const order = fate() < 0.5 ? both : [...both].reverse();

    order.forEach((path, turn) => {
      // Whatever runs towards Pyro sets out later, so the rest before it is as long as any other.
      at += leadOf(path[0]!, speedAt(at / METER));

      // It gets angry in the middle of the rest, long before it throws something again.
      paths.push((at - (paths.length > 0 ? rest / 2 : 0)) / METER);

      const thrown = path.map((hazard, index): Throw => {
        const next = path[index + 1];
        const speed = speedAt(at / METER);
        const seconds = next ? breath(hazard, next) * HASTE[round]! : 0;
        const way =
          speed * seconds + roomOf(hazard) + (next ? leadOf(next, speed) + widthOf(next) / 2 : 0);
        const one = { hazard, x: at, way };

        at += way;

        return one;
      });

      throws.push(...thrown);

      // Neither the first nor the last, so it lies where one is busy.
      embers.push(besides(thrown[1 + Math.floor(fate() * (path.length - 2))]!));

      rest = speedAt(at / METER) * (turn === 0 ? PAUSES.path : PAUSES.round);

      // What lies behind the last one lies in the open.
      thrown.at(-1)!.way += rest;

      embers.push(...OPENINGS[round]!.map(([part, above]) => ({ x: at + rest * part, above })));
      if (turn === 1 && round < 2) gifts.push(at + rest * 0.5);
      at += rest;
    });
  });

  const fight = { boss, from, to: at / METER, health: healthOf(before), paths };

  return { fight, throws, embers, gifts, end: at };
}
