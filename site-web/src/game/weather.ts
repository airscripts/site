import { isDithered } from "../world/brush";
import { noise } from "../world/math";
import { createCanvas, put } from "../world/stamp";
import type { Shade, View } from "../world/view";
import type { Happening } from "./happenings";
import type { ZoneName } from "./zones";

interface Flakes {
  count: number;
  colors: readonly string[];
  /** How they move by themselves, in parts of the picture for each second. */
  across: number;
  down: number;
  size: number;
}

const SNOW: Flakes = {
  count: 60,
  colors: ["#ffffff", "#c4e2ff"],
  across: -0.05,
  down: 0.22,
  size: 1.2,
};

const EMBERS: Flakes = {
  count: 34,
  colors: ["#ffd447", "#ff9a2e", "#e8503a"],
  across: -0.03,
  down: -0.16,
  size: 1,
};

const GLIMMER: Flakes = {
  count: 26,
  colors: ["#d68bff", "#9fdcf7", "#ffffff"],
  across: 0,
  down: -0.03,
  size: 1,
};

const DOWN: Flakes = {
  count: 44,
  colors: ["#ff7fb3", "#ffd447", "#ffffff"],
  across: -0.12,
  down: 0.3,
  size: 2,
};

const OF_ZONES: Partial<Record<ZoneName, Flakes>> = {
  pass: SNOW,
  cave: GLIMMER,
  fields: EMBERS,
  beyond: GLIMMER,
};

const part = (value: number) => value - Math.floor(value);

/** Small things in the air. Where each one is follows from the time, so nothing is remembered. */
function drawFlakes(view: View, flakes: Flakes, time: number, amount: number) {
  const { brush, width, height, offset, unit } = view;

  for (let index = 0; index < flakes.count * amount; index += 1) {
    const near = 0.5 + noise(index + 60) * 0.5;
    const drift = time * flakes.across * near - (offset / width) * 0.5 * near;
    const x = part(noise(index + 1) + drift) * width;
    const y = part(noise(index + 31) + time * flakes.down * near) * height;
    const size = Math.max(1, Math.round(flakes.size * near * unit));

    brush.color = flakes.colors[index % flakes.colors.length]!;
    brush.dot(x + Math.sin(time * 2 + index) * 2, y, size, size);
  }
}

/** Fog leaves every other pixel of what is in it to be seen. */
const THICKEST = 0.6;

/** One for each light that was needed last. */
const fogs = new Map<string, HTMLCanvasElement>();
const FOGS_KEPT = 2;

/** A bank that hides what is far ahead, and leaves enough time to act. */
function fogOf({ width, height }: View, { name, colors }: Shade): HTMLCanvasElement {
  const key = `${width} ${height} ${name}`;
  const known = fogs.get(key);

  if (known) return known;

  const context = createCanvas(width, height);
  const from = width * 0.52;

  context.fillStyle = colors.shade;

  for (let y = 0; y < height; y += 1) {
    const edge = from + Math.sin(y / 9) * 5 + Math.sin(y / 23) * 8;

    for (let x = Math.floor(edge); x < width; x += 1) {
      const thick = Math.min(THICKEST, (x - edge) / (width * 0.3));

      if (isDithered(thick, x, y)) context.fillRect(x, y, 1, 1);
    }
  }

  if (fogs.size >= FOGS_KEPT) fogs.delete(fogs.keys().next().value!);
  fogs.set(key, context.canvas);

  return context.canvas;
}

export function drawWeather(
  view: View,
  zones: { before: ZoneName; now: ZoneName },
  { time, happening, strength }: { time: number; happening?: Happening; strength: number },
) {
  const { from, to, amount } = view.mood!;
  const before = OF_ZONES[zones.before];
  const now = OF_ZONES[zones.now];

  // What falls in one place thins out while that of the next one begins.
  if (before && amount < 1) drawFlakes(view, before, time, 1 - amount);
  if (now) drawFlakes(view, now, time, amount);
  if (happening === "storm") drawFlakes(view, DOWN, time, strength);
  if (happening === "moon") drawFlakes(view, GLIMMER, time * 3, strength);

  if (happening === "fog") {
    // It rolls in from the right, and out again.
    const x = Math.round((1 - strength) * view.width * 0.5);
    const canvas = fogOf(view, amount < 1 ? from : to);

    put(view.context, amount < 1 ? { canvas, over: fogOf(view, to), amount } : { canvas }, x, 0);
  }
}
