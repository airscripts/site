import { clamp } from "./math";
import { Particles } from "./particles";
import { drawBlades, drawForest, drawMeadow, drawPalms, paintPalm } from "./plants";
import {
  drawClouds,
  drawLights,
  type Lights,
  paintCloud,
  paintSky,
  type Place,
  placeLights,
} from "./sky";
import { type Fitting, View } from "./view";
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
  trees: number;
  grass: number;
  /** The sun, the moon, the clouds, and the volcano. */
  sky: number;
  /** Draws what stands between the hills, instead of the PALMS alone. */
  drawProps?: (palms: () => readonly HTMLCanvasElement[]) => void;
}

interface Sprites {
  sky: HTMLCanvasElement;
  clouds: HTMLCanvasElement[];
  /** Painted only where one is seen. */
  palms?: HTMLCanvasElement[];
  mountain: HTMLCanvasElement;
}

/** The world behind the raptor: sky, sun and moon, clouds, a volcano, forests, and a meadow. */
export class Landscape {
  readonly view: View;
  readonly volcano: Volcano;
  readonly particles = new Particles();

  /** Whether the light is on its way to the night, or was the last time it moved. */
  toNight = true;

  land: Land = { trees: 1, grass: 1, sky: 1 };

  private sprites: Sprites | undefined;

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

    this.view.resize({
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
    return this.volcano.crater(this.view, this.paint().mountain);
  }

  /** Everything that only changes with the size and the colors is painted once. */
  private paint(): Sprites {
    const { view } = this;

    view.prepare(() => {
      this.sprites = {
        sky: paintSky(view),
        clouds: [0, 1, 2, 3].map((index) => paintCloud(view, index)),
        mountain: paintVolcano(view),
      };
    });

    return this.sprites!;
  }

  private get palms() {
    const sprites = this.paint();

    sprites.palms ??= ([0, 1, 2] as const).map((index) => paintPalm(this.view, index));

    return sprites.palms;
  }

  /** What lies behind the raptor. */
  drawBehind(time: number, moving: boolean) {
    const { view } = this;
    const { sky, clouds, mountain } = this.paint();

    view.context.drawImage(sky, 0, 0);

    const { trees, grass, sky: open, drawProps } = this.land;

    const drawSky = () => {
      drawLights(view, this.lights, time);
      drawClouds(view, clouds, time);
      this.volcano.draw(view, mountain, moving);
    };

    if (open >= 1) drawSky();
    else if (open > 0) view.brush.faded(open, drawSky);

    this.particles.drawStones(view);

    drawForest(view, {
      layer: "hill",
      base: 0.8,
      hills: 0.035,
      length: 40,
      speed: 0.16,
      seed: 1,
      crown: 9,
      trees,
    });

    drawForest(view, {
      layer: "wood",
      base: 0.86,
      hills: 0.03,
      length: 30,
      speed: 0.32,
      seed: 4,
      crown: 13,
      trees,
    });

    if (drawProps) drawProps(() => this.palms);
    else drawPalms(view, this.palms);

    drawForest(view, {
      layer: "near",
      base: 0.95,
      hills: 0.012,
      length: 22,
      speed: 0.55,
      seed: 7,
      crown: 8,
      trees,
    });

    drawMeadow(view, this.options.bare ?? false, grass);
  }

  /** What lies in front of it: the grass around its feet, and all that flies. */
  drawInFront(x: number, reach: number, time: number) {
    drawBlades(this.view, x, reach, this.land.grass);
    this.particles.draw(this.view, time);
  }
}
