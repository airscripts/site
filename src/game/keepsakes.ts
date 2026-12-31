import { oval, polygon, type Shape, tube } from "../world/shapes";
import { CENTER, FEET, type SpritePart } from "../world/sprite";
import type { ZoneName } from "./zones";

const X = CENTER;
const Y = FEET;

const plate = (left: number, top: number, right: number, bottom: number): Shape =>
  polygon([
    [X + left, Y + top],
    [X + right, Y + top],
    [X + right, Y + bottom],
    [X + left, Y + bottom],
  ]);

const keys = (top: number, from: number, count: number): SpritePart[] =>
  Array.from({ length: count }, (_, index) => ({
    material: index % 3 === 1 ? "body" : "white",
    group: "case",
    within: true,
    shape: plate(from + index * 5, top, from + index * 5 + 3.4, top + 3.4),
  }));

interface Keepsake {
  name: string;
  /** A piece of the story of whoever made this game, which is told nowhere else on the site. */
  text: string;
  zone: ZoneName;
  parts: readonly SpritePart[];
}

/** Six things from the life behind this site, one in each land. */
export const KEEPSAKES = {
  claw: {
    name: "The Claw",
    text: "My first love was the Velociraptor. Years later I met the Pyroraptor, and its colors and agility won.",
    zone: "meadow",
    parts: [
      {
        material: "shell",
        group: "claw",
        shape: tube([
          [X - 7, Y - 4, 4.4],
          [X - 6, Y - 13, 4],
          [X, Y - 20, 2.8],
          [X + 9, Y - 21, 0.8],
        ]),
      },
      { material: "twig", group: "band", shape: plate(-13, -6, -1, 0) },
      { material: "gold", group: "band", shape: plate(-13, -4, -1, -2.4), within: true },
    ],
  },

  sword: {
    name: "The Worn Sword",
    text: "The computer that ran my first scripts also ran Metin2. Games and code have shared a screen ever since.",
    zone: "jungle",
    parts: [
      {
        material: "silver",
        group: "blade",
        shape: polygon([
          [X, Y - 27],
          [X + 3, Y - 23],
          [X + 3, Y - 9],
          [X - 3, Y - 9],
          [X - 3, Y - 23],
        ]),
      },
      { material: "twig", group: "grip", shape: plate(-1.6, -8, 1.6, -2) },
      { material: "gold", group: "guard", shape: plate(-8, -10, 8, -7) },
      { material: "body", group: "pommel", shape: oval(X, Y - 1.6, 2.6, 2.4) },
    ],
  },

  keyboard: {
    name: "The Borrowed Keyboard",
    text: "I had no computer of my own until university. Until then I borrowed one, and wrote my first lines on it.",
    zone: "desert",
    parts: [
      { material: "stone", group: "case", shape: plate(-16, -18, 16, -1) },
      ...keys(-15.6, -13.4, 6),
      ...keys(-10.6, -12, 5),
      { material: "gold", group: "case", shape: plate(-8, -5.8, 8, -3), within: true },
    ],
  },

  lantern: {
    name: "The Lantern",
    text: "For a shy kid, code was a shelter and a way to speak. Today I put it at the service of people who do not have that way.",
    zone: "pass",
    parts: [
      {
        material: "bronze",
        group: "handle",
        shape: tube([
          [X - 7, Y - 20, 1],
          [X, Y - 27, 1],
          [X + 7, Y - 20, 1],
        ]),
      },
      { material: "gold", group: "glass", shape: oval(X, Y - 11, 8.4, 9) },
      { material: "fire", group: "glass", shape: oval(X, Y - 9, 3.6, 5.4), within: true },
      { material: "white", group: "glass", shape: oval(X, Y - 8, 1.6, 2.6), within: true },
      { material: "bronze", group: "cap", shape: plate(-8, -21, 8, -18) },
      { material: "bronze", group: "foot", shape: plate(-9, -4, 9, 0) },
    ],
  },

  notebook: {
    name: "The Notebook",
    text: "My biggest mistake was not in the code. It was about trust and communication, so now I write down what was said.",
    zone: "cave",
    parts: [
      { material: "wing", group: "book", shape: plate(-10, -24, 10, -1) },
      { material: "dark", group: "book", shape: plate(-10, -24, -6.6, -1), within: true },
      { material: "white", group: "book", shape: plate(-3.6, -20, 7, -11), within: true },
      { material: "body", group: "book", shape: plate(-1.6, -17.6, 5, -16.4), within: true },
      { material: "body", group: "book", shape: plate(-1.6, -14.6, 3, -13.4), within: true },
      { material: "gold", group: "ribbon", shape: plate(3, -4, 6, 2) },
    ],
  },

  key: {
    name: "The Key",
    text: "Computers gave me a lot, and open source is how I give it back. Software should be free, for anyone to open and change.",
    zone: "fields",
    parts: [
      { material: "gold", group: "key", shape: plate(-1.6, -14, 1.6, 0) },
      { material: "gold", group: "key", shape: plate(0, -5, 7, -2) },
      { material: "gold", group: "key", shape: plate(0, -10, 5.4, -7.4) },
      { material: "gold", group: "key", shape: oval(X, Y - 20, 7.4, 7) },
      { material: "dark", group: "key", shape: oval(X, Y - 20, 3, 2.8), within: true },
    ],
  },
} as const satisfies Record<string, Keepsake>;

export type KeepsakeName = keyof typeof KEEPSAKES;

export const KEEPSAKE_NAMES = Object.keys(KEEPSAKES) as KeepsakeName[];

/** How one gets there, and nothing about what it is. */
export const CLUE = "Something hangs in the sky there. One jump is not enough.";
