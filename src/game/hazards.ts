import { oval, polygon, rounded, tube } from "../world/shapes";
import { drawSprite, type SpritePart } from "../world/sprite";
import type { Hazard, Power } from "./course";

/** The middle of the stage of a sprite, and the ground on it. */
const X = 52;
const Y = 62;

function boulder(group: string, x: number, wide: number, high: number): SpritePart[] {
  const at = (across: number, up: number) => [x + across * wide, Y - up * high] as const;

  return [
    {
      material: "stone",
      group,
      shape: rounded([
        at(-0.52, 0),
        at(-0.5, 0.5),
        at(-0.24, 0.95),
        at(0.16, 1),
        at(0.46, 0.62),
        at(0.54, 0),
      ]),
    },
    { material: "leaf", group: `${group} moss`, shape: oval(x - wide * 0.3, Y - 1, wide * 0.2, 3) },
  ];
}

function log(): SpritePart[] {
  const middle = Y - 11;

  return [
    {
      material: "twig",
      group: "branch",
      shape: tube([
        [X + 2, middle, 4],
        [X - 5, Y - 26, 2.4],
      ]),
    },
    { material: "leaf", group: "leaf", shape: oval(X - 7, Y - 27, 4, 2.6) },
    {
      material: "twig",
      group: "trunk",
      shape: tube([
        [X - 13, middle, 10.5],
        [X + 12, middle, 10.5],
      ]),
    },
    { material: "gold", group: "end", shape: oval(X + 15, middle, 6, 10) },
    { material: "twig", group: "ring", shape: oval(X + 15, middle, 3.6, 6.4) },
    { material: "gold", group: "core", shape: oval(X + 15, middle, 1.8, 3.4) },
  ];
}

/** A cycad: a scaly trunk with a crown of stiff leaves. */
function fern(): SpritePart[] {
  const crown = Y - 17;

  // The outer ones hang, the middle ones stand: together they make a crown with gaps in it.
  const leaves = ([-1.5, 1.5, -0.95, 0.95, -0.35, 0.4] as const).map((lean, index): SpritePart => {
    const side = Math.sin(lean) * 15;
    const up = Math.cos(lean) * 15;

    return {
      material: "leaf",
      group: `leaf ${index}`,
      shape: tube([
        [X, crown + 1, 1.8],
        [X + side * 0.55, crown - up * 0.75 - 4, 2.1],
        [X + side, crown - up * 0.8 + Math.abs(lean) * 3, 0.7],
      ]),
    };
  });

  const trunk = polygon([
    [X - 5, Y],
    [X - 4, crown],
    [X + 4, crown],
    [X + 5, Y],
  ]);

  return [
    { material: "twig", group: "trunk", shape: trunk },
    ...[4, 9, 14].map((up): SpritePart => ({
      material: "gold",
      group: "trunk",
      within: true,
      shape: tube([
        [X - 5, Y - up, 0.7],
        [X + 5, Y - up - 1.5, 0.7],
      ]),
    })),
    ...leaves,
  ];
}

function lava(turn: number): SpritePart[] {
  const wave = Math.sin(turn * Math.PI * 2);

  const bubble = (x: number, size: number): SpritePart => ({
    material: "gold",
    group: `bubble ${x}`,
    shape: oval(X + x, Y - 1.5, size, size),
  });

  return [
    { material: "stone", group: "rim", shape: oval(X, Y + 1, 31, 5) },
    { material: "fire", group: "pool", shape: oval(X, Y + 0.6, 27, 3.6) },
    { material: "gold", group: "pool", within: true, shape: oval(X + wave * 5, Y + 0.8, 17, 1.5) },
    bubble(-12, 1.6 + wave),
    bubble(9, 1.8 - wave),
  ];
}

/** A pterosaur that flies to the left. TURN moves its wings. */
function flyer(turn: number, material: "body" | "gold" | "dark" = "body"): SpritePart[] {
  const beat = Math.sin(turn * Math.PI * 2);
  const at = (across: number, up: number) => [X + across * 1.35, Y - 12 - up * 1.35] as const;

  const wing = (group: string, x: number): SpritePart => ({
    material: "wing",
    group,
    shape: polygon([
      at(x - 5, 1),
      at(x + 1, beat * 5 + 2),
      at(x + 13, beat * 9),
      at(x + 9, beat * 3 - 3),
      at(x + 5, -2),
    ]),
  });

  return [
    wing("far", -1),
    {
      material,
      group: "tail",
      shape: tube([
        [...at(6, 0), 2.7],
        [...at(14, -1), 1],
      ]),
    },
    { material, group: "body", shape: oval(...at(0, 0), 11.5, 6) },
    {
      material: material === "gold" ? "fire" : "gold",
      group: "crest",
      shape: tube([
        [...at(-9, 4), 2.1],
        [...at(-1, 9), 1.2],
      ]),
    },
    {
      material: material === "gold" ? "fire" : "gold",
      group: "beak",
      shape: tube([
        [...at(-11, 2), 2.7],
        [...at(-20, 0), 0.9],
      ]),
    },
    { material, group: "head", shape: oval(...at(-9, 3), 6, 4.9) },
    { material: "white", group: "eye", shape: oval(...at(-10, 4), 2, 2) },
    { material: "dark", group: "pupil", shape: oval(...at(-10.4, 4), 1, 1.2) },
    wing("near", 1),
  ];
}

