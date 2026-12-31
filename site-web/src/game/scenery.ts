import { pack, parse } from "../world/color";
import { noise } from "../world/math";
import { oval, polygon, type Shape, tube } from "../world/shapes";
import { createCanvas, type Picture, put } from "../world/stamp";
import { paintRow, type Row, type Strips } from "../world/strip";
import type { Shade, View } from "../world/view";
import { METER } from "./pace";
import { type Road, zoneAt, type ZoneName } from "./zones";

/** What stands between the hills moves this fast, compared with the ground. */
const SPEED = 0.55;

/** The stage of a thing: it stands in the middle of the lower edge. */
const WIDE = 60;
const HIGH = 72;
const X = WIDE / 2;

const pillar = (points: readonly (readonly [number, number, number])[]) =>
  tube(points.map(([x, up, radius]) => [X + x, HIGH - up, radius] as const));

const spike = (x: number, wide: number, high: number, lean: number) =>
  polygon([
    [X + x - wide, HIGH],
    [X + x + lean - wide * 0.7, HIGH - high * 0.75],
    [X + x + lean, HIGH - high],
    [X + x + lean + wide * 0.7, HIGH - high * 0.7],
    [X + x + wide, HIGH],
  ]);

const tier = (up: number, half: number, high: number) =>
  polygon([
    [X - half, HIGH - up],
    [X, HIGH - up - high],
    [X + half, HIGH - up],
  ]);

/** So many of each that a row of them never looks copied: as KINDS says. */
const SHAPES: Record<ZoneName, readonly (readonly Shape[])[]> = {
  meadow: [],

  jungle: [44, 56, 66].map((high, index) => [
    pillar([
      [0, 0, 4],
      [2 - index * 2, high * 0.5, 2.6],
      [0, high - 10, 2.4],
    ]),
    oval(X, HIGH - high + 6, 20 - index, 7),
    oval(X - 9 + index * 5, HIGH - high + 13, 13, 5),
    oval(X + 10 - index * 3, HIGH - high + 1, 11, 5),
  ]),

  desert: [
    [
      pillar([
        [0, 0, 4],
        [0, 42, 3.6],
      ]),
      pillar([
        [0, 16, 2.4],
        [-10, 18, 2.4],
        [-10, 30, 2.2],
      ]),
      pillar([
        [0, 22, 2.4],
        [10, 24, 2.4],
        [10, 38, 2.2],
      ]),
    ],
    [
      polygon([
        [X - 24, HIGH],
        [X - 18, HIGH - 30],
        [X + 12, HIGH - 32],
        [X + 22, HIGH],
      ]),
    ],
    [
      pillar([
        [-8, 0, 3],
        [-14, 26, 2.6],
        [2, 44, 2],
        [16, 34, 1],
      ]),
      pillar([
        [6, 0, 2.6],
        [2, 20, 2.2],
        [16, 30, 1],
      ]),
    ],
  ],

  pass: [0, 1, 2].map((index) => [
    pillar([
      [0, 0, 2.6],
      [0, 12, 2.4],
    ]),
    tier(8, 15 - index, 20),
    tier(20 + index * 2, 12 - index, 18),
    tier(32 + index * 4, 9 - index, 18 + index * 2),
  ]),

  cave: [
    [spike(-8, 6, 34, -5), spike(8, 5, 26, 6), spike(0, 7, 52, 1)],
    [spike(-10, 5, 22, -7), spike(4, 7, 40, 5)],
    [spike(0, 6, 58, -4), spike(11, 5, 30, 5), spike(-11, 4, 20, -4)],
  ],

  fields: [
    [spike(0, 16, 46, 8), spike(-14, 9, 24, -4)],
    [
      pillar([
        [0, 0, 3.4],
        [3, 22, 2.4],
        [-6, 44, 1],
      ]),
      pillar([
        [3, 20, 1.8],
        [14, 38, 0.8],
      ]),
      pillar([
        [1, 12, 1.6],
        [-13, 26, 0.8],
      ]),
    ],
    [spike(-4, 12, 60, -8), spike(14, 9, 34, 7)],
  ],

  beyond: [40, 52, 64].map((high, index) => [
    pillar([
      [0, 0, 4],
      [index * 3 - 3, high * 0.5, 2.8],
      [0, high - 6, 3],
    ]),
    polygon([
      [X - 20 + index * 3, HIGH - high + 8],
      [X - 12, HIGH - high - 2],
      [X, HIGH - high - 6],
      [X + 12, HIGH - high - 2],
      [X + 20 - index * 3, HIGH - high + 8],
    ]),
  ]),
};

interface Form {
  width: number;
  height: number;
  /** Nothing, or the number of a tone from 1: lit, plain, dark. */
  tones: Uint8Array;
}

/** SHAPES in three tones, with the light on the right as on the palms. */
function formOf(shapes: readonly Shape[], unit: number): Form {
  const width = Math.round(WIDE * unit);
  const height = Math.round(HIGH * unit);
  const inside = new Uint8Array(width * height);
  const tones = new Uint8Array(width * height);

  for (let pixel = 0; pixel < inside.length; pixel += 1) {
    const x = ((pixel % width) + 0.5) / unit;
    const y = (Math.floor(pixel / width) + 0.5) / unit;

    inside[pixel] = Number(shapes.some((shape) => shape.contains(x, y)));
  }

  const isInside = (x: number, y: number) =>
    x >= 0 && x < width && y >= 0 && inside[y * width + x] === 1;

  const right = Math.round(1.6 * unit);
  const up = Math.round(0.8 * unit);
  const left = Math.round(2.4 * unit);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!isInside(x, y)) continue;

      tones[y * width + x] = !isInside(x + right, y - up) ? 1 : !isInside(x - left, y) ? 3 : 2;
    }
  }

  return { width, height, tones };
}

