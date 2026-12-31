import { drawAnimal } from "../raptor";
import { CENTER, FEET } from "../sprite";
import { type Coat, paletteOf } from "../raptor/skins";
import type { Part } from "../raptor/parts";
import type { Moment } from "./anatomy";
import { fish } from "./fish";
import { ptera, ptero } from "./ptera";
import { anky, magma, trike } from "./quadrupeds";
import { rex, spino } from "./theropods";

export type Beast = "trike" | "ptera" | "magma" | "anky" | "rex" | "spino";

/** Where each of them has its eyes, on the stage. */
const FACES: Record<Beast, readonly [x: number, y: number]> = {
  trike: [93, 15],
  ptera: [93, -2],
  magma: [103, -16],
  anky: [92, 31],
  rex: [106, -24],
  spino: [106, -16],
};

/** How many pictures one step or one beat of the wings has. */
export const BEAST_FRAMES = 8;

const BODIES: Record<Beast, (moment: Moment) => Part[]> = {
  trike,
  ptera,
  magma,
  anky,
  rex,
  spino,
};

const COATS: Record<Beast, Coat> = {
  trike: {
    pink: ["#ffffff", "#cfeeff", "#94cdf2", "#5b9bd8", "#3f6fb3", "#142a5c"],
    violet: ["#dcd3ff", "#8f8be6", "#5f63c4", "#454a9e", "#30347a", "#141a4a"],
    cream: ["#ffffff", "#f6fbff", "#dcebf7", "#a9c2de", "#7b93bd", "#142a5c"],
    gold: ["#ffffff", "#ffd3f0", "#ff9fdc", "#d468b8", "#9c4591", "#3a1450"],
  },
  ptera: {
    pink: ["#ffe0a8", "#ff9f5e", "#f26d47", "#c8463f", "#8f2c42", "#3f0f2c"],
    violet: ["#e0a6f0", "#a155d0", "#7a37b0", "#58258c", "#3d186a", "#1f0b3d"],
    horn: ["#ffffff", "#fff0a0", "#ffd447", "#e29a2c", "#a8622a", "#47200f"],
  },
  magma: {
    pink: ["#b98fa8", "#6d4a68", "#4a2f50", "#35203f", "#241530", "#12081c"],
    cream: ["#c79aa8", "#7d5670", "#5a3a56", "#412844", "#2c1a34", "#12081c"],
    violet: ["#8f6a94", "#5a3c60", "#40284a", "#2e1b38", "#1f1129", "#12081c"],
    gold: ["#ffffff", "#fff3a0", "#ffc23e", "#ff7a2b", "#c43a2f", "#4a1016"],
  },
  anky: {
    pink: ["#ffe3b0", "#e8b06e", "#c98a4e", "#9c623c", "#6e4132", "#2e1622"],
    violet: ["#e8d0f0", "#b495cc", "#8c6cae", "#694e8c", "#4c376c", "#22143c"],
    cream: ["#fff8e6", "#ffe9c8", "#f2cf9f", "#c99a6e", "#946650", "#2e1622"],
  },
  rex: {
    pink: ["#e6f7a0", "#9bd468", "#5cab52", "#35804f", "#215a48", "#0f2b33"],
    violet: ["#9fdc7a", "#4b9a55", "#2f7a4c", "#205c45", "#16433b", "#0a2229"],
    cream: ["#fffbe0", "#fff0b8", "#f8da92", "#d9a865", "#a37549", "#0f2b33"],
  },
  spino: {
    pink: ["#c4f4f2", "#6fc6d8", "#3f98bd", "#2c6c99", "#224a74", "#0e1f42"],
    violet: ["#9fd4ea", "#3f7fb0", "#2a5c8f", "#1f4472", "#173257", "#0a1833"],
    cream: ["#ffffff", "#f3f7ee", "#dce9dc", "#a9c4c6", "#7395a5", "#0e1f42"],
    gold: ["#ffe9b0", "#ffb35c", "#ff7f45", "#e2543f", "#a93a44", "#3f0f2c"],
  },
};

/** Draws BEAST looking to the left, with its feet on GROUND around X. */
export function drawBeast(
  context: CanvasRenderingContext2D,
  beast: Beast,
  frame: number,
  x: number,
  ground: number,
  scale: number,
  night = 0,
) {
  const parts = BODIES[beast]({ turn: frame / BEAST_FRAMES });

  drawAnimal(context, parts, x, ground, scale, paletteOf(COATS[beast], night), true);
}

/** Draws BEAST so that its face is around X and Y. */
export function drawFace(
  context: CanvasRenderingContext2D,
  beast: Beast,
  x: number,
  y: number,
  scale: number,
) {
  const [faceX, faceY] = FACES[beast];

  // It looks to the left, so what is ahead of its middle lies on that side.
  drawBeast(context, beast, 1, x + (faceX - CENTER) * scale, y + (FEET - faceY) * scale, scale);
}

/** The small ones of the way: the usual one, the one on fire, and the one of gold. */
export type Kin = "rose" | "fire" | "gold";

const KIN: Record<Kin, Coat> = {
  rose: {
    pink: ["#ffd0e2", "#ff8fbd", "#f2609a", "#c83f82", "#8f2a68", "#43103f"],
    violet: ["#e2b8ff", "#a673dd", "#7d4cc4", "#5b34a0", "#3f2380", "#1c0c42"],
  },
  fire: {
    pink: ["#ffe9a0", "#ffb24a", "#f57a2c", "#c94c26", "#8c2c22", "#3d0f16"],
    violet: ["#ffd077", "#f2683a", "#c93a34", "#962a3a", "#661c36", "#2e0a20"],
  },
  gold: {
    pink: ["#ffffff", "#fff0a0", "#ffd447", "#e8a22c", "#a86a22", "#4a260c"],
    violet: ["#ffffff", "#ffe682", "#f7bd3a", "#cf8a26", "#94581c", "#4a260c"],
    cream: ["#ffffff", "#fffbe0", "#fff0b8", "#ecc873", "#b98a3e", "#4a260c"],
  },
};

/** A small one is half as large as the queen, and hangs a little lower between its wings. */
const SMALL = 0.52;
const SINKS = 5;

/** Draws a small ptero whose body is about twelve units above GROUND. It looks to the left, or AHEAD
 * as Pyro does. */
export function drawPtero(
  context: CanvasRenderingContext2D,
  kin: Kin,
  frame: number,
  x: number,
  ground: number,
  scale: number,
  { night = 0, ahead = false }: { night?: number; ahead?: boolean } = {},
) {
  drawAnimal(
    context,
    ptero({ turn: frame / BEAST_FRAMES }),
    x,
    ground + SINKS * scale,
    scale * SMALL,
    paletteOf(KIN[kin], night),
    !ahead,
  );
}

const FISH: Coat = {
  pink: ["#d8fbe0", "#7fdcc0", "#3fb3a8", "#2a8291", "#20597a", "#0e2445"],
  violet: ["#a8e6e0", "#3d9fb0", "#2a7898", "#1f5680", "#183d66", "#0c1d3d"],
  gold: ["#fff0b0", "#ffc05c", "#ff8f45", "#e2603f", "#a93f4a", "#3f0f2c"],
};

/** Draws a leaping fish that looks to the left. */
export function drawFish(
  context: CanvasRenderingContext2D,
  turn: number,
  x: number,
  ground: number,
  scale: number,
  night = 0,
) {
  drawAnimal(context, fish({ turn }), x, ground, scale, paletteOf(FISH, night), true);
}
