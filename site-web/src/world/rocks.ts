import { noise } from "./math";
import { oval, type Point, rounded, tube } from "./shapes";
import { CENTER, FEET, type SpritePart } from "./sprite";

/** A rock that lies on the ground, WIDE and HIGH in units, with edges of its own for each SEED. */
export function rock(wide: number, high: number, seed: number): SpritePart[] {
  const corners = 9;
  const middle = FEET - high / 2;

  const outline = Array.from({ length: corners }, (_, corner): Point => {
    const angle = (corner / corners) * Math.PI * 2;
    const far = 0.88 + noise(corner + seed * 11) * 0.16;
    // It is flat below, where it lies.
    const y = middle + Math.sin(angle) * (high / 2) * far;

    return [CENTER + Math.cos(angle) * (wide / 2) * far, Math.min(FEET - 0.4, y)];
  });

  const crack = tube([
    [CENTER + wide * 0.16, middle - high * 0.3, 0.5],
    [CENTER + wide * 0.08, middle - high * 0.06, 0.6],
    [CENTER + wide * 0.17, middle + high * 0.16, 0.4],
  ]);

  return [
    { material: "stone", group: "rock", shape: rounded(outline) },
    { material: "wing", group: "rock", shape: crack, within: true },
    {
      material: "leaf",
      group: "rock",
      shape: oval(CENTER - wide * 0.24, middle - high * 0.44, wide * 0.2, high * 0.16),
      within: true,
    },
  ];
}
