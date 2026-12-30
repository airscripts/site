import { createCanvas } from "../world/stamp";
import { pixelFont } from "./font";
import { show } from "./sheets";

const WIDTH = 1200;
const HEIGHT = 630;

/** A picture of the last moment of a run with its score, to keep or to share. */
export function paintPostcard(scene: HTMLCanvasElement, score: number, line: string) {
  const context = createCanvas(WIDTH, HEIGHT);

  // The whole width where it fits, cut at the top, because Pyro runs at the bottom left.
  const scale = Math.max(WIDTH / scene.width, HEIGHT / scene.height);
  const width = WIDTH / scale;
  const height = HEIGHT / scale;

  context.imageSmoothingEnabled = false;
  context.drawImage(scene, 0, scene.height - height, width, height, 0, 0, WIDTH, HEIGHT);

  const write = (text: string, y: number, size: number, color: string) => {
    context.font = pixelFont(size);
    context.fillStyle = "#1d1238";
    context.fillText(text, 60 + size / 20, y + size / 20);
    context.fillStyle = color;
    context.fillText(text, 60, y);
  };

  write("Pyro Run", 100, 72, "#ffd447");
  write(show(score), 230, 150, "#ffffff");
  write(line, 290, 48, "#ffffff");
  write("airscript.it/game", 340, 40, "#ffd447");

  return context.canvas;
}

export const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
