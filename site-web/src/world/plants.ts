import { blend } from "./color";
import { clamp, mix, noise } from "./math";
import type { Layer } from "./palette";
import { createCanvas, type Picture, put } from "./stamp";
import { paintRow, type PaintColumns, type Row, type Strips } from "./strip";
import type { Easel, View } from "./view";

export interface Forest {
  layer: Exclude<Layer, "far">;
  /** How far down the picture it stands, and how high its hills are, as parts of its height. */
  base: number;
  hills: number;
  /** How long a hill is. */
  length: number;
  /** How fast it moves, compared with the ground. */
  speed: number;
  /** The width of one treetop. */
  crown: number;
  seed: number;
}

/** As much of a view as an outline needs. */
export type Outlook = Pick<View, "height" | "unit" | "colors">;

/** One column of a row of hills. */
export interface Hill {
  /** Where it begins, in pixels from the upper edge, and where the land under it does. */
  top: number;
  land: number;
  /** What lies on it, such as snow, and how deep. */
  cover?: { color: string; deep: number };
}

/** Round treetops along a slow curve, in the column AT of the land. */
export function crownsAt({ height, unit }: Outlook, forest: Forest, at: number): Hill {
  const { base, hills, length, crown, seed } = forest;
  const size = crown * unit;
  const slope = at / (length * unit) + seed;
  const wave = Math.sin(slope) + Math.sin(slope * 2.3 + seed) * 0.45;
  const land = height * base - wave * height * hills;
  const nearest = Math.floor(at / size);

  let top = land;

  for (let tree = nearest - 1; tree <= nearest + 1; tree += 1) {
    const center = (tree + 0.5) * size + (noise(tree + seed * 9) - 0.5) * size * 0.5;
    const radius = size * (0.55 + noise(tree + seed * 5) * 0.45);
    const across = (at - center) / radius;

    if (Math.abs(across) < 1) {
      top = Math.min(top, land - Math.sqrt(1 - across * across) * radius * 0.85);
    }
  }

  return { top, land };
}

/** Paints a row of hills, with light on top of each and shade at its foot. HILL_AT gives them their
 * shape. */
export const paintForest =
  (easel: Outlook, { layer }: Forest, hillAt: (at: number) => Hill): PaintColumns =>
  (context, from, to) => {
    const { height, unit, colors } = easel;

    for (let x = from; x < to; x += 1) {
      const { top, land, cover } = hillAt(x);
      const y = Math.round(top);

      context.fillStyle = colors[layer];
      context.fillRect(x, y, 1, height - y);
      context.fillStyle = colors[`${layer}Lit`];

      for (let down = 0; down < 3.4 * unit; down += 1) {
        if (down < 1.6 * unit || (y + down + x) & 1) context.fillRect(x, y + down, 1, 1);
      }

      if (cover && cover.deep >= 1) {
        context.fillStyle = cover.color;
        context.fillRect(x, y, 1, Math.round(cover.deep));
      }

      const low = Math.round(land + 9 * unit);

      context.fillStyle = colors[`${layer}Dark`];
      context.fillRect(x, low, 1, height - low);

      for (let up = 1; up < 3 * unit; up += 1) {
        if ((low + up + x) & 1) context.fillRect(x, low - up, 1, 1);
      }
    }
  };

/** A row of treetops. */
export const forestRow = (forest: Forest): Row => ({
  name: forest.layer,
  speed: forest.speed,
  form: "",
  paint: (easel) => paintForest(easel, forest, (at) => crownsAt(easel, forest, at)),
});

/** The same for a picture that is small, or that keeps nothing. */
export function drawForest(view: View, forest: Forest) {
  paintRow(view, forestRow(forest));
}

/** How far each of the three palms leans. */
const LEANS = [7, -6, 4] as const;

/** Fronds behind and in front of the trunk: their side, their angle, and their length. */
const BEHIND = [
  [-1, 1.15, 0.7],
  [1, 1.2, 0.72],
  [-1, 0.1, 0.8],
  [1, 0.05, 0.8],
] as const;

const IN_FRONT = [
  [-1, 0.78, 1.02],
  [1, 0.7, 1],
  [-1, 0.38, 0.98],
  [1, 0.34, 1.02],
] as const;

