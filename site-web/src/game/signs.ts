import { feather } from "../world/feather";
import { oval, polygon, rounded, tube } from "../world/shapes";
import { drawPtero } from "../world/beasts";
import { CENTER, drawSprite, FEET, type SpritePart } from "../world/sprite";
import type { Power } from "./course";
import type { Guest } from "./happenings";

const X = CENTER;
const Y = FEET;

/** How large the Legendary Feather is, compared with the others. */
export const LEGEND_SIZE = 1.9;

/** The feather that one finds now and then: it shines like nothing else on the way. */
export const legend = (): SpritePart[] => [
  ...feather("platinum"),
  ...[
    [X - 12, Y - 18, 2],
    [X + 12, Y - 7, 2.4],
    [X - 9, Y - 2, 1.6],
  ].map(([x, y, size], index): SpritePart => ({
    material: "white",
    group: `spark ${index}`,
    shape: polygon([
      [x!, y! - size! * 1.6],
      [x! + size! * 0.5, y! - size! * 0.5],
      [x! + size! * 1.6, y!],
      [x! + size! * 0.5, y! + size! * 0.5],
      [x!, y! + size! * 1.6],
      [x! - size! * 0.5, y! + size! * 0.5],
      [x! - size! * 1.6, y!],
      [x! - size! * 0.5, y! - size! * 0.5],
    ]),
  })),
];

export const DOOM_FRAMES = 4;

/** The meteor that ends an age. Its tail points back to where it came from. */
export function doom(turn: number): SpritePart[] {
  const lick = Math.sin((turn / DOOM_FRAMES) * Math.PI * 2) * 2;

  /** A tongue of its tail, so LONG and so WIDE at the rock. */
  const tongue = (long: number, wide: number, bend: number) =>
    polygon([
      [X - wide, Y - 12 - wide * 0.3],
      [X + long * 0.45 - wide * 0.4 + bend, Y - 12 - long * 0.55 - wide * 0.5],
      [X + long, Y - 12 - long],
      [X + long * 0.55 + wide * 0.4 - bend, Y - 12 - long * 0.4 + wide * 0.4],
      [X + wide * 0.3, Y - 12 + wide],
    ]);

  return [
    { material: "fire", group: "tail", shape: tongue(42, 11, lick) },
    { material: "gold", group: "tail", within: true, shape: tongue(31, 8, -lick) },
    { material: "white", group: "tail", within: true, shape: tongue(19, 5, lick) },
    { material: "stone", group: "rock", shape: oval(X - 3, Y - 9, 10, 9.5) },
    {
      material: "fire",
      group: "rock",
      within: true,
      shape: tube([
        [X - 10, Y - 10, 1.2],
        [X - 5, Y - 6, 1.4],
        [X - 2, Y - 2, 1],
      ]),
    },
    { material: "gold", group: "rock", within: true, shape: oval(X - 1, Y - 13, 2.4, 1.6) },
  ];
}

export const MOUND_FRAMES = 4;

/** The earth that somebody below pushes up, with clods that jump. */
export const mound = (turn: number): SpritePart[] => [
  ...[-22, -4, 15].map((x, index): SpritePart => ({
    material: "twig",
    group: `clod ${index}`,
    shape: oval(X + x, Y - 13 - ((turn + index) % MOUND_FRAMES) * 2.5, 2.6, 2.2),
  })),
  { material: "twig", group: "tail", shape: oval(X - 30, Y - 1, 14, 5) },
  { material: "twig", group: "back", shape: oval(X - 14, Y - 1, 18, 9) },
  { material: "twig", group: "mound", shape: oval(X + 8, Y - 1, 22, 13) },
];

/** How many pictures the ember has. */
export const EMBER_FRAMES = 6;

/** Living fire, white at its heart, with a tongue that bends in the wind and sparks that rise. TURN
 * goes from 0 to 1 and moves it. Its pink rim tells it from the fire that hurts. */
