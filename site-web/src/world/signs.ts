import { feather } from "./feather";
import { oval, polygon, rounded, type Shape, tube } from "./shapes";
import { CENTER, drawSprite, FEET, type Material, type SpritePart } from "./sprite";

const X = CENTER;
const Y = FEET;

const plate = (left: number, top: number, right: number, bottom: number): Shape =>
  polygon([
    [X + left, Y + top],
    [X + right, Y + top],
    [X + right, Y + bottom],
    [X + left, Y + bottom],
  ]);

/** A wheel around a hole. TURN moves it on, in teeth, so that two of them fit together. */
const gear = (
  group: string,
  material: Material,
  {
    x,
    y,
    radius,
    teeth,
    turn = 0,
  }: Record<"x" | "y" | "radius" | "teeth", number> & { turn?: number },
): SpritePart[] => [
  ...Array.from({ length: teeth }, (_, tooth): SpritePart => {
    const angle = ((tooth + turn) / teeth) * Math.PI * 2;
    const reach = (far: number, wide: number): [number, number, number] => [
      X + x + Math.cos(angle) * radius * far,
      Y + y + Math.sin(angle) * radius * far,
      radius * wide,
    ];

    return { material, group, shape: tube([reach(0.6, 0.26), reach(1.08, 0.23)]) };
  }),
  { material, group, shape: oval(X + x, Y + y, radius * 0.86, radius * 0.86) },
  {
    material: "white",
    group,
    shape: oval(X + x, Y + y, radius * 0.46, radius * 0.46),
    within: true,
  },
  { material: "dark", group, shape: oval(X + x, Y + y, radius * 0.3, radius * 0.3), within: true },
];

/** The mouth of the cave, and what lies in it. */
const CAVE = rounded([
  [X - 10, Y - 2],
  [X - 11, Y - 14],
  [X - 5, Y - 21],
  [X + 5, Y - 21],
  [X + 11, Y - 13],
  [X + 11, Y - 2],
]);

const overlap = (shape: Shape): Shape => ({
  box: shape.box,
  contains: (x, y) => shape.contains(x, y) && CAVE.contains(x, y),
});

/** A hewn stone around X that stands on FOOT. */
const stone = (x: number, foot: number, wide: number, high: number): Shape =>
  rounded([
    [x - wide * 0.5, foot],
    [x - wide * 0.46, foot - high * 0.5],
    [x - wide * 0.38, foot - high],
    [x + wide * 0.4, foot - high * 0.96],
    [x + wide * 0.48, foot - high * 0.45],
    [x + wide * 0.47, foot],
  ]);

