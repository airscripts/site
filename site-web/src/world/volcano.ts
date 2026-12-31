import { type Brush, isDithered } from "./brush";
import { blend, pack, parse } from "./color";
import { clamp, noise } from "./math";
import { YELLOW } from "./palette";
import type { Place } from "./sky";
import { createCanvas, type Picture, put } from "./stamp";
import type { Easel, Fitting, View } from "./view";

/** Streams of lava: where on the rim they start, how long and wide they are, and how they drift. */
const STREAMS = [
  [-0.45, 0.26, 2.4, -0.5],
  [0.05, 0.44, 3, 0.25],
  [0.55, 0.2, 2, 0.7],
] as const;

/** Each tongue of a flame: its size, how far it rises, and its color. */
const TONGUES = [
  [2.6, 0, "#e8503a"],
  [2, 0.6, "#ff9a2e"],
  [1.3, 0.9, "#ffe25a"],
  [0.6, 1, "#ffffff"],
] as const;

/** What a pixel of the slope shows. Nothing is outside of it. */
const LIT = 1;
const PLAIN = 2;
const DARK = 3;
const MIST = 4;

interface Slope {
  size: string;
  tones: Uint8Array;
}

let known: Slope | undefined;

/** The slope with its ridge and folds. Finding it takes long and depends only on the size, so a sunset
 * only gives it new colors. */
function shapeSlope(wide: number, high: number, unit: number): Uint8Array {
  const size = `${wide} ${high} ${unit}`;

  if (known?.size === size) return known.tones;

  const tones = new Uint8Array(wide * high);
  const rim = 7 * unit;
  const middle = wide / 2;

  for (let y = 0; y < high; y += 1) {
    const t = y / high;
    const half = rim + t ** 1.35 * (wide / 2 - rim) + Math.sin(y / (7 * unit)) * 1.2 * unit;

    const ridge =
      middle +
      Math.sin(((y * 0.11) / unit) * 2) * 3 * unit * (1 - t) -
      t * 9 * unit +
      Math.sin(y / (4.2 * unit)) * 2.2 * unit * t;

    const left = Math.max(0, Math.floor(middle - half));
    const right = Math.min(wide, middle + half);

    for (let x = left; x < right; x += 1) {
      const dither = ((x + y) & 1) * 0.5 + 0.25;

      const fold = Math.sin((x - middle) / (5 * unit + y * 0.12) + Math.sin(y / (9 * unit)) * 0.8);

      const isLit = x > ridge + (dither - 0.5) * 3 * unit;
      const lit = fold > 0.7 + dither * 0.2 ? PLAIN : LIT;
      const dark = fold < -0.65 - dither * 0.2 ? DARK : PLAIN;
      const isMist = isDithered(clamp((t - 0.8) * 5 + 0.5), x, y);

      tones[y * wide + x] = isMist ? MIST : isLit ? lit : dark;
    }
  }

  known = { size, tones };

  return tones;
}

export function paintVolcano({ height, unit, colors, night, narrow }: Easel): HTMLCanvasElement {
  const high = Math.round(height * (narrow ? 0.4 : 0.57));
  const wide = Math.round(high * 2.5);
  const context = createCanvas(wide, high);
  const rim = 7 * unit;
  const middle = wide / 2;

  const [glow, lava, crust] =
    night > 0.5 ? ["#fff3a0", "#ffb52e", "#ff5c9f"] : ["#fff6c9", "#ffd447", "#ff7f6e"];

  const mist = blend(colors.far, colors.low, 0.35);

  const inks = [colors.farLit, colors.far, colors.farDark, mist].map((color) => pack(parse(color)));

  const image = context.createImageData(wide, high);
  const pixels = new Uint32Array(image.data.buffer);

  shapeSlope(wide, high, unit).forEach((tone, pixel) => {
    if (tone > 0) pixels[pixel] = inks[tone - 1]!;
  });

  context.putImageData(image, 0, 0);

  for (const [from, length, size, drift] of STREAMS) {
    for (let y = 0; y < length * high; y += 1) {
      const t = y / (length * high);
      const sway = Math.sin(y / (6 * unit)) * 1.6 * unit;
      const x = middle + from * rim + sway + drift * y * 0.45;
      const thick = Math.max(1, size * unit * (1 - t * 0.7));

      context.fillStyle = crust!;
      context.fillRect(Math.round(x - thick / 2 - 1), y, Math.round(thick) + 2, 1);
      context.fillStyle = t < 0.4 ? glow! : lava!;
      context.fillRect(Math.round(x - thick / 2), y, Math.round(thick) || 1, 1);
    }
  }

  context.fillStyle = colors.farDark;
  context.fillRect(Math.round(middle - rim), 0, Math.round(rim * 2), Math.round(1.6 * unit));
  context.fillStyle = glow!;
  context.fillRect(Math.round(middle - rim * 0.8), 0, Math.round(rim * 1.6), 1);

  return context.canvas;
}

