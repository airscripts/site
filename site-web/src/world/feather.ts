import { oval, rounded, tube } from "./shapes";
import { CENTER, FEET, type Material, type SpritePart } from "./sprite";

const X = CENTER;
const Y = FEET;

/** One feather of MATERIAL that bends in the wind, with its quill down. */
export const feather = (material: Material = "body"): SpritePart[] => {
  const shaft = tube([
    [X - 7, Y, 0.8],
    [X - 3, Y - 8, 0.8],
    [X + 5, Y - 18, 0.6],
  ]);

  const vane = rounded([
    [X - 5, Y - 4],
    [X - 8, Y - 10],
    [X - 5, Y - 17],
    [X + 2, Y - 22],
    [X + 9, Y - 23],
    [X + 8, Y - 15],
    [X + 3, Y - 8],
  ]);

  // Small cuts at the rim, as in a real feather.
  const cut = (x: number, y: number, toX: number, toY: number): SpritePart => ({
    material: "white",
    group: "vane",
    within: true,
    shape: tube([
      [x, y, 0.6],
      [toX, toY, 0.6],
    ]),
  });

  return [
    { material, group: "vane", shape: vane },
    {
      material: material === "gold" ? "white" : "gold",
      group: "vane",
      within: true,
      shape: oval(X + 8, Y - 22, 6, 6),
    },
    cut(X + 8, Y - 13, X + 4, Y - 13),
    cut(X - 8, Y - 13, X - 4, Y - 12),
    { material: "white", group: "vane", within: true, shape: shaft },
    {
      material: "white",
      group: "quill",
      shape: tube([
        [X - 7, Y, 0.9],
        [X - 5, Y - 4, 0.9],
      ]),
    },
  ];
};
