import { clamp, ease } from "../math";
import { drawRaptor } from "../raptor";
import { rock } from "../rocks";
import { PaintedSprites, type SpritePart } from "../sprite";
import { type Stage, within, YOUNG } from "./stage";

interface Loose {
  parts: SpritePart[];
  /** Where it lies, in units: from the middle of the pile, and above the ground. */
  x: number;
  y: number;
  /** The side to which it falls. */
  side: 1 | -1;
}

/** The three that stay, from below: each lies on the one before. */
const CALM = [
  { parts: rock(30, 14, 1), y: 0 },
  { parts: rock(21, 11, 2), y: 13 },
  { parts: rock(12, 9, 5), y: 23 },
];

/** What is piled up around them and is not needed, in the order in which it goes. */
const LOOSE: readonly Loose[] = [
  { parts: rock(9, 8, 7), x: 1, y: 47, side: 1 },
  { parts: rock(14, 9, 8), x: -2, y: 39, side: -1 },
  { parts: rock(18, 9, 9), x: 3, y: 31, side: 1 },
  { parts: rock(11, 10, 11), x: -14, y: 22, side: -1 },
  { parts: rock(11, 11, 12), x: 15, y: 21, side: 1 },
  { parts: rock(14, 12, 13), x: -18, y: 11, side: -1 },
  { parts: rock(15, 12, 14), x: 19, y: 10, side: 1 },
];

const LENGTH = 9;
const RETURN = 8.2;
const EVERY = 0.5;

const sprites = new PaintedSprites();

/** Simplicity Is Kind: a pile carries too much, rock after rock goes, and three stand calmly. */
export function drawSimple({ view, scale, time }: Stage) {
  const { context, width, ground, night } = view;
  const now = time % LENGTH;
  const x = width * 0.69;
  const isFull = now < 1.2 || now > RETURN + 0.6;
  const shake = isFull ? Math.sin(time * 13) * 0.5 * scale : 0;

  for (const { parts, y } of CALM) {
    sprites.draw(context, parts, x + shake * (y / 24), ground + 2 - y * scale, scale, night);
  }

  LOOSE.forEach((loose, index) => {
    drawLoose({ view, scale, time }, loose, x + shake, now - 1.2 - index * EVERY);
  });

  const isCalm = within(now, 5.6, RETURN);

  if (isCalm) drawSparkles({ view, scale, time }, x);

  const push = within(now, 1.1, 4.8)
    ? Math.max(0, Math.sin(((now - 1.1) / EVERY) * Math.PI * 2))
    : 0;

  const pose = {
    ...YOUNG,
    look: 0.4 + push * 0.4,
    sway: time * 2,
    jaw: push * 0.5,
    flap: isCalm && now < 6.4 ? 0.6 : 0,
    crouch: push * 0.15,
    blink: isCalm ? time % 2 < 0.5 : time % 3.1 < 0.12,
  };

  const feet = Math.round(width * 0.27 + push * 2);

  drawRaptor(context, feet, ground + 1, scale, pose, { night });
}

/** GONE counts the seconds since this rock was pushed off. */
function drawLoose({ view, scale, time }: Stage, loose: Loose, x: number, gone: number) {
  const { context, ground, height, night } = view;
  const now = time % LENGTH;
  const isBack = now >= RETURN;

  if (gone > 1.4 && !isBack) return;

  const fall = clamp(gone, 0, 3);
  const drop = (1 - ease((now - RETURN) / 0.6)) * height;
  const flight = fall * scale * 34 - fall * fall * scale * 75;
  const left = x + loose.x * scale + (isBack ? 0 : loose.side * fall * scale * 38);
  const feet = ground + 2 - loose.y * scale - (isBack ? drop : flight);

  if (feet > height + 20 * scale) return;

  sprites.draw(context, loose.parts, left, feet, scale, night);
}

function drawSparkles({ view, scale, time }: Stage, x: number) {
  const { brush, ground } = view;

  brush.color = "#ffffff";

  for (let index = 0; index < 3; index += 1) {
    const angle = time * 2 + index * 2.1;
    const left = x + Math.cos(angle) * 24 * scale;
    const top = ground - 27 * scale + Math.sin(angle * 1.3) * 12 * scale;

    brush.dot(left, top, 1, 3);
    brush.dot(left - 1, top + 1, 3);
  }
}
