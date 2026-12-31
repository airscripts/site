import { Lava } from "../../game/lava";
import { feather } from "../../game/signs";
import { clamp } from "../math";
import { drawForest } from "../plants";
import { drawRaptor } from "../raptor";
import { oval } from "../shapes";
import { CENTER, drawSprite, FEET, type SpritePart } from "../sprite";
import { drawTurf, type Stage } from "./stage";

/** Units that the ground moves in a second, and how far apart the rocks lie. */
const SPEED = 150;
const APART = 420;

/** How long a jump lasts, in units of the ground, and how high it goes. */
const LEAP = 190;
const HIGH = 46;

const ROCK: readonly SpritePart[] = [
  { material: "stone", group: "rock", shape: oval(CENTER, FEET - 8, 12, 9) },
  { material: "stone", group: "small", shape: oval(CENTER + 11, FEET - 4, 7, 5) },
];

const FEATHER = feather(true);

const lava = new Lava();

/** What waits at /game/: Pyro runs from the lava, and jumps for the feathers over a rock. */
export function drawChase({ view, time }: Stage) {
  const { context, width, height, ground, night } = view;
  const scale = Math.min(height / 270, width / 190);
  const stand = width * (view.narrow ? 0.55 : 0.66);
  const gone = time * SPEED;

  view.offset = gone * scale;

  drawForest(view, {
    layer: "hill",
    base: 0.66,
    hills: 0.05,
    length: 34,
    speed: 0.12,
    seed: 4,
    crown: 12,
  });

  drawForest(view, {
    layer: "wood",
    base: 0.78,
    hills: 0.03,
    length: 24,
    speed: 0.3,
    seed: 8,
    crown: 10,
  });

  drawTurf(view);

  /** How far the nearest rock is ahead of Pyro, from half of the way before it to half behind. */
  const ahead = ((((-gone % APART) + APART * 1.5) % APART) - APART / 2) as number;
  const leap = clamp(ahead / -LEAP + 0.5);
  const lift = Math.sin(leap * Math.PI);

  const first = Math.floor((-stand / scale - ahead) / APART);
  const last = Math.ceil(((width - stand) / scale - ahead) / APART);

  for (let rock = first; rock <= last; rock += 1) {
    const x = ahead + rock * APART;

    drawSprite(context, ROCK, stand + x * scale, ground + 1, scale, { night });

    for (const side of [-1, 0, 1]) {
      const isTaken = x + side * 26 < 8;

      if (isTaken) continue;

      const above = 62 - Math.abs(side) * 7 + Math.sin(time * 4 + side) * 1.5;

      drawSprite(context, FEATHER, stand + (x + side * 26) * scale, ground - above * scale, scale, {
        night,
      });
    }
  }

  const isUp = lift > 0.02;

  const pose = {
    phase: isUp ? 0.6 : (gone * Math.PI) / 44,
    stride: isUp ? 0.7 : 1,
    flap: lift * 0.7,
    jaw: isUp ? 0.5 : 0.15,
    blink: time % 3.1 < 0.1,
  };

  drawRaptor(context, Math.round(stand), ground + 1 - lift * HIGH * scale, scale, pose, { night });

  lava.front = Math.max(10, stand / scale - 118) + Math.sin(time * 0.7) * 8;
  lava.draw(view, scale, time);
}
