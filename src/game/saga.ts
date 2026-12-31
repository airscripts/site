import type { Boss } from "./bosses";
import { type Road, type ZoneName, ZONES } from "./zones";

/** One part of the story: a land, and who does not want Pyro to leave it. */
export interface Chapter {
  title: string;
  text: string;
  zone: ZoneName;
  boss: Boss;
  /** The meter at which a run begins that starts here. It decides how fast and how grown Pyro is. */
  from: number;
}

/** The story has no chance in it: the same lands, and the same bosses, in the same order. */
export const CHAPTERS: readonly Chapter[] = [
  {
    title: "The Mountain Wakes",
    text: "One egg is left, and the Queen wants it back.",
    zone: "meadow",
    boss: "ptera",
    from: 0,
  },
  {
    title: "Deep Water",
    text: "The river is the short way. Somebody lives in it.",
    zone: "jungle",
    boss: "spino",
    from: 900,
  },
  {
    title: "Bones In The Sand",
    text: "Nothing stands here for long.",
    zone: "desert",
    boss: "anky",
    from: 1_800,
  },
  {
    title: "The White Wall",
    text: "Cold keeps the lava slow. Frostbite is not.",
    zone: "pass",
    boss: "trike",
    from: 2_800,
  },
  {
    title: "Below The Volcano",
    text: "The way out leads through its heart.",
    zone: "cave",
    boss: "magma",
    from: 3_800,
  },
  {
    title: "The Last King",
    text: "The sky is falling, and the King stands before the valley.",
    zone: "fields",
    boss: "rex",
    from: 4_800,
  },
];

/** Meters: from the begin of a chapter to its boss, from there to the next land, how soon a boss that
 * was not beaten is back, and how long the valley is. */
export const LENGTHS = { before: 240, after: 130, again: 50, valley: 260 };

const landOf = (name: ZoneName, from: number) => ({
  ...ZONES.find((zone) => zone.name === name)!,
  from,
});

/** The road of a run that begins with CHAPTER. Where the next land begins shows only once its boss is
 * there, because a fight that is lost begins again. */
export function roadFrom(chapter: number): Road {
  const lands = CHAPTERS.slice(chapter).map(({ zone, from }, index) =>
    landOf(zone, index === 0 ? from : Infinity),
  );

  // The first land reaches back as far as one can look.
  lands[0]!.from = 0;

  return { zones: [...lands, landOf("beyond", Infinity)], lap: Infinity };
}
