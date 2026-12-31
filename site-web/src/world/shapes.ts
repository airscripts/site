import { around, clamp, spline } from "./math";

export type Point = readonly [x: number, y: number];
export type Joint = readonly [x: number, y: number, radius: number];
export type Box = readonly [left: number, top: number, right: number, bottom: number];

/** A test for a place, and the box outside of which it is never true. */
export interface Shape {
  box: Box;
  contains(x: number, y: number): boolean;
}

export function oval(centerX: number, centerY: number, radiusX: number, radiusY: number): Shape {
  return {
    box: [centerX - radiusX, centerY - radiusY, centerX + radiusX, centerY + radiusY],

    contains(x, y) {
      return ((x - centerX) / radiusX) ** 2 + ((y - centerY) / radiusY) ** 2 <= 1;
    },
  };
}

export function polygon(points: readonly Point[]): Shape {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);

  return {
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],

    contains(x, y) {
      let inside = false;
      let [beforeX, beforeY] = points.at(-1) as Point;

      for (const [atX, atY] of points) {
        const crosses =
          atY > y !== beforeY > y && x < ((beforeX - atX) * (y - atY)) / (beforeY - atY) + atX;

        if (crosses) inside = !inside;

        [beforeX, beforeY] = [atX, atY];
      }

      return inside;
    },
  };
}

/** A closed outline with round corners. */
export function rounded(points: readonly Point[], steps = 6): Shape {
  const outline = points.flatMap((_, index) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map((offset) => around(points, index + offset)) as [
      Point,
      Point,
      Point,
      Point,
    ];

    return Array.from({ length: steps }, (_, step): Point => {
      const t = step / steps;

      return [spline([a[0], b[0], c[0], d[0]], t), spline([a[1], b[1], c[1], d[1]], t)];
    });
  });

  return polygon(outline);
}

/** A line that changes its thickness from joint to joint. */
export function tube(joints: readonly Joint[]): Shape {
  const box: Box = [
    Math.min(...joints.map(([x, , radius]) => x - radius)),
    Math.min(...joints.map(([, y, radius]) => y - radius)),
    Math.max(...joints.map(([x, , radius]) => x + radius)),
    Math.max(...joints.map(([, y, radius]) => y + radius)),
  ];

  return {
    box,

    contains(x, y) {
      for (let index = 1; index < joints.length; index += 1) {
        const [fromX, fromY, fromRadius] = joints[index - 1] as Joint;
        const [toX, toY, toRadius] = joints[index] as Joint;

        const wide = toX - fromX;
        const high = toY - fromY;
        const t = clamp(
          ((x - fromX) * wide + (y - fromY) * high) / (wide * wide + high * high || 1),
        );
        const radius = fromRadius + t * (toRadius - fromRadius);

        if ((x - fromX - t * wide) ** 2 + (y - fromY - t * high) ** 2 <= radius * radius) {
          return true;
        }
      }

      return false;
    },
  };
}