/** What stands beside each service, and on each tile of the menu. */
export const SIGNS = {
  terminal: [
    { material: "wing", group: "case", shape: plate(-14, -24, 14, -2) },
    { material: "dark", group: "case", shape: plate(-11, -21, 11, -5), within: true },
    {
      material: "gold",
      group: "case",
      shape: tube([
        [X - 7, Y - 17, 1.3],
        [X - 3, Y - 13, 1.3],
        [X - 7, Y - 9, 1.3],
      ]),
      within: true,
    },
    { material: "body", group: "case", shape: plate(0, -10, 7, -8), within: true },
  ],

  gears: [
    ...gear("small", "body", { x: 6.4, y: -22.2, radius: 5.4, teeth: 6, turn: 0.75 }),
    ...gear("large", "gold", { x: -4.2, y: -11.6, radius: 8.6, teeth: 8, turn: 0.5 }),
  ],

  compass: [
    { material: "gold", group: "ring", shape: oval(X, Y - 26, 3, 3) },
    { material: "gold", group: "case", shape: oval(X, Y - 13, 13, 13) },
    { material: "white", group: "case", shape: oval(X, Y - 13, 9.6, 9.6), within: true },
    {
      material: "body",
      group: "case",
      shape: polygon([
        [X + 6, Y - 20],
        [X + 2, Y - 11],
        [X - 2, Y - 15],
      ]),
      within: true,
    },
    {
      material: "wing",
      group: "case",
      shape: polygon([
        [X - 6, Y - 6],
        [X + 2, Y - 11],
        [X - 2, Y - 15],
      ]),
      within: true,
    },
  ],

  /** What Pyro scratches into a stone: a terminal of its time. */
  tablet: [
    {
      material: "stone",
      group: "stone",
      shape: rounded([
        [X - 13, Y - 1],
        [X - 14, Y - 14],
        [X - 11, Y - 25],
        [X + 2, Y - 27],
        [X + 13, Y - 23],
        [X + 14, Y - 10],
        [X + 12, Y - 1],
      ]),
    },
    {
      material: "gold",
      group: "stone",
      shape: tube([
        [X - 8, Y - 20, 1.5],
        [X - 3, Y - 15, 1.5],
        [X - 8, Y - 10, 1.5],
      ]),
      within: true,
    },
    {
      material: "body",
      group: "stone",
      shape: tube([
        [X + 1, Y - 10, 1.3],
        [X + 8, Y - 10, 1.3],
      ]),
      within: true,
    },
    { material: "leaf", group: "stone", shape: oval(X - 12, Y - 25, 6, 3), within: true },
  ],

  /** Amber with a spark of life in it. */
  amber: [
    {
      material: "gold",
      group: "amber",
      shape: rounded([
        [X - 1, Y - 28],
        [X + 9, Y - 21],
        [X + 13, Y - 10],
        [X + 6, Y - 1],
        [X - 7, Y - 1],
        [X - 13, Y - 10],
        [X - 9, Y - 21],
      ]),
    },
    { material: "fire", group: "amber", shape: oval(X, Y - 12, 8.6, 8.6), within: true },
    {
      material: "white",
      group: "amber",
      shape: polygon([
        [X, Y - 21],
        [X + 2, Y - 14],
        [X + 9, Y - 12],
        [X + 2, Y - 10],
        [X, Y - 3],
        [X - 2, Y - 10],
        [X - 9, Y - 12],
        [X - 2, Y - 14],
      ]),
      within: true,
    },
    { material: "white", group: "amber", shape: oval(X - 5, Y - 22, 1.6, 2.4), within: true },
  ],

  /** The view out of a cave. */
  lookout: [
    {
      material: "stone",
      group: "cave",
      shape: rounded([
        [X - 13, Y - 1],
        [X - 13, Y - 15],
        [X - 8, Y - 26],
        [X + 6, Y - 27],
        [X + 13, Y - 17],
        [X + 13, Y - 1],
      ]),
    },
    { material: "ice", group: "cave", shape: CAVE, within: true },
    {
      material: "gold",
      group: "cave",
      shape: overlap(oval(X + 3, Y - 15, 3.4, 3.4)),
      within: true,
    },
    { material: "leaf", group: "cave", shape: overlap(oval(X - 5, Y, 9, 9)), within: true },
    { material: "leaf", group: "cave", shape: overlap(oval(X + 8, Y, 8, 6)), within: true },
  ],

  /** Three stones that carry each other. */
  arch: [
    { material: "wing", group: "left", shape: stone(X - 7, Y - 1, 10, 17) },
    { material: "wing", group: "right", shape: stone(X + 7.5, Y - 1, 9, 17) },
    { material: "stone", group: "top", shape: stone(X, Y - 16, 27, 10) },
    { material: "leaf", group: "top", shape: oval(X - 9, Y - 26, 6, 2.6), within: true },
  ],

  /** The track of somebody who went ahead. */
  track: [
    { material: "body", group: "foot", shape: oval(X, Y - 6, 6.4, 5.4) },
    ...[
      [X - 11, Y - 18],
      [X, Y - 24],
      [X + 11, Y - 18],
    ].flatMap(([x = 0, y = 0], index): SpritePart[] => [
      {
        material: "body",
        group: "foot",
        shape: tube([
          [X, Y - 7, 3.6],
          [x * 0.7 + X * 0.3, y * 0.7 + (Y - 7) * 0.3, 3.9],
          [x, y, 2.6],
        ]),
      },
      {
        material: "gold",
        group: `claw ${index}`,
        shape: tube([
          [x, y - 0.5, 2],
          [x + (x - X) * 0.16, y - 5, 0.4],
        ]),
      },
    ]),
  ],

  egg: [
    { material: "twig", group: "nest", shape: oval(X, Y - 3, 15, 4) },
    { material: "shell", group: "egg", shape: oval(X, Y - 14, 10, 13) },
    { material: "body", group: "egg", shape: oval(X - 7, Y - 8, 3, 3), within: true },
    { material: "body", group: "egg", shape: oval(X + 8, Y - 18, 3, 3), within: true },
    {
      material: "wing",
      group: "egg",
      shape: tube([
        [X - 3.4, Y - 19, 1.3],
        [X, Y - 21.5, 1.3],
        [X + 3.4, Y - 18.5, 1.3],
        [X, Y - 14.5, 1.3],
        [X, Y - 12, 1.3],
      ]),
      within: true,
    },
    { material: "wing", group: "egg", shape: oval(X, Y - 7.5, 1.5, 1.5), within: true },
  ],

  feather: feather(),

  letter: [
    { material: "white", group: "sheet", shape: plate(-15, -23, 15, -3) },
    {
      material: "body",
      group: "flap",
      shape: polygon([
        [X - 15, Y - 23],
        [X + 15, Y - 23],
        [X, Y - 11],
      ]),
    },
    { material: "gold", group: "seal", shape: oval(X, Y - 12, 3.2, 3.2) },
  ],

  pad: [
    { material: "wing", group: "pad", shape: oval(X - 7.6, Y - 10, 7.2, 9) },
    { material: "wing", group: "pad", shape: oval(X + 7.6, Y - 10, 7.2, 9) },
    { material: "wing", group: "pad", shape: plate(-9, -19, 9, -6) },
    { material: "white", group: "pad", shape: plate(-11, -14, -5, -12), within: true },
    { material: "white", group: "pad", shape: plate(-9, -16, -7, -10), within: true },
    { material: "gold", group: "pad", shape: oval(X + 6, Y - 11, 2, 2), within: true },
    { material: "body", group: "pad", shape: oval(X + 10.2, Y - 14, 2, 2), within: true },
  ],

  house: [
    { material: "shell", group: "walls", shape: plate(-10, -15, 10, -1) },
    { material: "wing", group: "walls", shape: plate(-3, -9, 3, -1), within: true },
    { material: "gold", group: "walls", shape: plate(5, -11, 8, -8), within: true },
    {
      material: "body",
      group: "roof",
      shape: polygon([
        [X, Y - 27],
        [X + 14, Y - 14],
        [X - 14, Y - 14],
      ]),
    },
  ],
  heart: [
    {
      material: "body",
      group: "heart",
      shape: rounded([
        [X, Y - 18],
        [X + 7, Y - 24],
        [X + 14, Y - 18],
        [X + 11, Y - 9],
        [X, Y],
        [X - 11, Y - 9],
        [X - 14, Y - 18],
        [X - 7, Y - 24],
      ]),
    },
    { material: "white", group: "heart", shape: oval(X - 7, Y - 18, 2.4, 2), within: true },
  ],
} satisfies Record<string, readonly SpritePart[]>;

export type Sign = keyof typeof SIGNS;

/** The size of a sign, in its own pixels. */
const SIZE = 48;

export function paintSign(canvas: HTMLCanvasElement, sign: Sign, night: number) {
  canvas.width = SIZE;
  canvas.height = SIZE;

  drawSprite(canvas.getContext("2d")!, SIGNS[sign], SIZE / 2, SIZE - 1, 1.5, { night });
}