function paint({ width, height, tones }: Form, { colors }: Shade): HTMLCanvasElement {
  const context = createCanvas(width, height);
  const image = context.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const inks = [
    0,
    ...[colors.nearLit, colors.near, colors.nearDark].map((ink) => pack(parse(ink))),
  ];

  tones.forEach((tone, pixel) => (pixels[pixel] = inks[tone]!));
  context.putImageData(image, 0, 0);

  return context.canvas;
}

const KINDS = 3;

/** Two places in two lights, and as many again for the next change. */
const KEPT = KINDS * 8;

const nameOf = (zone: ZoneName, kind: number, { name }: Shade) => `${zone} ${kind} ${name}`;

/** Draws what stands along the way. Each thing belongs to the place it came into sight in, so a new
 * place comes in from the right. */
export class Scenery {
  private readonly pictures = new Map<string, HTMLCanvasElement>();

  /** Finding the shapes takes long and depends only on the size, so new colors come quickly. */
  private readonly forms = new Map<string, Form>();
  private unit = 0;

  /** Where nothing moves by, all of them belong to the place STILL. */
  draw(view: View, scale: number, palms: () => readonly Picture[], still?: ZoneName, road?: Road) {
    const { context, width, height, unit, offset } = view;

    this.fit(unit);

    const gap = 74 * unit;
    const shift = offset * SPEED;
    const first = Math.floor(shift / gap) - 1;

    for (let index = first; index < first + width / gap + 3; index += 1) {
      const came = Math.max(0, (index * gap - width) / SPEED / scale / METER);
      const name = still ?? zoneAt(came, road).name;
      const kind = Math.floor(noise(index + 4) * KINDS);
      const picture = name === "meadow" ? palms()[kind]! : this.picture(name, kind, view);
      const x = index * gap + noise(index) * gap * 0.5 - shift;

      put(
        context,
        picture,
        Math.round(x - picture.canvas.width / 2),
        Math.round(height * 0.93 - picture.canvas.height),
      );
    }
  }

  /** Paints one thing that will be seen in the next light, and tells whether there was one. What
   * stands in either place is seen in both lights while one turns into the other. */
  prepare(view: View, zones: readonly ZoneName[], lights: readonly Shade[]): boolean {
    this.fit(view.unit);

    for (const zone of zones.filter((name) => name !== "meadow")) {
      for (const shade of lights) {
        for (let kind = 0; kind < KINDS; kind += 1) {
          if (this.pictures.has(nameOf(zone, kind, shade))) continue;

          this.paint(zone, kind, shade);

          return true;
        }
      }
    }

    return false;
  }

  private fit(unit: number) {
    if (unit === this.unit) return;

    this.unit = unit;
    this.forms.clear();
    this.pictures.clear();
  }

  private picture(zone: ZoneName, kind: number, { mood }: View): Picture {
    const { from, to, amount } = mood!;

    if (amount === 1) return { canvas: this.paint(zone, kind, to) };

    return { canvas: this.paint(zone, kind, from), over: this.paint(zone, kind, to), amount };
  }

  private paint(zone: ZoneName, kind: number, shade: Shade): HTMLCanvasElement {
    const name = nameOf(zone, kind, shade);
    const known = this.pictures.get(name);

    if (known) {
      this.pictures.delete(name);
      this.pictures.set(name, known);

      return known;
    }

    const shape = `${zone} ${kind}`;
    const form = this.forms.get(shape) ?? formOf(SHAPES[zone][kind]!, this.unit);
    const made = paint(form, shade);

    this.forms.set(shape, form);
    this.pictures.set(name, made);
    if (this.pictures.size > KEPT) this.pictures.delete(this.pictures.keys().next().value!);

    return made;
  }
}

/** The rock above a cave, with teeth of stone. */
export function drawRoof(view: View, strips: Strips, roof: number) {
  if (roof <= 0) return;

  for (const rock of ROCKS) {
    // It comes down and goes up again in every picture.
    if (roof < 1) paintRow(view, roofRow(rock, roof));
    else strips.draw(view, roofRow(rock, roof));
  }
}

const ROCKS = [
  { layer: "wood", speed: 0.2, deep: 0.2, seed: 3 },
  { layer: "near", speed: 0.45, deep: 0.12, seed: 8 },
] as const;

const roofRow = ({ layer, speed, deep, seed }: (typeof ROCKS)[number], roof: number): Row => ({
  name: `roof ${layer}`,
  band: [0, 0.6],
  speed,
  form: "",

  paint:
    ({ height, unit, colors }) =>
    (context, from, to) => {
      const size = 15 * unit;

      for (let at = from; at < to; at += 1) {
        const tooth = Math.floor(at / size);
        const across = Math.abs(((at / size) % 1) * 2 - 1);
        const long = noise(tooth + seed) ** 2 * height * 0.2 * Math.max(0, 1 - across * 1.6);
        const base = height * deep * (0.8 + Math.sin(at / (40 * unit) + seed) * 0.2);
        const low = Math.round((base + long) * roof - (1 - roof) * 4);

        if (low <= 0) continue;

        context.fillStyle = colors[layer];
        context.fillRect(at, 0, 1, low);
        context.fillStyle = colors[`${layer}Lit`];
        context.fillRect(at, low - 1, 1, Math.max(1, Math.round(unit)));
      }
    },
});
