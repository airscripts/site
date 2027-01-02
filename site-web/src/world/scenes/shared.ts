import { clamp, ease, mix } from "../math";
import { drawRaptor } from "../raptor";
import { oval, polygon, rounded, tube } from "../shapes";
import type { Place } from "../sky";
import { CENTER, FEET, PaintedSprites, type SpritePart } from "../sprite";
import { type Stage, within, YOUNG } from "./stage";

const X = CENTER;
const Y = FEET;

/** The middle of the glass above the foot of the bulb. */
const GLASS = 17;

/** An idea that has just come. */
const BULB: readonly SpritePart[] = [
  {
    material: "silver",
    group: "base",
    shape: polygon([
      [X - 4, Y - 7],
      [X + 4, Y - 7],
      [X + 3.4, Y - 1.6],
      [X + 1.6, Y],
      [X - 1.6, Y],
      [X - 3.4, Y - 1.6],
    ]),
  },
  {
    material: "dark",
    group: "base",
    within: true,
    shape: tube([
      [X - 5, Y - 3, 0.5],
      [X + 5, Y - 3.8, 0.5],
    ]),
  },
  { material: "gold", group: "glass", shape: oval(X, Y - GLASS, 9, 9) },
  {
    material: "gold",
    group: "glass",
    shape: rounded([
      [X - 7.4, Y - 13],
      [X + 7.4, Y - 13],
      [X + 4, Y - 6.5],
      [X - 4, Y - 6.5],
    ]),
  },
  {
    material: "fire",
    group: "glass",
    within: true,
    shape: tube([
      [X - 2, Y - 6, 0.6],
      [X - 3.4, Y - 14, 0.6],
      [X, Y - 11.5, 0.6],
      [X + 3.4, Y - 14, 0.6],
      [X + 2, Y - 6, 0.6],
    ]),
  },
  { material: "white", group: "glass", within: true, shape: oval(X - 4, Y - 21, 2, 2.6) },
];

/** Where the rays of a bulb point, all but down to the head below it. */
const RAYS = [-180, -135, -90, -45, 0].map((degrees) => (degrees * Math.PI) / 180);

const LENGTH = 6;
const LEAVES = 1.2;
const ARRIVES = 2.6;
const ENDS = 5.2;
const GONE = 5.8;

const sprites = new PaintedSprites();

/** Shared Freely: an idea flies to the friend, and Pyro still has it too. */
export function drawShared({ view, scale: full, time }: Stage) {
  const { context, brush, width, height, ground, night } = view;
  const now = time % LENGTH;

  // Both are a little smaller than elsewhere, so the ideas have room above them.
  const scale = full * 0.86;
  const bulb = scale * 0.64;

  const left = width * 0.5 - Math.min(width * 0.5 - scale * 30, scale * 52);
  const right = width - left;
  const isThrowing = within(now, 1, 1.5);
  const isHappy = within(now, ARRIVES, 4.2);
  const hop = isHappy ? Math.max(0, Math.sin((now - ARRIVES) * 6)) * scale * 6 : 0;

  const above = ground - scale * 70;
  const first: Place = { x: left + scale * 21, y: above + Math.sin(time * 3) * 2 };
  const second: Place = { x: right - scale * 21, y: above + Math.sin(time * 3 + 1) * 2 - hop };

  const drawBulb = ({ x, y }: Place) => {
    // It shines, so the night does not make it darker.
    sprites.draw(context, BULB, x, y + 13 * bulb, bulb, 0);
  };

  const drawRays = ({ x, y }: Place) => {
    const middle = Math.round(y) + (13 - GLASS) * bulb;
    const from = bulb * (13 + (Math.sin(time * 5) > 0 ? 1.4 : 0));
    const size = Math.max(1, Math.round(bulb * 1.4));

    brush.color = night > 0.5 ? "#ffe57e" : "#ffffff";

    for (const angle of RAYS) {
      for (let step = 0; step < 2; step += 1) {
        const far = from + step * size;

        context.fillRect(
          Math.round(x + Math.cos(angle) * far - size / 2),
          Math.round(middle + Math.sin(angle) * far - size / 2),
          size,
          size,
        );
      }
    }
  };

  /** Where the copy is after PART of its way. */
  const onTheWay = (part: number): Place => {
    const t = ease(part);

    return {
      x: mix(first.x, second.x, t),
      y: mix(first.y, second.y, t) - Math.sin(t * Math.PI) * height * 0.16,
    };
  };

  const giver = {
    ...YOUNG,
    look: 0.5,
    sway: time * 2,
    flap: isThrowing ? 0.7 : 0,
    jaw: isThrowing ? 0.5 : 0,
    blink: time % 3 < 0.12,
  };

  const friend = {
    ...YOUNG,
    look: 0.5,
    sway: time * 2 + 2,
    flap: isHappy ? 0.6 : 0,
    jaw: isHappy ? 0.5 : 0,
    blink: time % 3.7 < 0.12,
  };

  drawRaptor(context, Math.round(left), ground + 1, scale, giver, { night });

  drawRaptor(context, Math.round(right), ground + 1 - hop, scale, friend, { night, flip: true });

  drawRays(first);
  drawBulb(first);

  const flown = clamp((now - LEAVES) / (ARRIVES - LEAVES));

  if (flown <= 0 || now >= GONE) return;

  const copy = onTheWay(flown);

  // It fades before the next one comes.
  context.save();
  context.globalAlpha = 1 - Math.round(clamp((now - ENDS) / (GONE - ENDS)) * 4) / 4;

  if (flown === 1 && now < ENDS) drawRays(copy);

  drawBulb(copy);
  context.restore();

  if (flown === 1) return;

  for (let spark = 1; spark < 6; spark += 1) {
    const { x, y } = onTheWay(clamp(flown - spark * 0.06));

    brush.color = spark % 2 ? "#ffffff" : "#ffe57e";
    brush.dot(x, y + ((spark % 3) - 1) * 2);
  }
}
