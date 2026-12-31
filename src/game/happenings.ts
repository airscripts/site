/** What sometimes comes over the land, for a hundred meters or so. */
export type Happening = "eruption" | "storm" | "flock" | "fog" | "moon" | "stampede";

/** Whom one meets now and then, once in a long while, or almost never. */
export type Guest = "golden" | "chicken" | "visitor";

export const HAPPENINGS: Record<Happening, { title: string; text?: string }> = {
  eruption: { title: "Eruption!", text: "Mind the glowing spots" },
  storm: { title: "Feather Storm!" },
  flock: { title: "A Flock!" },
  fog: { title: "Fog" },
  moon: { title: "Moon Walk" },
  stampede: { title: "Stampede!" },
};

export const GUESTS: Record<Guest, { title: string; feathers: number }> = {
  golden: { title: "Golden Ptero!", feathers: 40 },
  chicken: { title: "A Chicken!", feathers: 100 },
  visitor: { title: "First Contact!", feathers: 200 },
};

export interface Spell {
  kind: Happening;
  /** The meters between which it lasts. */
  from: number;
  to: number;
}
