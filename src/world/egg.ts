import { clamp } from "./math";
import { type Box, oval, polygon, type Shape, tube } from "./shapes";
import { drawSprite, type Material, type SpritePart } from "./sprite";

/** The middle of the egg, and the place on the ground around which it tilts. */
const MIDDLE = 52;
const FOOT = 62;

/** Everything that an egg can cover, tilted or not. */
const BOX: Box = [26, 8, 78, 64];

const SPOTS: readonly [x: number, y: number, radius: number, material: Material][] = [
  [45, 31, 4, "gold"],
  [60, 43, 5, "body"],
  [45, 50, 3.6, "body"],
  [57, 26, 2.8, "body"],
  [54, 56, 3, "gold"],
  [50, 41, 1.5, "fire"],
  [63, 33, 1.5, "gold"],
  [39, 41, 1.6, "fire"],
];

interface Egg {
  /** In radians. */
  tilt?: number;
  /** From 0, whole, to 1, about to break. */
  crack?: number;
  /** Whether two eyes look out of a wide crack. */
  peek?: boolean;
  night?: number;
}

const isShell = (x: number, y: number) => {
  const isTop = y < 42;
  const wide = isTop ? 15.5 - (42 - y) * 0.13 : 15.5;
  const high = isTop ? 25 : 20;

  return ((x - MIDDLE) / wide) ** 2 + ((y - 42) / high) ** 2 <= 1;
};

export function drawEgg(
  context: CanvasRenderingContext2D,
  x: number,
  ground: number,
  scale: number,
  { tilt = 0, crack = 0, peek = false, night = 0 }: Egg = {},
) {
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);

  const tilted = (contains: Shape["contains"]): Shape => ({
    box: BOX,

    contains(x, y) {
      const wide = x - MIDDLE;
      const high = y - FOOT;

      return contains(MIDDLE + wide * cos + high * sin, FOOT - wide * sin + high * cos);
    },
  });

  const round = (x: number, y: number, wide: number, high = wide) =>
    tilted(oval(x, y, wide, high).contains);

  const parts: SpritePart[] = [
    { material: "shell", shape: tilted(isShell), group: "egg" },
    ...SPOTS.map(([x, y, radius, material]) => ({
      material,
      shape: round(x, y, radius),
      group: "egg",
      within: true,
    })),
  ];

  if (crack > 0) {
    const reach = crack * 17;
    const open = (Math.max(0, crack - 0.5) * 15) / 2;

    const gap = tilted((x, y) => {
      const edge = 38 + Math.abs(((x + 100) % 7) - 3.5) * 1.8;

      return (
        isShell(x, y) &&
        Math.abs(x - MIDDLE) < reach &&
        y > edge - 0.7 - open &&
        y < edge + 0.8 + open
      );
    });

    parts.push({ material: "dark", shape: gap, group: "gap" });
  }

  if (peek && crack > 0.68) {
    for (const eye of [46.5, 57.5]) {
      parts.push(
        { material: "white", shape: round(eye, 40.4, 3), group: `eye ${eye}` },
        { material: "dark", shape: round(eye + 0.6, 40.6, 1.6, 1.9), group: `pupil ${eye}` },
        { material: "white", shape: round(eye + 1.2, 39.6, 0.7), group: `glint ${eye}` },
      );
    }
  }

  drawSprite(context, parts, x, ground, scale, { night });
}

const TWIGS = 26;

/** A bowl of twigs around X, WIDTH cells wide. */
export function drawNest(
  context: CanvasRenderingContext2D,
  x: number,
  ground: number,
  width: number,
  night = 0,
) {
  const scale = width / 60;

  const bowl = polygon([
    [24, 50],
    [80, 50],
    [73, 62],
    [31, 62],
  ]);

  const twigs = Array.from({ length: TWIGS }, (_, twig): SpritePart => {
    const angle = Math.sin(twig * 12.9) * 0.5;
    const middleX = 27 + ((twig * 17) % 50);
    const middleY = 51 + ((twig * 7) % 10);
    const length = 6 + ((twig * 5) % 6);
    const wide = Math.cos(angle) * length;
    const high = Math.sin(angle) * length * 0.5;

    return {
      material: twig % 9 === 4 ? "fire" : twig % 7 === 3 ? "gold" : "twig",
      group: `twig ${twig}`,
      shape: tube([
        [middleX - wide, middleY - high, 1],
        [middleX + wide, middleY + high, 0.7],
      ]),
    };
  });

  drawSprite(
    context,
    [{ material: "twig", shape: bowl, group: "bowl" }, ...twigs],
    x,
    ground,
    scale,
    { night, detail: scale > 0.7 },
  );
}

/** How far an egg that is about to move leans, for a moment in every PERIOD seconds. */
export function wobble(time: number, period: number, speed: number, strength = 0.1): number {
  return time % period < 0.5 ? Math.sin(time * speed) * clamp(strength) : 0;
}