export function ember(turn = 0): SpritePart[] {
  const wind = Math.sin(turn * Math.PI * 2);
  const lick = Math.cos(turn * Math.PI * 2);

  /** A drop with its tip bent over, SIZE times as large, standing at a height of LOW. */
  const flame = (size: number, low: number): SpritePart["shape"] => {
    const at = (x: number, up: number) => [X + x * size, Y - low - up * size] as const;

    return rounded([
      at(0, 0),
      at(-7.5, 2),
      at(-10.5, 8),
      at(-8.5, 14),
      at(-4.5, 18.5 + lick),
      at(-1 + wind, 24),
      at(5 + wind * 2.4, 29 + lick * 1.4),
      at(4 + wind, 21),
      at(8.5, 15),
      at(10.5, 8),
      at(7.5, 2),
    ]);
  };

  /** Each one rises, gets smaller, and begins again below. */
  const spark = (side: number, offset: number): SpritePart => {
    const way = (turn + offset) % 1;

    return {
      material: "gold",
      group: `spark ${offset}`,
      shape: oval(X + side * (10 + way * 3), Y - 13 - way * 15, 1.7 - way, 1.7 - way),
    };
  };

  return [
    spark(-1, 0),
    spark(1, 0.5),
    { material: "body", group: "flame", shape: flame(1, 0) },
    { material: "fire", group: "flame", within: true, shape: flame(0.76, 1.2) },
    { material: "gold", group: "flame", within: true, shape: flame(0.54, 2.2) },
    { material: "white", group: "flame", within: true, shape: flame(0.27, 3.6) },
  ];
}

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
    wings: [
      sign(
        rounded([
          [X - 1, y + 5],
          [X - 7, y + 1],
          [X - 7.5, y - 6],
          [X - 3, y - 3],
        ]),
        "wing",
        "left",
      ),
      sign(
        rounded([
          [X + 1, y + 5],
          [X + 7, y + 1],
          [X + 7.5, y - 6],
          [X + 3, y - 3],
        ]),
        "wing",
        "right",
      ),
    ],
    rain: [
      [X - 4, y - 3],
      [X + 1, y + 3],
      [X + 5, y - 4],
    ].map(([x, drop], index) =>
      sign(
        tube([
          [x! + 1.4, drop! - 3, 1],
          [x!, drop!, 2],
          [x! - 1, drop! + 2.6, 1.2],
        ]),
        "body",
        `drop ${index}`,
      ),
    ),
    tiny: [
      sign(
        polygon([
          [X - 7.5, y - 4],
          [X - 2.4, y],
          [X - 7.5, y + 4],
        ]),
        "wing",
        "left",
      ),
      sign(
        polygon([
          [X + 7.5, y - 4],
          [X + 2.4, y],
          [X + 7.5, y + 4],
        ]),
        "wing",
        "right",
      ),
      sign(oval(X, y, 1.4, 1.8), "body", "dot"),
    ],
    burrow: [
      sign(
        polygon([
          [X - 1.8, y - 7],
          [X + 1.8, y - 7],
          [X + 1.8, y - 1.5],
          [X + 5, y - 1.5],
          [X, y + 4],
          [X - 5, y - 1.5],
          [X - 1.8, y - 1.5],
        ]),
        "fire",
        "arrow",
      ),
      sign(
        tube([
          [X - 6, y + 6.4, 1.2],
          [X + 6, y + 6.4, 1.2],
        ]),
        "stone",
        "ground",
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

export function drawGuest(
  context: CanvasRenderingContext2D,
  guest: Guest,
  frame: number,
  x: number,
  ground: number,
  scale: number,
) {
  if (guest === "golden") return drawPtero(context, "gold", frame, x, ground, scale);

  const turn = frame / GUEST_FRAMES[guest];

  drawSprite(context, guest === "chicken" ? chicken(turn) : visitor(turn), x, ground, scale);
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
