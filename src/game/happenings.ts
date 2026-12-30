/** What sometimes comes over the land, for a hundred meters or so. */
export type Happening = "eruption" | "storm" | "flock" | "fog" | "moon" | "stampede";

/** Whom one meets now and then, once in a long while, or almost never. */
export type Guest = "golden" | "chicken" | "visitor";

export const HAPPENINGS: Record<Happening, { text: string }> = {
  eruption: { text: "Meteors! Mind the glowing spots" },
  storm: { text: "Feather storm! Grab them all" },
  flock: { text: "A flock! Up and down" },
  fog: { text: "Fog! Stay sharp" },
  moon: { text: "Light as a feather" },
  stampede: { text: "Stampede! They roll" },
};

export const GUESTS: Record<Guest, { text: string; feathers: number }> = {
  golden: { text: "A golden ptero!", feathers: 40 },
  chicken: { text: "Your great-grandchild!", feathers: 100 },
  visitor: { text: "They come in peace!", feathers: 200 },
};

export interface Spell {
  kind: Happening;
  /** The meters between which it lasts. */
  from: number;
  to: number;
}
