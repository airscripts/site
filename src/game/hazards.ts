import { oval, polygon, rounded, tube } from "../world/shapes";
import { drawSprite, type SpritePart } from "../world/sprite";
import type { Hazard } from "./bodies";
import type { Power } from "./course";
import type { Guest } from "./happenings";
import type { ZoneName } from "./zones";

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

function lava(turn: number, wide = 1): SpritePart[] {
  const wave = Math.sin(turn * Math.PI * 2);

  const bubble = (x: number, size: number): SpritePart => ({
    material: "gold",
    group: `bubble ${x}`,
    shape: oval(X + x * wide, Y - 1.5, size, size),
  });

  return [
    { material: "stone", group: "rim", shape: oval(X, Y + 1, 31 * wide, 5) },
    { material: "fire", group: "pool", shape: oval(X, Y + 0.6, 27 * wide, 3.6) },
    {
      material: "gold",
      group: "pool",
      within: true,
      shape: oval(X + wave * 5, Y + 0.8, 17 * wide, 1.5),
    },
    bubble(-12, 1.6 + wave),
    bubble(9, 1.8 - wave),
  ];
}

/** The ribs of somebody large, with the skull in front. */
function bones(): SpritePart[] {
  const ribs = [-9, -2, 5, 12].map((across, index): SpritePart => ({
    material: "shell",
    group: `rib ${index}`,
    shape: tube([
      [X + across + 5, Y - 21 + index * 2.4, 1.7],
      [X + across - 3, Y - 13 + index, 1.8],
      [X + across - 1, Y - 1, 1.2],
    ]),
  }));

  return [
    {
      material: "shell",
      group: "spine",
      shape: tube([
        [X - 14, Y - 15, 2.4],
        [X - 2, Y - 24, 3.2],
        [X + 14, Y - 18, 2.8],
        [X + 25, Y - 5, 1.4],
      ]),
    },
    ...ribs,
    {
      material: "shell",
      group: "skull",
      shape: rounded([
        [X - 28, Y],
        [X - 28, Y - 6],
        [X - 21, Y - 15],
        [X - 12, Y - 15],
        [X - 9, Y - 7],
        [X - 13, Y],
      ]),
    },
    { material: "dark", group: "eye", shape: oval(X - 17, Y - 10, 2.6, 2.8) },
    { material: "dark", group: "nose", shape: oval(X - 25, Y - 7, 1.2, 1) },
  ];
}

/** Pointed stones that stand together: how far across, how wide, how high, and how they lean. */
function spikes(
  material: "ice" | "crystal",
  points: readonly (readonly [number, number, number, number])[],
): SpritePart[] {
  return points.flatMap(([across, wide, high, lean], index): SpritePart[] => {
    const x = X + across;
    const tip = x + lean;

    return [
      {
        material,
        group: `spike ${index}`,
        shape: polygon([
          [x - wide, Y],
          [tip - wide * 0.75, Y - high * 0.72],
          [tip, Y - high],
          [tip + wide * 0.75, Y - high * 0.66],
          [x + wide, Y],
        ]),
      },
      {
        material: "white",
        group: `spike ${index}`,
        within: true,
        shape: tube([
          [tip - wide * 0.35, Y - high * 0.74, 0.7],
          [x - wide * 0.4, Y - high * 0.25, 0.7],
        ]),
      },
    ];
  });
}

const ICE = [
  [-9, 6, 18, -3],
  [9, 6, 20, 3],
  [0, 7, 35, 1],
] as const;

const CRYSTALS = [
  [-12, 6, 17, -6],
  [12, 6, 19, 6],
  [-3, 6, 24, -3],
  [4, 7, 30, 2],
] as const;

/** Something round that rolls. Marks on it show how it turns. */
function roller(turn: number, zone: ZoneName): SpritePart[] {
  const y = Y - 12.5;
  const [material, mark] =
    zone === "pass"
      ? (["white", "ice"] as const)
      : zone === "desert"
        ? (["twig", "gold"] as const)
        : (["stone", "wing"] as const);

  const marks = [0, 1, 2, 3, 4].map((index): SpritePart => {
    const angle = -(turn + index / 5) * Math.PI * 2;
    const at = (far: number, on: number) =>
      [X + Math.cos(on) * far, y + Math.sin(on) * far, 1.3] as const;

    return {
      material: mark,
      group: "ball",
      within: true,
      shape: tube([at(4, angle), at(8, angle + 0.35), at(10.5, angle + 0.9)]),
    };
  });

  return [{ material, group: "ball", shape: oval(X, y, 13, 13) }, ...marks];
}

