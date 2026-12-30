/** What sometimes comes over the land, for a hundred meters or so. */
export type Happening = "eruption" | "storm" | "flock" | "fog" | "moon" | "stampede";

/** Whom one meets now and then, once in a long while, or almost never. */
export type Guest = "golden" | "chicken" | "visitor";

export const HAPPENINGS: Record<Happening, { title: string; text: string }> = {
  eruption: { title: "Eruption!", text: "Mind the glowing spots" },
  storm: { title: "Feather Storm!", text: "Grab them all" },
  flock: { title: "A Flock!", text: "Up and down" },
  fog: { title: "Fog", text: "Stay sharp" },
  moon: { title: "Moon Walk", text: "Light as a feather" },
  stampede: { title: "Stampede!", text: "They roll" },
};

export const GUESTS: Record<Guest, { title: string; text: string; feathers: number }> = {
  golden: { title: "Golden Ptero!", text: "What a catch.", feathers: 40 },
  chicken: { title: "A Chicken!", text: "Your great-grandchild.", feathers: 100 },
  visitor: { title: "First Contact!", text: "They come in peace.", feathers: 200 },
};

export interface Spell {
  kind: Happening;
  /** The meters between which it lasts. */
  from: number;
  to: number;
}
