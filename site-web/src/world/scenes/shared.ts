import { feather } from "../feather";
import { clamp, ease, mix } from "../math";
import { drawRaptor } from "../raptor";
import type { Place } from "../sky";
import { PaintedSprites } from "../sprite";
import { type Stage, within, YOUNG } from "./stage";

/** One of its own, which grows again. */
const FEATHER = feather("gold");

const LENGTH = 6;
const LEAVES = 1.2;
const ARRIVES = 2.6;
const ENDS = 5.2;
const GONE = 5.8;

const sprites = new PaintedSprites();

/** Shared Freely: a copy flies to the friend, and Pyro still has the first one. */
export function drawShared({ view, scale, time }: Stage) {
  const { context, brush, width, height, ground, night } = view;
  const now = time % LENGTH;
  const left = width * 0.5 - Math.min(width * 0.5 - scale * 30, scale * 52);
  const right = width - left;
  const unit = Math.max(1, Math.round(scale * 2));
  const radius = unit * 4;

  const above = ground - scale * 63;
  const first: Place = { x: left + scale * 21, y: above + Math.sin(time * 3) * 2 };
  const second: Place = { x: right - scale * 21, y: above + Math.sin(time * 3 + 1) * 2 };

  const isThrowing = within(now, 1, 1.5);
  const isHappy = within(now, ARRIVES, 4.2);
  const hop = isHappy ? Math.max(0, Math.sin((now - ARRIVES) * 6)) * scale * 6 : 0;

  const drawFeather = ({ x, y }: Place) => {
    sprites.draw(context, FEATHER, x, y + 11 * scale, scale * 0.95, night);
  };

  const drawGlow = ({ x, y }: Place) => {
    brush.faded(0.28, () => {
      brush.disc(Math.round(x), Math.round(y), Math.round(radius * 1.25), "#ffe57e");
    });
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

  drawGlow(first);
  drawFeather(first);

  const flown = clamp((now - LEAVES) / (ARRIVES - LEAVES));

  if (flown <= 0 || now >= GONE) return;

  const copy = onTheWay(flown);

  // It fades before the next one comes.
  context.save();
  context.globalAlpha = 1 - Math.round(clamp((now - ENDS) / (GONE - ENDS)) * 4) / 4;

  if (flown === 1 && now < ENDS) drawGlow(copy);

  drawFeather(copy);
  context.restore();

  if (flown === 1) return;

  for (let spark = 1; spark < 6; spark += 1) {
    const { x, y } = onTheWay(clamp(flown - spark * 0.06));

    brush.color = spark % 2 ? "#ffffff" : "#ffe57e";
    brush.dot(x, y + ((spark % 3) - 1) * 2);
  }
}
