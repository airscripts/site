import { clamp } from "./math";
import { Particles } from "./particles";
import { type Forest, drawBlades, drawMeadow, drawPalms, forestRow, paintPalm } from "./plants";
import {
  drawClouds,
  drawLights,
  type Lights,
  paintCloud,
  paintSky,
  type Place,
  placeLights,
} from "./sky";
import { type Picture, put } from "./stamp";
import { Strips } from "./strip";
import { type Easel, type Fitting, type Shade, View } from "./view";
import { paintVolcano, Volcano } from "./volcano";

interface Options {
  /** How far down the sun and the moon stand, as a part of the height. */
  lights: Fitting;
  /** How far across the volcano stands, as a part of the width. */
  volcano: Fitting;
  /** Whether nothing is buried in the ground. */
  bare?: boolean;
}

/** How much grows and shines in a place, where 1 is as on the pages. */
interface Land {
  grass: number;
  /** The sun, the moon, the clouds, and the volcano. */
  sky: number;
  /** Draws what stands between the hills, instead of the PALMS alone. */
  drawProps?: (palms: () => readonly Picture[]) => void;
  /** Draws a row of hills, instead of treetops alone. */
  drawRow?: (forest: Forest) => void;
}

/** The three rows of hills, from the farthest to the nearest. */
export const FORESTS = {
  hill: {
    layer: "hill",
    base: 0.8,
    hills: 0.035,
    length: 40,
    speed: 0.16,
    seed: 1,
    crown: 9,
  },
  wood: {
    layer: "wood",
    base: 0.86,
    hills: 0.03,
    length: 30,
    speed: 0.32,
    seed: 4,
    crown: 13,
  },
  near: {
    layer: "near",
    base: 0.95,
    hills: 0.012,
    length: 22,
    speed: 0.55,
    seed: 7,
    crown: 8,
  },
} as const satisfies Record<string, Forest>;

/** How to paint each picture that only changes with the size and the light. */
const PAINTERS = {
  sky: paintSky,
  mountain: paintVolcano,
  "cloud 0": (easel: Easel) => paintCloud(easel, 0),
  "cloud 1": (easel: Easel) => paintCloud(easel, 1),
  "cloud 2": (easel: Easel) => paintCloud(easel, 2),
  "cloud 3": (easel: Easel) => paintCloud(easel, 3),
  "palm 0": (easel: Easel) => paintPalm(easel, 0),
  "palm 1": (easel: Easel) => paintPalm(easel, 1),
  "palm 2": (easel: Easel) => paintPalm(easel, 2),
};

type Name = keyof typeof PAINTERS;

const CLOUDS = ["cloud 0", "cloud 1", "cloud 2", "cloud 3"] as const;
const PALMS = ["palm 0", "palm 1", "palm 2"] as const;

/** The pictures of so many lights stay: the last one, this one, and the next. */
const SHADES_KEPT = 3;

/** The name of the light that has none, which is that of the page. */
const NOW = "now";

type Pictures = Map<Name, HTMLCanvasElement>;

/** The world behind the raptor: sky, sun and moon, clouds, a volcano, forests, and a meadow. */
export class Landscape {
  readonly view: View;
  readonly volcano: Volcano;
  readonly particles = new Particles();
  readonly strips = new Strips();

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  land: Land = { grass: 1, sky: 1 };

  /** By the name of the light. Each picture is painted when it is seen for the first time. */
  private readonly painted = new Map<string, Pictures>();

  constructor(
    canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    this.view = new View(canvas, 26);
    this.volcano = new Volcano(options.volcano);
  }

