/** The further Pyro gets, the more each feather is worth, and each kind has colors of its own. */
export interface Worth {
  name: string;
  /** The meter from which on they lie on the way. */
  from: number;
  worth: number;
}

export const WORTHS: readonly Worth[] = [
  { name: "Dawn", from: 0, worth: 1 },
  { name: "Leaf", from: 1_000, worth: 2 },
  { name: "Ice", from: 2_200, worth: 3 },
  { name: "Crystal", from: 3_800, worth: 4 },
  { name: "Ember", from: 6_000, worth: 5 },
];

export const worthAt = (meters: number) => WORTHS.findLast(({ from }) => from <= meters)!;
