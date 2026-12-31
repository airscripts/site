import type { Plumage } from "../world/raptor/skins";
import { createCanvas } from "../world/stamp";
import { pixelFont } from "./font";
import { show } from "./page";
import type { Run } from "./run";
import { CHAPTERS } from "./saga";
import { Scene } from "./scene";

/** A size that every place to share pictures shows whole, and how large its pixels are. */
const WIDTH = 1200;
const HEIGHT = 630;
const CELL = 3;

/** Around each letter, and once more below it as a shadow, in pixels of the picture. */
const EDGE = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [2, 2],
  [1, 2],
  [0, 2],
  [2, 1],
] as const;

/** Nothing stands closer to Pyro than this on the picture, in units. */
const CLEAR = 95;

interface Look {
  plumage: Plumage;
  dark: boolean;
}

/** What a run is measured by: its score, or how far it came in the story. */
export function resultOf({ reached, score }: Run) {
  const { length } = CHAPTERS;

  return reached === undefined ? show(score) : `${Math.min(reached + 1, length)}/${length}`;
}

/** A picture of Pyro in the place where RUN ended, with its result, to keep or to share. It is drawn
 * for itself, so it looks the same whatever the size of the screen. */
export function paintPostcard(run: Run, look: Look): HTMLCanvasElement {
  const small = document.createElement("canvas");

  // The scene draws one pixel of the picture for each of its own, and the copy enlarges them.
  const scene = new Scene(small, { clientWidth: WIDTH / CELL, clientHeight: HEIGHT / CELL });
  const { things } = run;

  run.things = things.filter(({ x }) => Math.abs(x - run.x) > CLEAR);

  try {
    scene.draw(run, 0, { ...look, time: 1.2, calm: false, waiting: false, posing: true });
  } finally {
    run.things = things;
  }

  const context = createCanvas(WIDTH, HEIGHT);

  context.imageSmoothingEnabled = false;
  context.drawImage(small, 0, 0, WIDTH, HEIGHT);

  // The letters stand on the grid of the picture, with an edge that keeps them clear of any sky.
  const write = (text: string, x: number, y: number, size: number, color: string) => {
    context.font = pixelFont(size);
    context.fillStyle = "#1d1238";

    for (const [across, down] of EDGE) context.fillText(text, x + across * CELL, y + down * CELL);

    context.fillStyle = color;
    context.fillText(text, x, y);
  };

  write("Pyro Run", 54, 104, 88, "#ffd447");
  write(resultOf(run), 48, 276, 216, "#ffffff");

  context.textAlign = "right";
  write("airscript.it/game", WIDTH - 48, HEIGHT - 24, 40, "#ffffff");

  return context.canvas;
}

export const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
