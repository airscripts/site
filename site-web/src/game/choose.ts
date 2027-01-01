/** A button as it stands on the screen. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where each arrow key leads. */
const WAYS: Record<string, readonly [x: number, y: number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

/** So much more a step aside counts than one straight ahead. */
const ASIDE = 3;

const middleOf = ({ left, top, width, height }: Box) =>
  [left + width / 2, top + height / 2] as const;

export const isArrow = (code: string) => code in WAYS;

/** Which of BOXES an arrow key called CODE leads to from the one at FROM, as on a game console. It is
 * FROM itself when nothing lies that way. */
export function neighbourOf(boxes: readonly Box[], from: number, code: string): number {
  const [right, down] = WAYS[code]!;
  const [x, y] = middleOf(boxes[from]!);

  let nearest = from;
  let least = Infinity;

  boxes.forEach((box, index) => {
    const [otherX, otherY] = middleOf(box);
    const ahead = (otherX - x) * right + (otherY - y) * down;
    const aside = Math.abs((otherX - x) * down) + Math.abs((otherY - y) * right);

    // Boxes of one row or column may differ by a part of a pixel.
    if (ahead <= 1) return;

    const far = ahead + aside * ASIDE;

    if (far < least) {
      least = far;
      nearest = index;
    }
  });

  return nearest;
}
