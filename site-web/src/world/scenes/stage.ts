import { blend } from "../color";
import { drawForest, grassAt } from "../plants";
import { paintCloud, paintSky } from "../sky";
import { createCanvas } from "../stamp";
import { View } from "../view";

export interface Stage {
  view: View;
  /** Cells for each unit of the raptor. */
  scale: number;
  time: number;
}

/** Lit edge, base, shade, and outline. */
export type Material = readonly [lit: string, base: string, shade: string, line: string];

export const VIOLET: Material = ["#8353c6", "#5f36a4", "#452585", "#1c0c42"];
export const GOLD: Material = ["#ffe57e", "#ffc93c", "#f7952f", "#47134f"];

/** Draws small PICTURE rows, in which each letter stands for one of COLORS. */
export function drawPicture(
  { context }: View,
  picture: readonly string[],
  x: number,
  y: number,
  size: number,
  colors: Record<string, string>,
) {
  picture.forEach((row, down) => {
    [...row].forEach((letter, across) => {
      const color = colors[letter];

      if (!color) return;

      context.fillStyle = color;

      context.fillRect(
        Math.round(x + across * size),
        Math.round(y + down * size),
        Math.ceil(size),
        Math.ceil(size),
      );
    });
  });
}

/** A box with a lit top, a shaded side, and an outline. */
export function drawBox(
  { context }: View,
  left: number,
  top: number,
  wide: number,
  high: number,
  [lit, base, shade, line]: Material,
) {
  const x = Math.round(left);
  const y = Math.round(top);
  const width = Math.round(wide);
  const height = Math.round(high);
  const side = Math.ceil(width * 0.22);
  const foot = Math.ceil(height * 0.2);

  context.fillStyle = line;
  context.fillRect(x - 1, y, width + 2, height);
  context.fillRect(x, y - 1, width, height + 2);
  context.fillStyle = base;
  context.fillRect(x, y, width, height);
  context.fillStyle = shade;
  context.fillRect(x + width - side, y, side, height);
  context.fillRect(x, y + height - foot, width, foot);
  context.fillStyle = lit;
  context.fillRect(x, y, width, Math.max(1, Math.round(height * 0.12)));
}

/** Turf without the depth of the meadow, for small pictures. */
export function drawTurf(view: View) {
  const { context, colors, ground, width, height, offset } = view;

  context.fillStyle = colors.ground;
  context.fillRect(0, ground, width, height);
  context.fillStyle = blend(colors.near, colors.ground, 0.25);

  for (let x = 0; x < width; x += 1) {
    const high = grassAt(view, x + Math.round(offset), 2.4);

    context.fillRect(x, ground - high, 1, high + 3);
  }
}

const drawHills = (view: View) => {
  drawForest(view, {
    layer: "hill",
    base: 0.72,
    hills: 0.05,
    length: 24,
    speed: 0,
    seed: 6,
    crown: 11,
  });

  drawForest(view, {
    layer: "wood",
    base: 0.84,
    hills: 0.03,
    length: 18,
    speed: 0,
    seed: 3,
    crown: 8,
  });
};

/** The hills and the turf of a small picture. They never move, so they are painted once for each size
 * and light. */
export class Meadow {
  private readonly picture = new View(createCanvas(1, 1).canvas, 1);

  draw({ context, cell, width, height, unit, ground, night }: View) {
    const { picture } = this;

    picture.night = night;
    picture.resize({ cell, width, height, unit, ground });

    picture.prepare(() => {
      picture.context.clearRect(0, 0, width, height);
      drawHills(picture);
      drawTurf(picture);
    });

    context.drawImage(picture.canvas, 0, 0);
  }
}

/** The sky of the small pictures, with one light and one cloud. */
export class SmallSky {
  private sky: HTMLCanvasElement | undefined;
  private cloud: HTMLCanvasElement | undefined;

  draw(view: View, time: number, hasLight = true) {
    view.prepare(() => {
      this.sky = paintSky(view);
      this.cloud = paintCloud(view, 1);
    });

    const { context, width, height } = view;
    const cloud = this.cloud!;
    const drift = (time * 2.4 + width * 0.3) % (width + cloud.width * 2);

    context.drawImage(this.sky!, 0, 0);
    if (hasLight) this.drawLight(view);
    context.drawImage(cloud, Math.round(drift - cloud.width), Math.round(height * 0.1));
  }

  private drawLight({ brush, colors, night, width, height }: View) {
    const isNight = night > 0.5;
    const x = Math.round(width * 0.8);
    const y = Math.round(height * 0.3);
    const radius = Math.round(height * 0.15);

    brush.faded(0.25, () => {
      brush.disc(x, y, Math.round(radius * 1.5), isNight ? "#b99bff" : colors.sun);
    });

    brush.disc(x, y, radius, isNight ? "#fff3dc" : colors.sun);
  }
}

/** Whether TIME lies between FROM and TO. */
export const within = (time: number, from: number, to: number) => time > from && time < to;

/** Young Pyro, as the small pictures show it. */
export const YOUNG = { age: 0.2, stride: 0 } as const;