/** A flame around X, Y. */
export function drawFlame(brush: Brush, x: number, y: number, size: number, time: number) {
  for (const [radius, rise, color] of TONGUES) {
    const lick = Math.sin(time * 19 + rise * 9) * 0.5;

    brush.disc(
      Math.round(x + lick * size * 0.4),
      Math.round(y - rise * size),
      Math.max(1, Math.round(radius * size)),
      color,
    );

    brush.dot(
      x + lick * size - radius * size * 0.3,
      y - (radius * 2.1 + rise + lick) * size,
      radius * 0.7 * size,
      radius * 1.6 * size,
    );
  }
}

interface Puff extends Place {
  /** From 0 to 1, when it is gone. */
  life: number;
  size: number;
  speed: number;
}

/** The volcano that smokes, and that can erupt. */
export class Volcano {
  /** From 0, asleep, to 1, erupting. */
  heat = 0;
  puffs: Puff[] = [];
  /** Fire flickers with each usual step, however often the screen is painted. */
  private flicker = 0;

  constructor(private readonly across: Fitting) {}

  crater(view: View, { canvas }: Picture): Place {
    return {
      x: Math.round(view.width * view.choose(this.across)),
      y: view.height - canvas.height,
    };
  }

  draw(view: View, mountain: Picture, moving: boolean) {
    const crater = this.crater(view, mountain);
    const isHot = this.heat > 0.05;

    if (moving && Math.random() < (0.13 + this.heat * 0.75) * view.pace) this.smoke(view, crater);

    this.drawSmoke(view);
    this.flicker += view.pace;

    if (isHot) this.drawGlow(view, crater);

    put(view.context, mountain, Math.round(crater.x - mountain.canvas.width / 2), crater.y);

    if (isHot) this.drawFountain(view, crater);
  }

  private smoke({ unit }: View, { x, y }: Place) {
    this.puffs.push({
      x: x + (Math.random() * 6 - 3) * unit * (1 + this.heat),
      y,
      life: 0,
      size: 0.7 + Math.random() * 0.4 + this.heat * 1.1,
      speed: 1 + this.heat * 1.4,
    });
  }

  private drawSmoke({ brush, unit, colors, pace }: View) {
    for (const puff of this.puffs) {
      puff.life += 0.013 * pace;
      puff.y -= 0.22 * unit * puff.speed * pace;
      puff.x += (0.2 + Math.sin(puff.life * 7) * 0.1) * unit * pace;

      const fade = puff.life > 0.7 ? (1 - puff.life) * 3.3 : 1;
      const radius = Math.round((1.6 + puff.life * 5) * unit * puff.size * fade);

      if (radius < 1) continue;

      brush.disc(Math.round(puff.x), Math.round(puff.y), radius, colors.shade);

      brush.disc(
        Math.round(puff.x + radius * 0.2),
        Math.round(puff.y - radius * 0.22),
        Math.max(1, Math.round(radius * 0.72)),
        colors.cloud,
      );
    }

    this.puffs = this.puffs.filter((puff) => puff.life < 1);
  }

  /** From 0 to 1, another one for each NUMBER and each step. */
  private chance(number: number) {
    return noise(Math.floor(this.flicker) * 11 + number);
  }

  private drawGlow({ brush, unit }: View, { x, y }: Place) {
    brush.faded(0.2 * this.heat, () => {
      brush.disc(x, y, Math.round((24 + this.chance(0) * 2) * unit), "#ffb52e");
      brush.disc(x, y, Math.round((14 + this.chance(1) * 2) * unit), "#fff0a0");
    });
  }

  private drawFountain({ brush, unit }: View, { x, y }: Place) {
    for (let jet = -3; jet <= 3; jet += 1) {
      const strength = this.heat * (1.1 + this.chance(jet + 5) * 0.9);
      const high = (5 - Math.abs(jet)) * unit * strength;

      brush.color = Math.abs(jet) > 1 ? "#ff7a3c" : YELLOW;
      brush.dot(x + jet * 1.6 * unit, y - high + unit, 1.8 * unit, high + unit);
    }
  }
}
