import { blend } from "../world/color";
import { clamp, mix, noise } from "../world/math";
import { crownsAt, type Forest, type Hill, type Outlook, paintForest } from "../world/plants";
import type { Row as Strip } from "../world/strip";
import type { View } from "../world/view";
import { METER } from "./pace";
import { ENDLESS, lapAt, type Road, zoneAt, type ZoneName } from "./zones";

/** How high a land rises over its row, at a place AT along it. Both are in units, so it has the same
 * shape on every screen. Each row has a SEED of its own. */
type Rise = (at: number, seed: number) => number;

const smooth = (part: number) => part * part * (3 - 2 * part);

/** The highest of what stands in cells so WIDE, which may reach into the cells beside its own. */
const highest =
  (wide: number, one: (away: number, chance: number, other: number) => number): Rise =>
  (at, seed) => {
    const cell = Math.floor(at / wide);

    let rise = 0;

    for (let index = cell - 1; index <= cell + 1; index += 1) {
      const middle = (index + 0.5 + (noise(index + seed * 7) - 0.5) * 0.5) * wide;

      rise = Math.max(rise, one(at - middle, noise(index + seed * 3), noise(index + seed * 13)));
    }

    return rise;
  };

/** Table mountains: steep, flat on top, and with one step on the way. */
const mesas = highest(78, (away, chance, other) => {
  if (chance < 0.25) return 0;

  const half = 15 + other * 16;
  const high = 20 + chance * 26;
  const outside = Math.abs(away) - half;

  if (outside <= 0) return high;

  return Math.max(high - outside * 3.4, Math.min(high * 0.45, high * 0.45 - (outside - 13) * 2.6));
});

/** Dunes: a long way up with the wind, and a short one down. */
const dunes =
  (wide: number, high: number): Rise =>
  (at, seed) => {
    const place = at / wide + seed * 0.37;
    const part = place - Math.floor(place);
    const tall = high * (0.55 + noise(Math.floor(place) + seed) * 0.45);

    return tall * smooth(part < 0.72 ? part / 0.72 : (1 - part) / 0.28);
  };

/** Mountains with sharp tops and broken sides. */
const peaks = (wide: number, low: number, high: number): Rise => {
  const sides = highest(wide, (away, chance, other) => {
    const tall = low + chance * (high - low);
    const steep = away < 0 ? 1.15 + other * 0.5 : 1.65 - other * 0.5;

    return tall - Math.abs(away) * steep;
  });

  return (at, seed) => Math.max(0, sides(at, seed) - noise(Math.floor(at / 3) + seed) * 3);
};

/** Pillars that hold the rock above, and teeth of stone between them. */
const pillars = highest(46, (away, chance, other) => {
  const far = Math.abs(away);

  if (chance > 0.6) return far < 4 + other * 3 ? 900 : 46 * Math.exp((4 + other * 3 - far) / 3.2);

  return (18 + chance * 50) * (1 - far / (6 + other * 6));
});

/** Basalt: columns side by side, broken off at different heights. */
const basalt =
  (wide: number, high: number): Rise =>
  (at, seed) => {
    const column = Math.floor(at / wide);
    const wave = (Math.sin(column * 0.31 + seed) + Math.sin(column * 0.13 + seed * 2)) / 2;

    return Math.round((high * (0.55 + wave * 0.4) + noise(column + seed) * high * 0.4) / 3) * 3;
  };

/** Torn rocks that lean with the wind of the volcano. */
const shards = highest(34, (away, chance, other) => {
  const tall = 12 + chance * 34;

  return away < 0 ? tall + away * (3 + other * 2) : tall - away * (0.9 + other * 0.5);
});

/** Domes as round as the caps of the mushrooms before them. */
const domes = highest(64, (away, chance, other) => {
  const radius = 24 + chance * 20;
  const part = away / radius;

  return Math.abs(part) < 1 ? Math.sqrt(1 - part * part) * (14 + other * 24) : 0;
});

type Row = Forest["layer"];

/** What rises in each row of a land. Where nothing is given, treetops stand as on the pages. */
const RISES: Record<ZoneName, Partial<Record<Row, Rise>>> = {
  meadow: {},
  jungle: {},
  desert: { hill: mesas, wood: dunes(66, 15), near: dunes(48, 7) },
  pass: { hill: peaks(52, 26, 64), wood: peaks(40, 8, 30), near: dunes(58, 6) },
  cave: { hill: pillars, wood: peaks(24, 2, 20), near: basalt(9, 5) },
  fields: { hill: shards, wood: basalt(6, 22), near: basalt(5, 7) },
  beyond: { hill: domes },
};

