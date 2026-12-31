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
 * neighbors, come close enough to a circle. It runs while Pyro does, so the steps are written out:
 * a list of them for every pixel takes many times as long. */
function distances(image: ImageData, most: number): Float32Array {
  const { width, height, data } = image;
  const opaque = new Uint32Array(data.buffer);
  const far = new Float32Array(width * height).fill(most);

  // The picture has room on all sides, so its outermost pixels need no look.
  for (let y = 1; y < height - 1; y += 1) {
    for (let at = y * width + 1; at < (y + 1) * width - 1; at += 1) {
      if (opaque[at] !== 0) {
        far[at] = 0;
        continue;
      }

      const straight = Math.min(far[at - 1]!, far[at - width]!) + 1;
      const slanted = Math.min(far[at - width - 1]!, far[at - width + 1]!) + Math.SQRT2;

      far[at] = Math.min(most, straight, slanted);
    }
  }

  for (let y = height - 2; y > 0; y -= 1) {
    for (let at = (y + 1) * width - 2; at > y * width; at -= 1) {
      if (far[at] === 0) continue;

      const straight = Math.min(far[at + 1]!, far[at + width]!) + 1;
      const slanted = Math.min(far[at + width + 1]!, far[at + width - 1]!) + Math.SQRT2;

      far[at] = Math.min(far[at]!, straight, slanted);
    }
  }

  return far;
}

/** So many pixels does the shell reach beyond Pyro. */
export const thicknessAt = (scale: number) => Math.round(Math.max(3, THICK * scale));

/** Paints an eggshell that follows the outline of PICTURE, to stand behind it. */
export function paintShell(
  context: CanvasRenderingContext2D,
  picture: HTMLCanvasElement,
  scale: number,
) {
  const { width, height } = picture;
  const thick = thicknessAt(scale);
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

  for (let y = 0; y < height; y += 1) {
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
