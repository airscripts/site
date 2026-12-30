import { type Colors, DAWN, mixTones, NIGHT, type Tones, withSides } from "../world/palette";
import type { ZoneName } from "./zones";
import { LAP, zoneAt, ZONES } from "./zones";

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

/** The meters that one place takes to turn into the next, and in how many steps. */
const TURN = 70;
const STEPS = 14;

export interface Mood extends Omit<Look, "tones" | "dark"> {
  key: string;
  colors: Colors;
  /** From 0, day, to 1, night. */
  night: number;
  toNight: boolean;
}

let known: Mood | undefined;

/** How the land looks after so many METERS, in a run that began at night or not. */
export function moodAt(meters: number, isNight: boolean): Mood {
  const into = meters % LAP;
  const zone = zoneAt(meters);
  const index = ZONES.indexOf(zone);
  const isFirst = index === 0 && meters < LAP;
  const before = ZONES[(index + ZONES.length - 1) % ZONES.length]!;
  const part = isFirst ? 1 : Math.min(1, (into - zone.from) / TURN);
  const amount = Math.round(part * STEPS) / STEPS;
  const key = `${zone.name} ${isNight} ${amount}`;

  if (known?.key === key) return known;

  const from = look(before.name, isNight);
  const to = look(zone.name, isNight);
  const mix = (name: "trees" | "grass" | "sky" | "roof") =>
    from[name] + (to[name] - from[name]) * amount;

  const night = Number(from.dark) + (Number(to.dark) - Number(from.dark)) * amount;

  known = {
    key,
    night,
    toNight: to.dark,
    colors: withSides(mixTones(from.tones, to.tones, amount), night > 0.5),
    trees: mix("trees"),
    grass: mix("grass"),
    sky: mix("sky"),
    roof: mix("roof"),
  };

  return known;
}