/** The jungle is made of larger trees, one row over the other. */
const GIANTS: Record<Row, { crown: number; rise: number }> = {
  hill: { crown: 25, rise: 20 },
  wood: { crown: 18, rise: 6 },
  near: { crown: 12, rise: 0 },
};

/** Snow lies this far down from a top, in units, and only on what is higher than the first number. */
const SNOW: Record<Row, readonly [from: number, most: number]> = {
  hill: [22, 26],
  wood: [10, 12],
  near: [-1, 2.4],
};

/** One land turns into the next over so many units of its row. */
const EDGE = 26;

/** The outline of a row of ZONE at a point of its own way. */
export const zoneHill = (view: Outlook, zone: ZoneName, forest: Forest, at: number): Hill => {
  const { height, unit, colors } = view;
  const { layer, base, seed } = forest;

  if (zone === "jungle") {
    const { crown, rise } = GIANTS[layer];
    const { top, land } = crownsAt(view, { ...forest, crown }, at);

    return { top: top - rise * unit, land };
  }

  const riseAt = RISES[zone][layer];

  if (!riseAt) return crownsAt(view, forest, at);

  const land = height * base;
  const rise = riseAt(at / unit, seed);
  const hill: Hill = { top: land - rise * unit, land };

  if (zone === "pass") {
    const [from, most] = SNOW[layer];
    const deep = clamp(rise - from, 0, most) + (rise > from ? noise(Math.floor(at / 2)) * 3 : 0);

    hill.cover = { color: blend(colors[`${layer}Lit`], "#ffffff", 0.65), deep: deep * unit };
  }

  // The lava behind them shines on the edges.
  if (zone === "fields" && layer === "wood") {
    hill.cover = { color: "#ff7a3c", deep: Math.max(1, 0.9 * unit) };
  }

  return hill;
};

/** Tells in which land something stands that came into sight on the right, as the plants do. */
export class Border {
  constructor(
    private readonly view: Pick<View, "width" | "unit">,
    private readonly scale: number,
    private readonly speed: number,
    private readonly road: Road,
    private readonly still?: ZoneName,
  ) {}

  /** The land of the column AT, the one before it, and how far one has turned into the other. */
  at(at: number): { zone: ZoneName; before: ZoneName; amount: number } {
    const { view, scale, speed, road, still } = this;

    if (still) return { zone: still, before: still, amount: 1 };

    const { zones, lap } = road;
    const came = Math.max(0, (at - view.width) / speed / scale / METER);
    const { name, from } = zoneAt(came, road);
    const turns = lapAt(came, road);

    // The road of the story never begins again, so its one turn has no length.
    const start = turns > 0 ? turns * lap : 0;
    const into = ((came - start - from) * METER * scale * speed) / view.unit;
    const index = zones.findIndex((zone) => zone.name === name);
    const isFirst = index === 0 && came < lap;
    const before = zones[(index + zones.length - 1) % zones.length]!.name;

    return { zone: name, before, amount: isFirst ? 1 : clamp(into / EDGE, 0, 1) };
  }
}

/** What decides which land stands where. The story learns only on the way where the next one begins. */
const formOf = (scale: number, { zones }: Road, still?: ZoneName) =>
  `${scale} ${still ?? ""} ${zones.map(({ name, from }) => name + from).join()}`;

/** One of the rows of hills. Each land has a skyline of its own, which comes in from the right.
 * Where nothing moves by, all of it belongs to the land STILL. */
export const hillsRow = (
  forest: Forest,
  scale: number,
  road: Road = ENDLESS,
  still?: ZoneName,
): Strip => ({
  name: forest.layer,
  speed: forest.speed,
  form: formOf(scale, road, still),

  paint: (easel) => {
    const border = new Border(easel, scale, forest.speed, road, still);

    return paintForest(easel, forest, (at) => {
      const { zone, before, amount } = border.at(at);
      const hill = zoneHill(easel, zone, forest, at);

      if (amount === 1) return hill;

      const last = zoneHill(easel, before, forest, at);
      const part = smooth(amount);

      // A pillar that reaches the roof would become a wall on the way.
      const least = easel.height * 0.3;

      return {
        ...hill,
        top: mix(Math.max(least, last.top), Math.max(least, hill.top), part),
        land: mix(last.land, hill.land, part),
      };
    });
  },
});

