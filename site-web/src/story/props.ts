import { ease } from "../world/math";
import { PINK, YELLOW } from "../world/palette";
import { drawPicture } from "../world/scenes/stage";
import type { View } from "../world/view";

const INK = "#1d1238";

const TURTLE = [
  ".....sssss......",
  "...ssdsssdss....",
  "..ssdddsdddss...",
  ".sssdssssdsss.gg",
  ".ssddsssddssgggk",
  "gllllllllllllggg",
];

/** Its feet take turns, on turtle time. */
const FEET = [
  [".ggg......ggg...", ".gg............."],
  [".ggg......ggg...", "..........gg...."],
];

const TURTLE_COLORS = { s: "#ffb52e", d: "#c2571f", l: "#ffe682", g: "#4fb38a", k: INK };

export function drawTurtle(view: View, x: number, ground: number, size: number, time: number) {
  const feet = FEET[Math.floor(time * 2) % FEET.length]!;

  drawPicture(view, [...TURTLE, ...feet], x - 8 * size, ground - 8 * size, size, TURTLE_COLORS);
}

/** The bug that the hatchling chases. */
export function drawBug({ context }: View, x: number, y: number, time: number) {
  const left = Math.round(x);
  const top = Math.round(y);
  const flutter = (Math.floor(time * 14) % 2) * 2;

  context.fillStyle = "#ffffff";
  context.fillRect(left + flutter, top - 3, 3, 3);
  context.fillStyle = INK;
  context.fillRect(left, top, 5, 3);
  context.fillStyle = YELLOW;
  context.fillRect(left + 1, top + 1, 1, 1);
  context.fillRect(left + 3, top + 1, 1, 1);
}

/** How far from the middle each pair of flowers stands. */
const FLOWERS = [0.55, 0.95, 1.4, 1.8, 2.3];
const PETALS = [PINK, YELLOW, "#ffffff"];

/** What blooms around the next egg, the same on both sides. OPEN runs from 0 to 1. */
export function drawFlowers(view: View, ground: number, scale: number, open: number, time: number) {
  const { context, width } = view;
  const size = Math.max(1, Math.round(scale * 1.5));

  FLOWERS.forEach((far, index) => {
    const grown = ease(open * 1.8 - index * 0.18);

    if (grown <= 0) return;

    const tall = Math.round((7 + ((index * 5) % 8)) * grown) * size;
    const sway = Math.round(Math.sin(time * 1.4 + index));
    const y = ground - tall;

    for (const side of [-1, 1]) {
      const x = Math.round(width * 0.5 + side * far * 62 * scale);
      const middle = x + sway;

      context.fillStyle = "#5b2f86";
      context.fillRect(x, y, size, tall);

      if (grown < 0.6) continue;

      context.fillStyle = PETALS[index % PETALS.length]!;
      context.fillRect(middle - 2 * size, y - size, 5 * size, size);
      context.fillRect(middle, y - 3 * size, size, 5 * size);
      context.fillRect(middle - size, y - 2 * size, 3 * size, 3 * size);
      context.fillStyle = index % PETALS.length === 1 ? PINK : YELLOW;
      context.fillRect(middle, y - size, size, size);
    }
  });
}
