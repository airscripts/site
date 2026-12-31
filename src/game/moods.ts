import { DAWN, mixColors, NIGHT, type Tones, withSides } from "../world/palette";
import type { Mood as Light, Shade } from "../world/view";
import type { ZoneName } from "./zones";
import { ENDLESS, type Road, zoneAt } from "./zones";

/** What makes a place look like itself. */
interface Look {
  tones: Tones;
  /** Whether the moon stands above it. */
  dark: boolean;
  trees: number;
  grass: number;
  sky: number;
  /** How far the rock hangs down from above, from 0 to 1. */
  roof: number;
}

const LOOKS: Record<Exclude<ZoneName, "meadow">, Look> = {
  jungle: {
    dark: false,
    trees: 1.25,
    grass: 1.3,
    sky: 1,
    roof: 0,
    tones: {
      top: "#2f8fa3",
      mid: "#7fcfae",
      low: "#f4f0a4",
      far: "#5fae95",
      hill: "#3b9a72",
      wood: "#257458",
      near: "#134a43",
      ground: "#0d2a2e",
      cloud: "#f2fff5",
      shade: "#bfe9d6",
      sun: "#fff6c9",
    },
  },
  desert: {
    dark: false,
    trees: 0,
    grass: 0.25,
    sky: 1,
    roof: 0,
    tones: {
      top: "#ff8a5c",
      mid: "#ffba75",
      low: "#fff0b8",
      far: "#e58a5f",
      hill: "#e07a45",
      wood: "#bd5a36",
      near: "#85402f",
      ground: "#3d1f28",
      cloud: "#fff3e0",
      shade: "#ffd2a6",
      sun: "#fffbe6",
    },
  },
  pass: {
    dark: true,
    trees: 0.35,
    grass: 0.4,
    sky: 1,
    roof: 0,
    tones: {
      top: "#0b1440",
      mid: "#26509a",
      low: "#8ad3ee",
      far: "#5277bd",
      hill: "#8fb4e6",
      wood: "#5b84c8",
      near: "#2f4f96",
      ground: "#152458",
      cloud: "#c4e2ff",
      shade: "#7da6dc",
      sun: "#ffffff",
    },
  },
  cave: {
    dark: true,
    trees: 0,
    grass: 0.15,
    sky: 0,
    roof: 1,
    tones: {
      top: "#070412",
      mid: "#150c30",
      low: "#2f1b66",
      far: "#2a1a5e",
      hill: "#3a2380",
      wood: "#2a1866",
      near: "#1f1150",
      ground: "#090418",
      cloud: "#3d2a7a",
      shade: "#2a1a5e",
      sun: "#ffffff",
    },
  },
  fields: {
    dark: true,
    trees: 0,
    grass: 0,
    sky: 1,
    roof: 0,
    tones: {
      top: "#1c0714",
      mid: "#701c26",
      low: "#ff7a3c",
      far: "#5e1f30",
      hill: "#571a26",
      wood: "#3c101c",
      near: "#270812",
      ground: "#150409",
      cloud: "#8a3038",
      shade: "#5a1c28",
      sun: "#ffd98a",
    },
  },
  beyond: {
    dark: true,
    trees: 1,
    grass: 1,
    sky: 1,
    roof: 0,
    tones: {
      top: "#05030f",
      mid: "#2a1668",
      low: "#c94fb0",
      far: "#6a4fd0",
      hill: "#1fa39a",
      wood: "#177078",
      near: "#123f5c",
      ground: "#0a1434",
      cloud: "#7feadb",
      shade: "#3a9aa8",
      sun: "#ffffff",
    },
  },
};

const look = (zone: ZoneName, isNight: boolean): Look =>
  zone === "meadow"
    ? { tones: isNight ? NIGHT : DAWN, dark: isNight, trees: 1, grass: 1, sky: 1, roof: 0 }
    : LOOKS[zone];

/** The meters that one place takes to turn into the next. */
const TURN = 70;

/** So many meters before that, the pictures of the next place begin to be painted. */
const SOON = 130;

interface Mood extends Light, Omit<Look, "tones" | "dark"> {
  /** From 0, day, to 1, night. */
  night: number;
  toNight: boolean;
  /** The place that Pyro came from. */
  before: ZoneName;
}

const shades = new Map<string, Shade>();

/** The light of a place, which stays the same however often one comes back. */
function shadeOf(zone: ZoneName, isNight: boolean): Shade {
  const name = zone === "meadow" ? `${zone} ${isNight}` : zone;
  const known = shades.get(name);

  if (known) return known;

  const { tones, dark } = look(zone, isNight);
  const shade = { name, colors: withSides(tones, dark), night: Number(dark) };

  shades.set(name, shade);

  return shade;
}

let known: { key: string; mood: Mood } | undefined;

/** How the land looks after so many METERS, in a run that began at night or not. */
export function moodAt(meters: number, isNight: boolean, road: Road = ENDLESS): Mood {
  const { zones, lap } = road;
  const into = meters % lap;
  const zone = zoneAt(meters, road);
  const index = zones.indexOf(zone);
  const isFirst = index === 0 && meters < lap;
  const before = zones[(index + zones.length - 1) % zones.length]!;
  const amount = isFirst ? 1 : Math.min(1, (into - zone.from) / TURN);
  const key = `${zone.name} ${isNight} ${amount}`;

  if (known?.key === key) return known.mood;

  const one = look(before.name, isNight);
  const other = look(zone.name, isNight);
  const from = shadeOf(before.name, isNight);
  const to = shadeOf(zone.name, isNight);

  const mix = (name: "trees" | "grass" | "sky" | "roof") =>
    one[name] + (other[name] - one[name]) * amount;

  const mood = {
    from,
    to,
    amount,
    colors: mixColors(from.colors, to.colors, amount),
    night: from.night + (to.night - from.night) * amount,
    toNight: other.dark,
    before: before.name,
    trees: mix("trees"),
    grass: mix("grass"),
    sky: mix("sky"),
    roof: mix("roof"),
  };

  known = { key, mood };

  return mood;
}

interface Spot {
  zone: ZoneName;
  shade: Shade;
}

/** The place that begins soon and the one before it, so that both can be painted ahead of time. */
export function nextAt(
  meters: number,
  isNight: boolean,
  road: Road = ENDLESS,
): (Spot & { now: Spot }) | undefined {
  const [now, next] = [meters, meters + SOON].map((at): Spot => {
    const zone = zoneAt(at, road).name;

    return { zone, shade: shadeOf(zone, isNight) };
  });

  return now!.zone === next!.zone ? undefined : { ...next!, now: now! };
}