/** How fast the leaves above move, compared with the ground. */
const CANOPY = 0.45;

/** The leaves of the giants above, with vines. */
export const canopyRow = (scale: number, road: Road = ENDLESS, still?: ZoneName): Strip => ({
  name: "canopy",
  speed: CANOPY,
  // The longest vine hangs from the lowest leaves.
  band: [0, 0.6],
  form: formOf(scale, road, still),

  paint: (easel) => (context, from, to) => {
    const { height, unit, colors } = easel;
    const border = new Border(easel, scale, CANOPY, road, still);
    const strand = 27 * unit;

    for (let at = from; at < to; at += 1) {
      const { zone, before, amount } = border.at(at);
      const part = zone === "jungle" ? amount : before === "jungle" ? 1 - amount : 0;

      if (part <= 0) continue;

      const leaves =
        Math.abs(Math.sin(at / (7 * unit))) * 5 + Math.abs(Math.sin(at / (17 * unit))) * 8;
      const low = Math.round((height * 0.03 + leaves * unit) * smooth(part));

      context.fillStyle = colors.near;
      context.fillRect(at, 0, 1, low);
      context.fillStyle = colors.nearLit;
      context.fillRect(at, low - Math.round(unit), 1, Math.max(1, Math.round(unit)));

      const index = Math.floor(at / strand);
      const middle = Math.round((index + 0.2 + noise(index + 5) * 0.6) * strand);

      if (part < 1 || noise(index + 21) < 0.62 || Math.abs(at - middle) > 1.5 * unit) continue;

      const long = height * (0.1 + noise(index + 9) * 0.2);
      const isStem = Math.abs(at - middle) < 0.5 * unit;

      context.fillStyle = isStem ? colors.near : colors.nearLit;

      if (isStem) context.fillRect(at, 0, 1, Math.round(low + long));
      else {
        for (let down = low; down < low + long; down += Math.round(7 * unit)) {
          const y = at < middle ? down : down + Math.round(3.5 * unit);

          context.fillRect(at, y, 1, Math.round(2 * unit));
        }
      }
    }
  },
});

/** Pieces of land that hang in the sky of Beyond, each with grass on top and roots below. */
export function drawIslands(
  view: View,
  scale: number,
  time: number,
  road: Road = ENDLESS,
  still?: ZoneName,
) {
  const { context, width, height, unit, colors, offset } = view;
  const speed = 0.1;
  const shift = Math.round(offset * speed);
  const border = new Border(view, scale, speed, road, still);
  const gap = 88 * unit;
  const first = Math.floor(shift / gap) - 1;

  for (let index = first; index < first + width / gap + 3; index += 1) {
    const middle = Math.round((index + 0.5 + (noise(index + 2) - 0.5) * 0.5) * gap);
    const half = Math.round((13 + noise(index + 6) * 15) * unit);

    // A few are a sight, and many would hide it.
    if (noise(index + 27) < 0.35 || border.at(middle - half).zone !== "beyond") continue;

    const floating = Math.sin(time * 0.5 + index * 2) * 1.6 * unit;
    const y = Math.round(height * (0.3 + noise(index + 15) * 0.26) + floating);

    for (let away = -half; away <= half; away += 1) {
      const x = middle + away - shift;
      const part = 1 - Math.abs(away) / half;
      const top = y - Math.round(Math.sqrt(part) * 4 * unit);
      const jag = 0.7 + noise(Math.floor(away / (2 * unit)) + index * 31) * 0.6;
      const deep = Math.round((part ** 0.9 * half * 1.05 + unit) * jag);

      context.fillStyle = colors.wood;
      context.fillRect(x, y, 1, deep);
      context.fillStyle = colors.woodDark;
      context.fillRect(x, y + Math.round(deep * 0.55), 1, Math.round(deep * 0.45));
      context.fillStyle = colors.hill;
      context.fillRect(x, top, 1, y - top + Math.round(1.5 * unit));
      context.fillStyle = colors.hillLit;
      context.fillRect(x, top, 1, Math.max(1, Math.round(1.2 * unit)));
    }
  }
}
