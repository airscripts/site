import { feather } from "./feather";
import { oval, polygon, type Shape, tube } from "./shapes";
import { CENTER, drawSprite, FEET, type SpritePart } from "./sprite";

const X = CENTER;
const Y = FEET;

const plate = (left: number, top: number, right: number, bottom: number): Shape =>
  polygon([
    [X + left, Y + top],
    [X + right, Y + top],
    [X + right, Y + bottom],
    [X + left, Y + bottom],
  ]);

/** A wheel with TEETH, whose rim is RADIUS from its middle. */
const gear = (centerX: number, centerY: number, radius: number, teeth: number): Shape =>
  polygon(
    Array.from({ length: teeth * 4 }, (_, index) => {
      const angle = ((index + 0.5) / (teeth * 4)) * Math.PI * 2;
      const far = index % 4 < 2 ? radius : radius * 0.76;

      return [X + centerX + Math.cos(angle) * far, Y + centerY + Math.sin(angle) * far] as const;
    }),
  );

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

  robot: [
    { material: "gold", group: "bulb", shape: oval(X, Y - 26, 2.6, 2.6) },
    { material: "silver", group: "neck", shape: plate(-1, -24, 1, -19) },
    { material: "body", group: "ears", shape: plate(-15, -15, 15, -8) },
    { material: "silver", group: "head", shape: plate(-12, -20, 12, -2) },
    { material: "dark", group: "head", shape: plate(-9, -16, 9, -9), within: true },
    { material: "gold", group: "head", shape: oval(X - 4.5, Y - 12.5, 2, 2.2), within: true },
    { material: "gold", group: "head", shape: oval(X + 4.5, Y - 12.5, 2, 2.2), within: true },
    { material: "stone", group: "head", shape: plate(-5, -6, 5, -4.5), within: true },
  ],

  browser: [
    { material: "ice", group: "window", shape: plate(-15, -25, 15, -2) },
    { material: "body", group: "window", shape: plate(-15, -25, 15, -19), within: true },
    { material: "gold", group: "window", shape: oval(X + 7, Y - 14, 3.4, 3.4), within: true },
    { material: "leaf", group: "window", shape: oval(X - 6, Y - 1, 12, 9), within: true },
    { material: "leaf", group: "window", shape: oval(X + 10, Y, 9, 6), within: true },
    { material: "white", group: "window", shape: oval(X - 11, Y - 22, 1.2, 1.2), within: true },
    { material: "white", group: "window", shape: oval(X - 7, Y - 22, 1.2, 1.2), within: true },
  ],

  gears: [
    { material: "bronze", group: "small", shape: gear(9, -20, 8, 6) },
    { material: "dark", group: "small", shape: oval(X + 9, Y - 20, 2.2, 2.2), within: true },
    { material: "gold", group: "large", shape: gear(-4, -11, 11, 8) },
    { material: "dark", group: "large", shape: oval(X - 4, Y - 11, 3.6, 3.6), within: true },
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
    { material: "wing", group: "pad", shape: oval(X - 9, Y - 10, 8, 9) },
    { material: "wing", group: "pad", shape: oval(X + 9, Y - 10, 8, 9) },
    { material: "wing", group: "pad", shape: plate(-9, -19, 9, -6) },
    { material: "white", group: "pad", shape: plate(-12, -14, -6, -12), within: true },
    { material: "white", group: "pad", shape: plate(-10, -16, -8, -10), within: true },
    { material: "gold", group: "pad", shape: oval(X + 7, Y - 11, 2, 2), within: true },
    { material: "body", group: "pad", shape: oval(X + 11.4, Y - 14, 2, 2), within: true },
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
} satisfies Record<string, readonly SpritePart[]>;

export type Sign = keyof typeof SIGNS;

/** The size of a sign, in its own pixels. */
const SIZE = 48;

export function paintSign(canvas: HTMLCanvasElement, sign: Sign, night: number) {
  canvas.width = SIZE;
  canvas.height = SIZE;

  drawSprite(canvas.getContext("2d")!, SIGNS[sign], SIZE / 2, SIZE - 1, 1.5, { night });
}
