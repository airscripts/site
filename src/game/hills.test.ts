import { expect, it } from "vitest";

import { colorsAt } from "../world/palette";
import { FORESTS } from "../world/landscape";
import { type View } from "../world/view";
import { zoneHill } from "./hills";
import { ZONES } from "./zones";

/** As much of a view as an outline needs. */
const view = { height: 300, unit: 3, colors: colorsAt(0) } as View;

const outlineOf = (zone: (typeof ZONES)[number]["name"]) =>
  Array.from({ length: 1_200 }, (_, at) => zoneHill(view, zone, FORESTS.hill, at * 3).top);

it("gives every land a skyline of its own", () => {
  const outlines = ZONES.map(({ name }) => outlineOf(name));

  expect(outlines.flat().every(Number.isFinite)).toBe(true);
  expect(new Set(outlines.map(String)).size).toBe(ZONES.length);
});

it("reaches the roof only in the cave", () => {
  for (const { name } of ZONES) {
    const reaches = outlineOf(name).some((top) => top < 0);

    expect(reaches, name).toBe(name === "cave");
  }
});
