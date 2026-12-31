import type { Feather } from "./course";
import { worthAt } from "./worth";

/** The space between two feathers of one figure. */
const APART = 26;

/** The lowest feather of a figure lies this high, where a runner reaches it. */
const LOW = 16;

/** COUNT feathers on a line whose height changes with the way, each as far from the last one as all
 * the others, however steep the line is there. */
export function along(count: number, apart: number, height: (far: number) => number): Feather[] {
  const line: Feather[] = [{ kind: "feather", x: 0, above: height(0) }];

  for (let far = 1; line.length < count; far += 1) {
    const last = line.at(-1)!;

    if (Math.hypot(far - last.x, height(far) - last.above) >= apart) {
      line.push({ kind: "feather", x: far, above: height(far) });
    }
  }

  return line;
}

const put = (x: number, above: number, isGold = false): Feather => ({
  kind: "feather",
  x,
  above,
  ...(isGold && { isGold }),
});

/** From 0 up to HIGH and down again, every WIDE. */
const saw = (far: number, wide: number, high: number) =>
  high * (1 - Math.abs(((far % wide) / wide) * 2 - 1));

/** Every figure for so many feathers more than its smallest form, begun at 0. */
const FIGURES: readonly ((more: number) => Feather[])[] = [
  (more) => along(5 + more, APART, () => LOW),
  (more) => along(6 + more, APART, (far) => LOW + 26 + Math.sin(far / 26) * 24),
  (more) => along(5 + more, APART, (far) => LOW + saw(far, 150, 62)),
  (more) => along(5 + more, APART, (far) => LOW + Math.abs(far - 58) * 0.8),

  // Three steps up, and then along the top.
  (more) =>
    Array.from({ length: 7 + more }, (_, at) => {
      const up = Math.min(3, Math.floor(at / 2));

      return put((at - up) * APART, LOW + up * APART);
    }),

  // Two lines, one above the other.
  (more) =>
    Array.from({ length: 3 + Math.floor(more / 2) }, (_, step) => step * APART).flatMap((x) => [
      put(x, LOW),
      put(x, LOW + APART),
    ]),

  // A ring with something golden in it.
  () => {
    const radius = APART / (2 * Math.sin(Math.PI / 8));

    const ring = Array.from({ length: 8 }, (_, index) => {
      const angle = (index / 8) * Math.PI * 2;

      return put(radius + Math.cos(angle) * radius, 62 + Math.sin(angle) * radius);
    });

    return [...ring, put(radius, 62, true)];
  },

  // A diamond, golden in the middle as well.
  () => {
    const step = APART / Math.SQRT2;

    return [
      ...[0, 1, 2, 3, 4].map((at) => put(at * step, 58 + (2 - Math.abs(at - 2)) * step)),
      ...[1, 2, 3].map((at) => put(at * step, 58 - (2 - Math.abs(at - 2)) * step)),
      put(step * 2, 58, true),
    ];
  },
];

export const FIGURE_COUNT = FIGURES.length;

/** Figure INDEX with its middle at X, larger the further Pyro is, but never wider than ROOM. */
export function figureAt(index: number, x: number, meters: number, room: number): Feather[] {
  const figure = FIGURES[index]!;

  let more = worthAt(meters).worth - 1;
  let feathers = figure(more);

  const wide = () => Math.max(...feathers.map((feather) => feather.x));

  while (more > 0 && wide() > room) {
    more -= 1;
    feathers = figure(more);
  }

  if (wide() > room) return [];

  const half = wide() / 2;

  return feathers.map((feather) => ({ ...feather, x: x - half + feather.x }));
}
