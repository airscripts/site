import { mix } from "../math";
import { type Color, pack, parse, tint } from "../color";

/** Each material: lit edge, light, base, shade, deep shade, and the line around it. */
const SKINS = {
  pink: ["#ffd2b0", "#ff83ae", "#fa5595", "#d23683", "#96246f", "#47134f"],
  cream: ["#fffbe8", "#ffecd2", "#ffd3bf", "#f3a0ab", "#bf638b", "#47134f"],
  violet: ["#d3a6ee", "#8353c6", "#5f36a4", "#452585", "#301866", "#1c0c42"],
  gold: ["#fffcd8", "#ffe57e", "#ffc93c", "#f7952f", "#c95738", "#47134f"],
  horn: ["#ffffff", "#fff3e0", "#ead3d4", "#b597b6", "#7b5f91", "#2a1350"],
  eye: ["#ffffff", "#ffe25a", "#ffb02c", "#d9651f", "#5b1f35", "#160830"],
  mouth: ["#ff9db0", "#e8607f", "#b83a62", "#83244e", "#5a173f", "#3a0d30"],
  shell: ["#ffffff", "#fff6ee", "#ffe6df", "#eebccb", "#b983ad", "#4b2263"],
} as const;

export type Skin = keyof typeof SKINS;

type Tones = readonly [string, string, string, string, string, string];

/** What an animal wears: only what differs from Pyro. */
export type Coat = Partial<Record<Skin, Tones>>;

/** Other feathers that Pyro can wear: only what differs from its own. */
const PLUMAGES = {
  dawn: {},
  midnight: {
    pink: ["#cfe6ff", "#7fa8f5", "#4f78dd", "#3654b4", "#253a86", "#101a4a"],
    violet: ["#e6f0ff", "#a9b8ea", "#7f8fd0", "#5c69ab", "#404a85", "#101a4a"],
    gold: ["#ffffff", "#dff3ff", "#a9dcff", "#6fb2e6", "#4a80bd", "#101a4a"],
  },
  ember: {
    pink: ["#ffe08a", "#ff9a4a", "#f2643a", "#c93f36", "#8f2738", "#3f0f2c"],
    violet: ["#e58a7a", "#a53f4f", "#7a2a48", "#571d3e", "#3b1231", "#24071f"],
    gold: ["#ffffff", "#fff3a0", "#ffd447", "#ff9f2e", "#d9651f", "#3f0f2c"],
  },
  moss: {
    pink: ["#e9f7b0", "#a5d96c", "#6bb657", "#3f8d56", "#28644f", "#10333a"],
    violet: ["#c9a07a", "#8f6446", "#6d4833", "#503226", "#38211c", "#1f110f"],
    gold: ["#fffde0", "#fff0a6", "#ffe06a", "#f0b13f", "#c07c34", "#10333a"],
  },
  legend: {
    pink: ["#ffffff", "#fff0a8", "#ffd447", "#eda52c", "#b56f2a", "#4a2410"],
    violet: ["#ffb3d3", "#ff5c9f", "#d23683", "#96246f", "#641a55", "#2f0b30"],
    gold: ["#ffffff", "#ffffff", "#ffe9f3", "#f7b8d5", "#c97fae", "#4a2410"],
  },
  obsidian: {
    pink: ["#a7f3ff", "#4a4f7d", "#2f315a", "#212245", "#161733", "#080818"],
    cream: ["#ffffff", "#c9d3f2", "#9aa6d2", "#6b75a8", "#474e7c", "#080818"],
    violet: ["#8be9ff", "#2f3b66", "#1f274b", "#161b38", "#0e1127", "#050510"],
    gold: ["#ffffff", "#9ff6ff", "#3fd6f0", "#1f9fc4", "#1a6d92", "#080818"],
  },
  aurora: {
    pink: ["#e6fff2", "#86f0c4", "#3fd0a6", "#2599a0", "#23648a", "#0c2348"],
    violet: ["#f3c6ff", "#c67af0", "#9950d6", "#7035ae", "#4a2482", "#1c0c42"],
    gold: ["#ffffff", "#ffd6f2", "#ff9fdc", "#d468c8", "#9145a8", "#0c2348"],
  },
} as const satisfies Record<string, Coat>;

export type Plumage = keyof typeof PLUMAGES;

export const PLUMAGE_NAMES = Object.keys(PLUMAGES) as Plumage[];

const NAMES = Object.keys(SKINS) as Skin[];
const INDEX = Object.fromEntries(NAMES.map((name, index) => [name, index])) as Record<Skin, number>;

const VIOLET = parse("#3c1f8f");
const MOONLIGHT = parse("#d9c6ff");

/** How many steps the turn from day to night has. */
const STEPS = 12;

export const LINE = 5;
export const EMPTY = -1;

/** A material and its tone in one number, since a picture holds thousands of them. */
export const ink = (skin: Skin, tone: number) => INDEX[skin] * 8 + tone;

export const skinOf = (inked: number) => inked >> 3;
export const toneOf = (inked: number) => inked & 7;

function atNight(skin: Skin, color: Color, tone: number, night: number): Color {
  // The eyes keep their fire.
  if (skin === "eye") return color;

  return tone === 0
    ? tint(color, MOONLIGHT, night * 0.6)
    : tint(color, VIOLET, night * mix(0.1, 0.16, tone));
}

const palettes = new Map<Coat, Map<number, Uint32Array>>();

/** The pixel for each ink at NIGHT, which runs from 0 to 1, in the feathers of PLUMAGE. */
export const palette = (night: number, plumage: Plumage = "dawn") =>
  paletteOf(PLUMAGES[plumage], night);

/** The same for any animal that wears COAT. */
export function paletteOf(coat: Coat, night: number): Uint32Array {
  const step = Math.round(night * STEPS);
  const steps = palettes.get(coat) ?? new Map<number, Uint32Array>();
  const known = steps.get(step);

  if (known) return known;

  const colors = new Uint32Array(NAMES.length * 8);

  for (const name of NAMES) {
    (coat[name] ?? SKINS[name]).forEach((color, tone) => {
      colors[ink(name, tone)] = pack(atNight(name, parse(color), tone, step / STEPS));
    });
  }

  steps.set(step, colors);
  palettes.set(coat, steps);

  return colors;
}
