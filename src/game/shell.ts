import { pack, parse } from "../world/color";
import { noise } from "../world/math";

/** How far the shell stands out around Pyro, and how thick its dark edge is, in units. */
const THICK = 4;
const EDGE = 1;

const LIT = pack(parse("#ffffff"));
const PLAIN = pack(parse("#fff1e3"));
const SHADE = pack(parse("#f3c3cf"));
const SPOT = pack(parse("#ff9db8"));
const LINE = pack(parse("#5a2a6e"));

/** Spots stand in a loose grid of this many units, and not in every place of it. */
const SPOTS = 9;

/** How far each pixel is from the picture, in pixels. Two passes, each with the steps to four
 * neighbors, come close enough to a circle. */
function distances(image: ImageData, most: number): Float32Array {
  const { width, height, data } = image;
  const far = new Float32Array(width * height).fill(most);

  const look = (pixel: number, x: number, y: number, back: 1 | -1) => {
    let least = far[pixel]!;

    for (const [across, down, step] of [
      [-1, 0, 1],
      [0, -1, 1],
      [-1, -1, Math.SQRT2],
      [1, -1, Math.SQRT2],
    ] as const) {
      const nearX = x + across * back;
      const nearY = y + down * back;

      if (nearX < 0 || nearX >= width || nearY < 0 || nearY >= height) continue;

      least = Math.min(least, far[nearY * width + nearX]! + step);
    }

    far[pixel] = least;
  };

  for (let pixel = 0; pixel < far.length; pixel += 1) {
    if (data[pixel * 4 + 3]! > 0) far[pixel] = 0;
    else look(pixel, pixel % width, Math.floor(pixel / width), 1);
  }

  for (let pixel = far.length - 1; pixel >= 0; pixel -= 1) {
    look(pixel, pixel % width, Math.floor(pixel / width), -1);
  }

  return far;
}

/** Paints an eggshell that follows the outline of PICTURE, to stand behind it. It ends at FEET,
 * where the ground begins. */
export function paintShell(
  context: CanvasRenderingContext2D,
  picture: HTMLCanvasElement,
  feet: number,
  scale: number,
) {
  const { width, height } = picture;
  const thick = Math.max(3, THICK * scale);
  const edge = Math.max(1, EDGE * scale);
  const far = distances(picture.getContext("2d")!.getImageData(0, 0, width, height), thick * 2);

  const image = context.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const lean = Math.max(1, Math.round(1.6 * scale));

  const isShell = (x: number, y: number) =>
    x >= 0 && x < width && y >= 0 && y < height && far[y * width + x]! <= thick - edge;

  const isSpot = (x: number, y: number) => {
    const column = Math.floor(x / (SPOTS * scale));
    const row = Math.floor(y / (SPOTS * scale));
    const seed = column * 7 + row * 31;

    if (noise(seed) < 0.35) return false;

    const middleX = (column + 0.3 + noise(seed + 1) * 0.4) * SPOTS * scale;
    const middleY = (row + 0.3 + noise(seed + 2) * 0.4) * SPOTS * scale;

    return Math.hypot(x - middleX, y - middleY) < 1.5 * scale;
  };

  for (let y = 0; y < Math.min(height, feet); y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x;

      if (far[pixel]! > thick) continue;

      if (!isShell(x, y)) pixels[pixel] = LINE;
      else if (!isShell(x + lean, y - lean)) pixels[pixel] = LIT;
      else if (!isShell(x - lean, y + lean)) pixels[pixel] = SHADE;
      else pixels[pixel] = isSpot(x, y) ? SPOT : PLAIN;
    }
  }

  context.putImageData(image, 0, 0);
}
