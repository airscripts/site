import { expect, it } from "vitest";

import { colorsAt } from "../world/palette";
import { FORESTS } from "../world/landscape";
import { type View } from "../world/view";
import { METER } from "./pace";
import { Border, zoneHill } from "./hills";
import { roadFrom } from "./saga";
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

it("turns one land of the story into the next", () => {
  const road = roadFrom(2);
  const speed = 0.16;
  const border = new Border({ ...view, width: 600 } as View, 1, speed, road);
  const columnOf = (meters: number) => 600 + meters * METER * speed;

  // The next land begins once its boss is there.
  road.zones[1]!.from = 370;

  expect(border.at(columnOf(300))).toMatchObject({ zone: "desert", amount: 1 });

  const { zone, before, amount } = border.at(columnOf(372));

  expect([zone, before]).toEqual(["pass", "desert"]);
  expect(amount).toBeGreaterThan(0);
  expect(amount).toBeLessThan(1);
  expect(border.at(columnOf(500))).toMatchObject({ zone: "pass", amount: 1 });
});