export function paintPalm({ unit, colors }: Easel, index: 0 | 1 | 2): HTMLCanvasElement {
  const tall = Math.round((44 + index * 9) * unit);
  const reach = 19 * unit;
  const width = Math.round(reach * 2.6);
  const height = Math.round(tall + reach * 0.8);
  const context = createCanvas(width, height);
  const lean = LEANS[index] * unit;
  const crownX = width / 2;
  const crownY = height - tall;

  const put = (color: string, x: number, y: number, wide = 1, high = 1) => {
    context.fillStyle = color;

    context.fillRect(
      Math.round(x),
      Math.round(y),
      Math.max(1, Math.round(wide)),
      Math.max(1, Math.round(high)),
    );
  };

  const paintTrunk = () => {
    for (let up = 0; up < tall; up += 1) {
      const x = crownX - lean * (1 - up / tall) ** 2;
      const thick = mix(1.6, 3.2, 1 - up / tall) * unit;
      const isRing = up % Math.round(4 * unit) === 0;
      const y = height - up - 1;

      put(isRing ? colors.nearDark : colors.near, x - thick / 2, y, thick);
      put(isRing ? colors.near : colors.nearLit, x + thick / 2 - 1, y);
    }
  };

  /** Each frond rises, bends over, and carries leaflets that lean outwards. */
  const paintFrond = (side: number, angle: number, scale: number, isFront: boolean) => {
    const length = reach * scale;
    const points: [x: number, y: number, t: number][] = [];

    for (let far = 0; far < length; far += 0.5) {
      const t = far / length;
      const fall = t ** 2.2 * length * (0.55 + angle * 0.35);

      points.push([
        crownX + side * Math.cos(angle) * far,
        crownY - Math.sin(angle) * far + fall,
        t,
      ]);
    }

    points.forEach(([x, y, t], point) => {
      if (point % 6) return;

      const leaflet = Math.sin(clamp(t * 0.95 + 0.08) * Math.PI) ** 0.7 * 6.5 * unit;

      for (let step = 0; step < leaflet; step += 1) {
        const isDark = step > leaflet * 0.6 || !isFront;

        put(
          isDark ? colors.nearDark : colors.near,
          x + side * step * 0.55,
          y + step * 0.85,
          unit > 1.3 ? 2 : 1,
        );
      }
    });

    for (const [x, y] of points) {
      put(isFront ? colors.nearLit : colors.near, x, y, 1, Math.max(1, unit * 0.7));
    }
  };

  const paintCoconut = (x: number, y: number) => {
    put(colors.nearDark, crownX + x * unit, crownY + y * unit, 2 * unit, 2 * unit);
    put(colors.woodLit, crownX + x * unit + 1, crownY + y * unit);
  };

  paintTrunk();

  for (const [side, angle, scale] of BEHIND) paintFrond(side, angle, scale, false);
  for (const [side, angle, scale] of IN_FRONT) paintFrond(side, angle, scale, true);

  paintCoconut(-1.5, 1.5);
  paintCoconut(1, 2.2);

  return context.canvas;
}

export function drawPalms(view: View, palms: readonly Picture[]) {
  const { context, width, height, unit, offset } = view;
  const gap = 74 * unit;
  const shift = offset * 0.55;
  const first = Math.floor(shift / gap) - 1;

  for (let index = first; index < first + width / gap + 3; index += 1) {
    const palm = palms[Math.floor(noise(index + 4) * palms.length)]!;
    const x = index * gap + noise(index) * gap * 0.5 - shift;

    put(
      context,
      palm,
      Math.round(x - palm.canvas.width / 2),
      Math.round(height * 0.93 - palm.canvas.height),
    );
  }
}

/** How high the grass stands at a place: small pointed blades of different height, side by side. */
export function grassAt({ unit }: { unit: number }, at: number, tall: number): number {
  const wide = Math.max(3, Math.round(2.6 * unit));
  const blade = Math.floor(at / wide);
  const across = (at - blade * wide + 0.5) / wide;
  const point = 1 - Math.abs(across * 2 - 1);

  return Math.round((0.6 + noise(blade + 3) ** 1.6 * tall * point) * unit);
}

