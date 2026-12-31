import { type Beast, drawBeast, FACES } from "../world/beasts";
import { drawRaptor } from "../world/raptor";
import { oval, polygon, rounded, tube } from "../world/shapes";
import { CENTER, drawSprite, FEET, type Material, type SpritePart } from "../world/sprite";
import { createCanvas } from "../world/stamp";
import type { Hazard } from "./bodies";
import type { Guest } from "./happenings";
import { type Emblem, EMBLEMS } from "./emblems";
import { pixelFont } from "./font";
import { paintHazard } from "./hazards";
import { guestParts } from "./signs";

/** The metals, from what most will win to what hardly anybody has. */
export const TIERS = {
  bronze: { title: "Bronze", rarity: "Common" },
  silver: { title: "Silver", rarity: "Rare" },
  gold: { title: "Gold", rarity: "Epic" },
  platinum: { title: "Platinum", rarity: "Legendary" },
} as const;

export type Tier = keyof typeof TIERS;

/** What is shown in the bowl of a cup. */
export type Sign =
  | Emblem
  | { pyro: number }
  | { face: Beast }
  | { hazard: Hazard; size: number }
  | { guest: Guest; size: number };

export interface Trophy {
  tier: Tier;
  sign: Sign;
  /** A number on its foot. */
  plaque?: string;
}

/** The size of a trophy in pixels. */
export const TROPHY = 48;

const BOWL = { x: 24, y: 19, radius: 12.4 };

const X = CENTER;
const Y = FEET;

const cup = (metal: Material): SpritePart[] => {
  const part = (group: string, shape: SpritePart["shape"]): SpritePart => ({
    material: metal,
    group,
    shape,
  });

  const handle = (side: 1 | -1) =>
    part(
      `handle ${side}`,
      tube([
        [X + side * 14, Y - 37, 1.7],
        [X + side * 20, Y - 36, 1.8],
        [X + side * 21, Y - 28, 1.8],
        [X + side * 17, Y - 21, 1.7],
        [X + side * 11, Y - 18, 1.6],
      ]),
    );

  return [
    handle(-1),
    handle(1),
    part(
      "stem",
      tube([
        [X, Y - 14, 3.4],
        [X, Y - 6, 2.2],
      ]),
    ),
    part(
      "bowl",
      rounded([
        [X - 16, Y - 41],
        [X, Y - 42],
        [X + 16, Y - 41],
        [X + 15.6, Y - 24],
        [X + 9, Y - 14],
        [X, Y - 11],
        [X - 9, Y - 14],
        [X - 15.6, Y - 24],
      ]),
    ),
    part("rim", oval(X, Y - 41, 17, 1.9)),
    { material: "dark", group: "inside", shape: oval(X, Y - 26.5, 12.6, 12.6) },
    part(
      "foot",
      polygon([
        [X - 9, Y - 6],
        [X + 9, Y - 6],
        [X + 12, Y + 1],
        [X - 12, Y + 1],
      ]),
    ),
  ];
};

function paintSign(context: CanvasRenderingContext2D, sign: Sign) {
  const { x, y } = BOWL;

  if (typeof sign === "string")
    drawSprite(context, EMBLEMS[sign](), x, y + 20, 1, { detail: false });
  else if ("pyro" in sign) {
    drawRaptor(context, x + 1, y + 9, 0.24 + (1 - sign.pyro) * 0.07, {
      age: sign.pyro,
      stride: 0,
      shell: sign.pyro === 0,
    });
  } else if ("face" in sign) {
    const [faceX, faceY] = FACES[sign.face];
    const scale = 0.5;

    // It looks to the left, so what is ahead of its middle lies on that side.
    drawBeast(
      context,
      sign.face,
      1,
      x + (faceX - CENTER) * scale,
      y + (FEET - faceY) * scale,
      scale,
    );
  } else if ("hazard" in sign) {
    paintHazard(context, sign.hazard, x, y + 9, sign.size, { frame: 1, night: 0, zone: "desert" });
  } else drawSprite(context, guestParts(sign.guest, 1), x, y + 9, sign.size);
}

/** Draws TROPHY on a canvas of its size: in color when it is won, and as a shadow before that. */
export function paintTrophy(
  canvas: HTMLCanvasElement,
  { tier, sign, plaque }: Trophy,
  isWon = true,
) {
  canvas.width = TROPHY;
  canvas.height = TROPHY;

  const context = canvas.getContext("2d")!;
  const inner = createCanvas(TROPHY, TROPHY);

  drawSprite(context, cup(tier), TROPHY / 2, TROPHY - 3, 1, { detail: true });
  paintSign(inner, sign);

  // Only what lies in the bowl shows, with an edge on the grid.
  const image = inner.getImageData(0, 0, TROPHY, TROPHY);

  for (let at = 0; at < TROPHY * TROPHY; at += 1) {
    const far = Math.hypot((at % TROPHY) + 0.5 - BOWL.x, Math.floor(at / TROPHY) + 0.5 - BOWL.y);

    if (far > BOWL.radius) image.data[at * 4 + 3] = 0;
  }

  inner.putImageData(image, 0, 0);
  context.drawImage(inner.canvas, 0, 0);

  if (plaque) {
    const wide = plaque.length * 5 + 7;

    context.fillStyle = "#1d1238";
    context.fillRect(Math.round((TROPHY - wide) / 2), 35, wide, 12);
    context.font = pixelFont(10);
    context.textAlign = "center";
    context.fillStyle = "#ffffff";
    context.fillText(plaque, TROPHY / 2, 44);
  }

  if (!isWon) shadow(context);
}

/** Leaves only the grays, so what is still to be won looks like a promise. */
function shadow(context: CanvasRenderingContext2D) {
  const image = context.getImageData(0, 0, TROPHY, TROPHY);
  const { data } = image;

  for (let at = 0; at < data.length; at += 4) {
    const light = data[at]! * 0.3 + data[at + 1]! * 0.59 + data[at + 2]! * 0.11;

    data[at] = 58 + light * 0.36;
    data[at + 1] = 44 + light * 0.36;
    data[at + 2] = 84 + light * 0.36;
  }

  context.putImageData(image, 0, 0);
}