/** A pterosaur that flies to the left. TURN moves its wings. */
function flyer(turn: number, material: "body" | "gold" | "fire" = "body"): SpritePart[] {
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
      material: material === "body" ? "gold" : "white",
      group: "crest",
      shape: tube([
        [...at(-9, 4), 2.1],
        [...at(-1, 9), 1.2],
      ]),
    },
    {
      material: material === "body" ? "gold" : "white",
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

function partsOf(hazard: Hazard, turn: number, zone: ZoneName): SpritePart[] {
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
    case "lake":
      return lava(turn, 1.6);
    case "bones":
      return bones();
    case "ice":
      return spikes("ice", ICE);
    case "crystal":
      return spikes("crystal", CRYSTALS);
    case "roller":
      return roller(turn, zone);
    case "low":
    case "high":
      return flyer(turn);
    case "swift":
      return flyer(turn, "fire");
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
  bones: 1,
  ice: 1,
  crystal: 1,
  lava: 6,
  lake: 6,
  roller: 8,
  low: 8,
  high: 8,
  swift: 8,
  meteor: 4,
};

export function paintHazard(
  context: CanvasRenderingContext2D,
  hazard: Hazard,
  x: number,
  ground: number,
  scale: number,
  { frame, night, zone }: { frame: number; night: number; zone: ZoneName },
) {
  const parts = partsOf(hazard, frame / HAZARD_FRAMES[hazard], zone);

  drawSprite(context, parts, x, ground, scale, { night });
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
    ride: [
      sign(
        polygon([
          [X - 8, y - 3],
          [X - 3.5, y - 5],
          [X, y - 0.5],
          [X + 3.5, y - 5],
          [X + 8, y - 3],
          [X + 3.5, y - 1],
          [X, y + 5.5],
          [X - 3.5, y - 1],
        ]),
        "wing",
      ),
    ],
    rex: [-4.4, 0, 4.4].map((across, index) =>
      sign(
        polygon([
          [X + across - 2, y - 5 - (index === 1 ? 1 : 0)],
          [X + across + 2, y - 5 - (index === 1 ? 1 : 0)],
          [X + across, y + (index === 1 ? 6.5 : 4)],
        ]),
        "body",
        `claw ${index}`,
      ),
    ),
    gold: [
      sign(
        polygon([
          [X, y - 7],
          [X + 2, y - 2],
          [X + 7, y],
          [X + 2, y + 2],
          [X, y + 7],
          [X - 2, y + 2],
          [X - 7, y],
          [X - 2, y - 2],
        ]),
        "gold",
      ),
    ],
    pack: [
      sign(oval(X - 3.4, y + 1.6, 3, 4), "shell", "one"),
      sign(oval(X + 3.6, y - 0.4, 3, 4), "shell", "two"),
    ],
  };

  return [
    { material: "gold", group: "coin", shape: oval(X, y, 12, 12) },
    {
      material: ["egg", "gold", "pack"].includes(power) ? "wing" : "white",
      group: "face",
      shape: oval(X, y, 9.4, 9.4),
    },
    ...signs[power],
  ];
}

/** How many pictures each guest has. */
export const GUEST_FRAMES: Record<Guest, number> = { golden: 8, chicken: 4, visitor: 4 };

export function guestParts(guest: Guest, frame: number): SpritePart[] {
  const turn = frame / GUEST_FRAMES[guest];

  switch (guest) {
    case "golden":
      return flyer(turn, "gold");
    case "chicken":
      return chicken(turn);
    case "visitor":
      return visitor(turn);
  }
}

function chicken(turn: number): SpritePart[] {
  const step = Math.sin(turn * Math.PI * 2) * 3;
  const peck = Math.max(0, Math.cos(turn * Math.PI * 2)) * 2;

  const leg = (across: number, group: string): SpritePart => ({
    material: "gold",
    group,
    shape: tube([
      [X + 1, Y - 8, 1.1],
      [X + across, Y - 0.5, 1.1],
      [X + across - 3, Y - 0.5, 0.8],
    ]),
  });

  return [
    leg(1 - step, "far leg"),
    {
      material: "white",
      group: "body",
      shape: rounded([
        [X - 8, Y - 12],
        [X - 3, Y - 7],
        [X + 6, Y - 8],
        [X + 13, Y - 21],
        [X + 5, Y - 16],
        [X - 4, Y - 18],
      ]),
    },
    { material: "shell", group: "wing", shape: oval(X + 2, Y - 12, 5, 3.2) },
    { material: "white", group: "body", shape: oval(X - 7, Y - 20 + peck, 4, 5) },
    { material: "fire", group: "comb", shape: oval(X - 7, Y - 26 + peck, 3, 2) },
    { material: "fire", group: "wattle", shape: oval(X - 10, Y - 16 + peck, 1.3, 2) },
    {
      material: "gold",
      group: "beak",
      shape: tube([
        [X - 11, Y - 20 + peck, 1.6],
        [X - 14, Y - 19 + peck, 0.6],
      ]),
    },
    { material: "dark", group: "eye", shape: oval(X - 8.6, Y - 21.5 + peck, 1, 1) },
    leg(1 + step, "near leg"),
  ];
}

function visitor(turn: number): SpritePart[] {
  const lights = [-14, -5, 5, 14].map((across, index): SpritePart => ({
    material: index === Math.floor(turn * 4) ? "white" : "gold",
    group: `light ${index}`,
    shape: oval(X + across, Y - 7 + Math.abs(across) * -0.12, 1.7, 1.7),
  }));

  return [
    { material: "ice", group: "dome", shape: oval(X, Y - 13, 9, 9) },
    { material: "leaf", group: "pilot", shape: oval(X, Y - 15, 3.4, 4) },
    { material: "dark", group: "left eye", shape: oval(X - 1.5, Y - 15.5, 0.9, 1.5) },
    { material: "dark", group: "right eye", shape: oval(X + 1.5, Y - 15.5, 0.9, 1.5) },
    { material: "stone", group: "hull", shape: oval(X, Y - 8, 22, 5) },
    ...lights,
  ];
}