  /** Whole screen pixels for each pixel of the picture, so that each is a perfect square. What
   * stands in it is as large as UNIT says, or as fits the height. */
  fit(
    cell: number,
    unit?: (width: number, height: number) => number,
    frame: { clientWidth: number; clientHeight: number } | null = this.view.canvas.parentElement,
  ) {
    if (!frame) return;

    const width = Math.max(40, Math.ceil(frame.clientWidth / cell));
    const height = Math.max(40, Math.ceil(frame.clientHeight / cell));

    const { view } = this;

    if (width !== view.width || height !== view.height || cell !== view.cell) this.painted.clear();

    view.resize({
      cell,
      width,
      height,
      unit: unit?.(width, height) ?? clamp(height / 150, 1, 2.6),
      ground: height - Math.round(height * 0.1),
    });
  }

  get lights(): Lights {
    return placeLights(this.view, this.view.choose(this.options.lights), this.toNight);
  }

  get crater(): Place {
    return this.volcano.crater(this.view, this.picture("mountain"));
  }

  /** Brings the colors up to date. */
  private light() {
    const { view } = this;

    if (view.mood) view.colors = view.mood.colors;
    else view.prepare(() => this.painted.clear());
  }

  private picture(name: Name): Picture {
    const { view } = this;
    const { mood } = view;

    if (!mood) return { canvas: this.paint(name, NOW, view) };

    const { from, to, amount } = mood;

    if (amount === 1) return { canvas: this.paintIn(name, to) };

    return { canvas: this.paintIn(name, from), over: this.paintIn(name, to), amount };
  }

  private paintIn(name: Name, shade: Shade) {
    return this.paint(name, shade.name, this.view.in(shade));
  }

  private paint(name: Name, light: string, easel: Easel): HTMLCanvasElement {
    const pictures: Pictures = this.painted.get(light) ?? new Map();
    const canvas = pictures.get(name) ?? PAINTERS[name](easel);

    pictures.set(name, canvas);

    // The light used last moves to the end, so the first one is the oldest.
    this.painted.delete(light);
    this.painted.set(light, pictures);

    if (this.painted.size > SHADES_KEPT) this.painted.delete(this.painted.keys().next().value!);

    return canvas;
  }

  /** Paints one picture of a light that comes soon, and tells whether there was one to paint. */
  prepare(shade: Shade): boolean {
    const missing = this.missingIn(shade.name);

    if (missing) this.paintIn(missing, shade);

    return missing !== undefined;
  }

  /** The same for the light of this moment, so that a page can begin without one long pause. */
  warm(): boolean {
    this.light();

    const missing = this.missingIn(NOW);

    if (missing) this.paint(missing, NOW, this.view);

    return missing !== undefined;
  }

  private missingIn(light: string): Name | undefined {
    const pictures = this.painted.get(light);

    return (Object.keys(PAINTERS) as Name[]).find((name) => !pictures?.has(name));
  }

  private readonly palms = () => PALMS.map((name) => this.picture(name));

  /** What lies behind the raptor. */
  drawBehind(time: number, moving: boolean) {
    const { view } = this;

    this.light();
    put(view.context, this.picture("sky"), 0, 0);

    const { grass, sky: open, drawProps, drawRow } = this.land;

    const drawSky = () => {
      drawLights(view, this.lights, time);
      drawClouds(
        view,
        CLOUDS.map((name) => this.picture(name)),
        time,
      );
      this.volcano.draw(view, this.picture("mountain"), moving);
    };

    if (open >= 1) drawSky();
    else if (open > 0) view.brush.faded(open, drawSky);

    this.particles.drawStones(view);

    const drawHills = (forest: Forest) => {
      if (drawRow) drawRow(forest);
      else this.strips.draw(view, forestRow(forest));
    };

    drawHills(FORESTS.hill);
    drawHills(FORESTS.wood);

    if (drawProps) drawProps(this.palms);
    else drawPalms(view, this.palms());

    drawHills(FORESTS.near);
    drawMeadow(view, this.strips, this.options.bare ?? false, grass);
  }

  /** What lies in front of it: the grass around its feet, and all that flies. */
  drawInFront(x: number, reach: number, time: number) {
    drawBlades(this.view, x, reach, this.land.grass);
    this.particles.draw(this.view, time);
  }
}
