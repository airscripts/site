import { type Beast, drawBeast } from "../world/beasts";
import { drawRaptor } from "../world/raptor";
import { BOSSES } from "./bosses";
import type { Creature } from "./creatures";
import type { Guest } from "./happenings";
import { paintHazard } from "./hazards";
import { drawGuest } from "./signs";

/** The size of a portrait in pixels. The page shows it larger. */
const WIDTH = 104;
const HEIGHT = 64;

const MIDDLE = WIDTH / 2;
const GROUND = HEIGHT - 5;

const isBeast = (creature: Creature): creature is Beast => creature in BOSSES;

/** Paints CREATURE as a whole, looking the way it does in the game. */
export function paintPortrait(canvas: HTMLCanvasElement, creature: Creature) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const context = canvas.getContext("2d")!;

  if (isBeast(creature)) return drawBeast(context, creature, 1, MIDDLE, GROUND, 0.52);

  switch (creature) {
    case "pyro":
      return drawRaptor(context, MIDDLE + 8, GROUND, 0.72, { stride: 0, look: 0.4 });
    case "chick":
      return drawRaptor(context, MIDDLE + 4, GROUND, 0.52, { age: 0, stride: 0, shell: true });
    case "ptero":
      return paintHazard(context, "low", MIDDLE, GROUND, 1.1, {
        frame: 1,
        night: 0,
        zone: "meadow",
      });
    default:
      return drawGuest(context, creature satisfies Guest, 1, MIDDLE, GROUND - 4, 1.5);
  }
}
