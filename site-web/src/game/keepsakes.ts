import type { ZoneName } from "./zones";

interface Keepsake {
  name: string;
  /** A piece of the story of whoever made this game, which is told nowhere else on the site. */
  text: string;
  zone: ZoneName;
}

/** Six things from the life behind this site, one in each land. */
export const KEEPSAKES = {
  claw: {
    name: "The Claw",
    text: "My first love was the Velociraptor. Years later I met the Pyroraptor, and its colors and agility won.",
    zone: "meadow",
  },

  sword: {
    name: "The Worn Sword",
    text: "The computer that ran my first scripts also ran Metin2. Games and code have shared a screen ever since.",
    zone: "jungle",
  },

  keyboard: {
    name: "The Borrowed Keyboard",
    text: "I had no computer of my own until university. Until then I borrowed one, and wrote my first lines on it.",
    zone: "desert",
  },

  lantern: {
    name: "The Lantern",
    text: "For a shy kid, code was a shelter and a way to speak. Today I put it at the service of people who do not have that way.",
    zone: "pass",
  },

  notebook: {
    name: "The Notebook",
    text: "My biggest mistake was not in the code. It was about trust and communication, so now I write down what was said.",
    zone: "cave",
  },

  key: {
    name: "The Key",
    text: "Computers gave me a lot, and open source is how I give it back. Software should be free, for anyone to open and change.",
    zone: "fields",
  },
} as const satisfies Record<string, Keepsake>;

export type KeepsakeName = keyof typeof KEEPSAKES;

export const KEEPSAKE_NAMES = Object.keys(KEEPSAKES) as KeepsakeName[];

/** How one gets there, and nothing about what it is. */
export const CLUE = "Something hangs in the sky there. One jump is not enough.";