function meteor(turn: number): SpritePart[] {
  const flicker = Math.sin(turn * Math.PI * 2);

  return [
    {
      material: "fire",
      group: "flame",
      shape: polygon([
        [X - 10, Y - 8],
        [X - 5 + flicker * 2, Y - 27],
        [X, Y - 17],
        [X + 6 - flicker * 2, Y - 29],
        [X + 10, Y - 8],
      ]),
    },
    {
      material: "gold",
      group: "flame core",
      shape: polygon([
        [X - 6, Y - 8],
        [X + 1 + flicker, Y - 22],
        [X + 6, Y - 8],
      ]),
    },
    { material: "stone", group: "rock", shape: oval(X, Y - 8, 9.5, 8.5) },
    {
      material: "fire",
      group: "rock",
      within: true,
      shape: tube([
        [X - 6, Y - 9, 1],
        [X, Y - 6, 1.2],
      ]),
    },
    {
      material: "gold",
      group: "rock",
      within: true,
      shape: tube([
        [X + 2, Y - 11, 0.9],
        [X + 6, Y - 7, 1],
      ]),
    },
  ];
}

function partsOf(hazard: Hazard, turn: number): SpritePart[] {
  switch (hazard) {
    case "rock":
      return boulder("rock", X, 22, 19);
    case "rocks":
      return [...boulder("left", X - 14, 20, 18), ...boulder("right", X + 13, 22, 20)];
    case "log":
      return log();
    case "fern":
      return fern();
    case "lava":
      return lava(turn);
    case "low":
    case "high":
      return flyer(turn);
    case "meteor":
      return meteor(turn);
  }
}

/** How many pictures each of them has, where it moves. */
export const HAZARD_FRAMES: Record<Hazard, number> = {
  rock: 1,
  rocks: 1,
  log: 1,
  fern: 1,
  lava: 6,
  low: 8,
  high: 8,
  meteor: 4,
};

export function paintHazard(
  context: CanvasRenderingContext2D,
  hazard: Hazard,
  x: number,
  ground: number,
  scale: number,
  { frame, night }: { frame: number; night: number },
) {
  drawSprite(context, partsOf(hazard, frame / HAZARD_FRAMES[hazard]), x, ground, scale, { night });
}

/** One feather that bends in the wind, with its quill down. */
export const feather = (): SpritePart[] => {
  const shaft = tube([
    [X - 7, Y, 0.8],
    [X - 3, Y - 8, 0.8],
    [X + 5, Y - 18, 0.6],
  ]);

  const vane = rounded([
    [X - 5, Y - 4],
    [X - 8, Y - 10],
    [X - 5, Y - 17],
    [X + 2, Y - 22],
    [X + 9, Y - 23],
    [X + 8, Y - 15],
    [X + 3, Y - 8],
  ]);

  // Small cuts at the rim, as in a real feather.
  const cut = (x: number, y: number, toX: number, toY: number): SpritePart => ({
    material: "white",
    group: "vane",
    within: true,
    shape: tube([
      [x, y, 0.6],
      [toX, toY, 0.6],
    ]),
  });

  return [
    { material: "body", group: "vane", shape: vane },
    { material: "gold", group: "vane", within: true, shape: oval(X + 8, Y - 22, 6, 6) },
    cut(X + 8, Y - 13, X + 4, Y - 13),
    cut(X - 8, Y - 13, X - 4, Y - 12),
    { material: "white", group: "vane", within: true, shape: shaft },
    {
      material: "white",
      group: "quill",
      shape: tube([
        [X - 7, Y, 0.9],
        [X - 5, Y - 4, 0.9],
      ]),
    },
  ];
};

/** A round token whose sign tells the power without its color. */
export function token(power: Power): SpritePart[] {
  const y = Y - 11;
  const sign = (shape: SpritePart["shape"], material: SpritePart["material"], group = "sign") => ({
    material,
    group,
    shape,
  });

  const signs: Record<Power, SpritePart[]> = {
    egg: [sign(oval(X, y + 0.6, 4.6, 6), "shell")],
    magnet: [
      sign(
        tube([
          [X - 4, y - 5, 1.8],
          [X - 4, y + 1, 1.8],
          [X, y + 4.4, 1.8],
          [X + 4, y + 1, 1.8],
          [X + 4, y - 5, 1.8],
        ]),
        "body",
      ),
      sign(
        tube([
          [X - 4, y - 6, 1.5],
          [X - 4, y - 5, 1.5],
        ]),
        "white",
        "left",
      ),
      sign(
        tube([
          [X + 4, y - 6, 1.5],
          [X + 4, y - 5, 1.5],
        ]),
        "white",
        "right",
      ),
    ],
    dash: [
      sign(
        polygon([
          [X + 2, y - 7],
          [X - 5, y + 1.5],
          [X - 0.5, y + 1.5],
          [X - 2, y + 7],
          [X + 5, y - 1.5],
          [X + 0.5, y - 1.5],
        ]),
        "fire",
      ),
    ],
    slow: [
      sign(
        polygon([
          [X - 5, y - 6.5],
          [X + 5, y - 6.5],
          [X + 0.8, y],
          [X + 5, y + 6.5],
          [X - 5, y + 6.5],
          [X - 0.8, y],
        ]),
        "wing",
      ),
    ],
    double: [
      sign(
        tube([
          [X - 5.5, y - 3.5, 1.3],
          [X, y + 3.5, 1.3],
        ]),
        "leaf",
      ),
      sign(
        tube([
          [X - 5.5, y + 3.5, 1.3],
          [X, y - 3.5, 1.3],
        ]),
        "leaf",
      ),
      sign(
        tube([
          [X + 2.5, y - 4, 1.2],
          [X + 6, y - 3, 1.2],
          [X + 3, y + 4, 1.2],
          [X + 6.5, y + 4, 1.2],
        ]),
        "leaf",
        "two",
      ),
    ],
  };

  return [
    { material: "gold", group: "coin", shape: oval(X, y, 12, 12) },
    { material: power === "egg" ? "wing" : "white", group: "face", shape: oval(X, y, 9.4, 9.4) },
    ...signs[power],
  ];
}
