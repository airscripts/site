/** What sometimes comes over the land, for a hundred meters or so. */
export type Happening = "eruption" | "storm" | "flock" | "fog" | "moon" | "stampede";

/** Whom one meets now and then, once in a long while, or almost never. */
export type Guest = "golden" | "chicken" | "visitor";

export const HAPPENINGS: Record<Happening, { title: string; text: string }> = {
  eruption: { title: "Eruption", text: "Meteors! Mind the glowing spots" },
  storm: { title: "Feather Storm", text: "Feather storm! Grab them all" },
  flock: { title: "Flock", text: "A flock! Up and down" },
  fog: { title: "Fog", text: "Fog! Stay sharp" },
  moon: { title: "Moon Walk", text: "Light as a feather" },
  stampede: { title: "Stampede", text: "Stampede! They roll" },
};

export const GUESTS: Record<Guest, { text: string; feathers: number }> = {
  golden: { text: "A golden ptero! +40 feathers", feathers: 40 },
  chicken: { text: "Your great-grandchild! +100 feathers", feathers: 100 },
  visitor: { text: "They come in peace! +200 feathers", feathers: 200 },
};

export interface Spell {
  kind: Happening;
  /** The meters between which it lasts. */
  from: number;
  to: number;
}
