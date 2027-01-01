import { polygon, tube } from "../world/shapes";
import { SIGNS } from "../world/signs";
import { CENTER, drawSprite, FEET, type SpritePart } from "../world/sprite";
import { paintIcon } from "./icons";

const X = CENTER;
const Y = FEET;

/** The size of a drawing in its own pixels. The page shows it as it is, or twice as large. */
const SIZE = 36;

const box = (left: number, top: number, right: number, bottom: number) =>
  polygon([
    [X + left, Y + top],
    [X + right, Y + top],
    [X + right, Y + bottom],
    [X + left, Y + bottom],
  ]);

const crown: readonly SpritePart[] = [
  {
    material: "gold",
    group: "crown",
    shape: polygon([
      [X - 12, Y - 19],
      [X - 6, Y - 12],
      [X, Y - 22],
      [X + 6, Y - 12],
      [X + 12, Y - 19],
      [X + 10, Y - 2],
      [X - 10, Y - 2],
    ]),
  },
  { material: "body", group: "crown", shape: box(-10, -6.5, 10, -3.5), within: true },
];

const bars: readonly SpritePart[] = [
  { material: "gold", group: "low", shape: box(-12, -9, -5, 0) },
  { material: "body", group: "middle", shape: box(-3.5, -15, 3.5, 0) },
  { material: "wing", group: "high", shape: box(5, -22, 12, 0) },
];

const cup: readonly SpritePart[] = [
  {
    material: "gold",
    group: "handles",
    shape: tube([
      [X - 7, Y - 19, 1.3],
      [X - 12, Y - 18, 1.3],
      [X - 11, Y - 12, 1.3],
      [X - 5, Y - 10, 1.3],
    ]),
  },
  {
    material: "gold",
    group: "handles",
    shape: tube([
      [X + 7, Y - 19, 1.3],
      [X + 12, Y - 18, 1.3],
      [X + 11, Y - 12, 1.3],
      [X + 5, Y - 10, 1.3],
    ]),
  },
  {
    material: "gold",
    group: "cup",
    shape: polygon([
      [X - 8, Y - 22],
      [X + 8, Y - 22],
      [X + 7, Y - 12],
      [X + 2, Y - 8],
      [X + 2, Y - 4],
      [X - 2, Y - 4],
      [X - 2, Y - 8],
      [X - 7, Y - 12],
    ]),
  },
  { material: "wing", group: "foot", shape: box(-7, -4, 7, 0) },
];

const DRAWN = { leaderboard: crown, stats: bars, awards: cup, settings: SIGNS.gears };

export type Tile = keyof typeof DRAWN | "nest" | "guide";

/** What stands on each small tile of the main menu. */
export function paintTile(canvas: HTMLCanvasElement, tile: Tile) {
  if (tile === "nest") return paintIcon(canvas, { kind: "egg" });
  if (tile === "guide") return paintIcon(canvas, { kind: "boss", boss: "ptera" });

  canvas.width = SIZE;
  canvas.height = SIZE;
  drawSprite(canvas.getContext("2d")!, DRAWN[tile], SIZE / 2, SIZE - 4, 1.2);
}
