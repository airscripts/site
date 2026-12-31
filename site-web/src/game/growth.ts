/** How Pyro grows up on the way, as in the story of the site. */
export interface Stage {
  name: string;
  /** The meter at which it begins. */
  from: number;
  /** From 0, just hatched, to 1, grown: how Pyro looks. */
  age: number;
  /** How large Pyro is, compared with a grown one. A larger one is hit more easily, and reaches more
   * feathers. */
  size: number;
}

export const STAGES: readonly Stage[] = [
  { name: "Hatchling", from: 0, age: 0, size: 0.8 },
  { name: "First Steps", from: 150, age: 0.35, size: 0.87 },
  { name: "Taking Off", from: 500, age: 0.7, size: 0.94 },
  { name: "Fully Feathered", from: 1_100, age: 1, size: 1 },
  { name: "Alpha", from: 2_500, age: 1, size: 1.12 },
];

export const stageAt = (meters: number) => STAGES.findLast(({ from }) => from <= meters)!;