/** Grass in front of the feet, so whoever stands here stands in the meadow and not on it. */
export function drawBlades(view: View, x: number, reach: number, grass = 1) {
  const { context, ground, unit, colors } = view;
  const shift = Math.round(view.offset);

  for (let at = Math.round(x - reach); at < x + reach; at += 1) {
    const high = grassAt(view, at + shift + 31, 4 * grass);

    context.fillStyle = colors.near;
    context.fillRect(at, ground + 2 - high, 1, high + 2);

    if (high > 2 * unit) {
      context.fillStyle = colors.nearLit;
      context.fillRect(at, ground + 2 - high, 1, 1);
    }
  }
}

/** The fronds of a fern on each of its sides: how far they reach, and how high they rise. */
const FRONDS = [
  [6, 5],
  [4, 7],
  [7, 2.4],
] as const;

function drawFern({ brush, unit, colors, ground }: View, x: number) {
  for (const side of [-1, 1]) {
    for (const [reach, rise] of FRONDS) {
      for (let step = 0; step < reach * unit; step += 1) {
        const t = step / (reach * unit);

        brush.color = t > 0.5 ? colors.nearLit : colors.near;
        brush.dot(x + side * step, ground - Math.sin(t * 2.3) * rise * unit, 1, 1 + (step % 2));
      }
    }
  }
}

const KNUCKLES = [
  [-1, -1],
  [-1, 1],
  [8.4, -1],
  [8.4, 1],
] as const;

function drawBone({ brush, unit, colors }: View, x: number, y: number) {
  brush.color = blend(colors.ground, "#ffe3ee", 0.5);
  brush.dot(x, y, 9 * unit, 1.4 * unit);

  for (const [across, down] of KNUCKLES) {
    brush.dot(x + across * unit, y + down * unit, 2 * unit, 1.6 * unit);
  }
}

function drawAmmonite({ brush, unit, colors }: View, x: number, y: number) {
  const radius = 3.4 * unit;

  brush.color = blend(colors.ground, "#ffb52e", 0.5);

  for (let angle = 0; angle < 15; angle += 0.22) {
    const far = radius * (1 - angle / 17);

    brush.dot(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
  }
}

/** How far a small stone in the ground can reach, in units. */
const STONE = 3;

/** The grass of the meadow, and small stones below. */
const turfRow = ({ ground, unit }: View, grass: number): Row => ({
  name: "turf",
  speed: 1,
  form: String(grass),
  overlap: Math.ceil(STONE * unit),
  band: [0.75, 1],

  paint:
    ({ colors }) =>
    (context, from, to) => {
      const turf = blend(colors.near, colors.ground, 0.25);
      const tip = blend(colors.nearLit, colors.near, 0.35);

      for (let at = from; at < to; at += 1) {
        const high = grassAt({ unit }, at, 5 * grass);

        context.fillStyle = turf;
        context.fillRect(at, ground - high, 1, high + Math.round(2.4 * unit));
        context.fillStyle = tip;
        context.fillRect(at, ground - high, 1, 1);

        if (noise(at * 11) > 0.93) {
          const down = Math.round((4 + noise(at * 5) * 9) * unit * 0.7);

          context.fillStyle = colors.near;
          context.fillRect(at, ground + down, 1 + Math.round(noise(at) * 2 * unit), 1);
        }
      }
    },
});

/** The meadow, with ferns above and, unless it is BARE, old bones below for who looks closely. */
export function drawMeadow(view: View, strips: Strips, bare: boolean, grass = 1) {
  const { context, width, height, unit, colors, ground, offset, mood } = view;
  const deep = height - ground;
  const shift = Math.round(offset);

  context.fillStyle = colors.ground;
  context.fillRect(0, ground, width, deep);
  context.fillStyle = blend(colors.ground, "#120726", 0.55);
  context.fillRect(0, ground + Math.round(deep * 0.5), width, deep);

  const turf = turfRow(view, grass);

  // On the way from one land to the next it grows or shrinks in every picture.
  if (mood && mood.amount < 1) paintRow(view, turf);
  else strips.draw(view, turf);

  const gap = 30 * unit;
  const first = Math.floor(shift / gap) - 1;
  const buried = ground + Math.round(deep * 0.55);

  for (let index = first; index < first + width / gap + 3; index += 1) {
    const x = Math.round(index * gap + noise(index + 50) * gap * 0.7 - shift);
    const kind = noise(index + 11);

    if (kind < 0.42 && grass > 0.6) drawFern(view, x);
    else if (!bare && kind > 0.86) drawBone(view, x, buried);
    else if (!bare && kind > 0.76) drawAmmonite(view, x, buried);
  }
}
