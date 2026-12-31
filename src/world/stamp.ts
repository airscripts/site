/** A picture, and the same one in another light that lies over it, so far as AMOUNT says. */
export interface Picture {
  canvas: HTMLCanvasElement;
  over?: HTMLCanvasElement;
  amount?: number;
}

/** Both have the same outline, so whatever is seen through the upper one is the lower one. */
export function put(
  context: CanvasRenderingContext2D,
  { canvas, over, amount = 0 }: Picture,
  x: number,
  y: number,
) {
  context.drawImage(canvas, x, y);

  if (!over) return;

  const before = context.globalAlpha;

  context.globalAlpha = before * amount;
  context.drawImage(over, x, y);
  context.globalAlpha = before;
}

let stage: CanvasRenderingContext2D | undefined;

export function createCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) throw new Error("This browser cannot draw on a canvas.");

  return context;
}

/** Draws PIXELS over what CONTEXT holds. Image data alone would erase what is behind them. */
export function stamp(
  context: CanvasRenderingContext2D,
  pixels: ImageData,
  left: number,
  top: number,
) {
  const { width, height } = pixels;

  stage ??= createCanvas(width, height);

  const { canvas } = stage;

  if (canvas.width < width || canvas.height < height) {
    canvas.width = Math.max(canvas.width, width);
    canvas.height = Math.max(canvas.height, height);
  }

  stage.clearRect(0, 0, canvas.width, canvas.height);
  stage.putImageData(pixels, 0, 0);
  context.drawImage(canvas, 0, 0, width, height, Math.round(left), Math.round(top), width, height);
}
