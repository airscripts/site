import { drawRaptor } from "../world/raptor";
import { oval, polygon } from "../world/shapes";
import { CENTER, drawSprite, FEET, type SpritePart } from "../world/sprite";
import type { Hazard } from "./bodies";
import type { Power } from "./course";
import type { Guest, Happening } from "./happenings";
import { paintHazard } from "./hazards";
import { feather, guestParts, token } from "./signs";

/** What stands beside a message, drawn like everything on the way. */
export type Icon =
  | { kind: "power"; power: Power }
  | { kind: "spell"; spell: Happening }
  | { kind: "guest"; guest: Guest }
  | { kind: "medal" }
  | { kind: "feather" }
  | { kind: "egg" }
  /** Pyro at an AGE from 0 to 1. */
  | { kind: "pyro"; age: number };

/** The size of an icon in pixels. The page shows each of them larger. */
const ICON = 36;

const MIDDLE = ICON / 2;

const X = CENTER;
const Y = FEET;

/** A gold medal on a ribbon, with a feather. */
const medal = (): SpritePart[] => [
  {
    material: "body",
    group: "left",
    shape: polygon([
      [X - 10, Y - 14],
      [X - 2, Y - 11],
      [X - 5, Y + 1],
      [X - 8, Y - 2],
      [X - 12, Y - 1],
    ]),
  },
  {
    material: "body",
    group: "right",
    shape: polygon([
      [X + 10, Y - 14],
      [X + 2, Y - 11],
      [X + 5, Y + 1],
      [X + 8, Y - 2],
      [X + 12, Y - 1],
    ]),
  },
  { material: "gold", group: "coin", shape: oval(X, Y - 17, 11.5, 11.5) },
  { material: "fire", group: "coin", shape: oval(X, Y - 17, 8.4, 8.4), within: true },
  {
    material: "white",
    group: "star",
    shape: polygon(
      Array.from({ length: 10 }, (_, point) => {
        const angle = (point / 10) * Math.PI * 2 - Math.PI / 2;
        const far = point % 2 === 0 ? 7 : 3;

        return [X + Math.cos(angle) * far, Y - 17 + Math.sin(angle) * far] as const;
      }),
    ),
  },
];

const fog = (): SpritePart[] =>
  [
    [X - 5, Y - 18, 9],
    [X + 5, Y - 11, 10],
    [X - 3, Y - 4, 9],
  ].map(([x, y, wide], index) => ({
    material: "ice",
    group: `cloud ${index}`,
    shape: oval(x!, y!, wide!, 3.4),
  }));

const moon = (): SpritePart[] => [
  { material: "shell", group: "moon", shape: oval(X, Y - 11, 12, 12) },
  { material: "gold", group: "moon", shape: oval(X - 4, Y - 14, 3, 3), within: true },
  { material: "gold", group: "moon", shape: oval(X + 4, Y - 8, 2.4, 2.4), within: true },
  { material: "gold", group: "moon", shape: oval(X + 3, Y - 17, 1.6, 1.6), within: true },
];

const egg = (): SpritePart[] => [
  { material: "shell", group: "egg", shape: oval(X, Y - 11, 9, 12) },
  { material: "gold", group: "egg", shape: oval(X - 4, Y - 15, 2.6, 2.6), within: true },
  { material: "body", group: "egg", shape: oval(X + 3.6, Y - 9, 3, 3), within: true },
  { material: "body", group: "egg", shape: oval(X - 3, Y - 4, 2, 2), within: true },
];

/** The events that show something from the way, and how large it fits. */
const FROM_THE_WAY: Partial<Record<Happening, readonly [hazard: Hazard, scale: number]>> = {
  eruption: ["meteor", 0.8],
  flock: ["low", 0.8],
  stampede: ["roller", 1.2],
};

export function paintIcon(canvas: HTMLCanvasElement, icon: Icon) {
  canvas.width = ICON;
  canvas.height = ICON;

  const context = canvas.getContext("2d")!;
  const draw = (parts: SpritePart[], scale: number, ground = ICON - 5) =>
    drawSprite(context, parts, MIDDLE, ground, scale);

  switch (icon.kind) {
    case "power":
      return draw(token(icon.power), 1.3, MIDDLE + 14);
    case "guest":
      return draw(guestParts(icon.guest, 1), 0.9, icon.guest === "golden" ? ICON - 6 : ICON - 3);
    case "medal":
      return draw(medal(), 1.1);
    case "pyro":
      return drawRaptor(context, MIDDLE + 2, ICON - 4, 0.3, { age: icon.age, stride: 0 });
    case "feather":
      return draw(feather(), 1.3);
    case "egg":
      return draw(egg(), 1.25, ICON - 4);
    case "spell": {
      const found = FROM_THE_WAY[icon.spell];

      if (found) {
        const look = { frame: 1, night: 0, zone: "desert" } as const;

        return paintHazard(context, found[0], MIDDLE, ICON - 4, found[1], look);
      }

      const parts = { storm: feather, fog, moon }[icon.spell as "storm" | "fog" | "moon"];

      return draw(parts(), 1.2);
    }
  }
}
