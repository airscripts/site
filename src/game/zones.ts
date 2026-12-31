import type { Hazard } from "./bodies";

export type ZoneName = "meadow" | "jungle" | "desert" | "pass" | "cave" | "fields" | "beyond";

export interface Zone {
  name: ZoneName;
  title: string;
  /** The meter at which it begins. */
  from: number;
  /** What stands in the way there, and how often. */
  hazards: Partial<Record<Hazard, number>>;
}

export const ZONES: readonly Zone[] = [
  {
    name: "meadow",
    title: "Dawn Meadow",
    from: 0,
    hazards: { rock: 5, log: 4, fern: 3, rocks: 2, high: 3 },
  },
  {
    name: "jungle",
    title: "Fern Jungle",
    from: 350,
    hazards: { fern: 6, log: 5, low: 3, high: 4, rocks: 2 },
  },
  {
    name: "desert",
    title: "Bone Desert",
    from: 850,
    hazards: { bones: 6, roller: 5, rock: 2, high: 3, swift: 2 },
  },
  {
    name: "pass",
    title: "Frozen Pass",
    from: 1_450,
    hazards: { ice: 6, roller: 4, rocks: 2, low: 3, swift: 3 },
  },
  {
    name: "cave",
    title: "Crystal Cave",
    from: 2_150,
    hazards: { crystal: 6, swift: 5, high: 3, rocks: 3, low: 3 },
  },
  {
    name: "fields",
    title: "Lava Fields",
    from: 2_950,
    hazards: { lava: 5, lake: 4, bones: 3, roller: 3, swift: 4, low: 2 },
  },
  {
    name: "beyond",
    title: "Beyond",
    from: 3_850,
    hazards: { crystal: 3, lake: 3, ice: 3, roller: 3, swift: 4, low: 3, bones: 2 },
  },
];

/** The lands in their order, and after how many meters the world begins again. The speed stays. */
export interface Road {
  zones: readonly Zone[];
  lap: number;
}

export const ENDLESS: Road = { zones: ZONES, lap: 4_800 };

export const lapAt = (meters: number, { lap }: Road = ENDLESS) => Math.floor(meters / lap);

export function zoneAt(meters: number, { zones, lap }: Road = ENDLESS): Zone {
  const into = Math.max(0, meters) % lap;

  return zones.findLast(({ from }) => from <= into)!;
}
