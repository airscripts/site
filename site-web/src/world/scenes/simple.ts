import { clamp, ease } from "../math";
import { drawRaptor } from "../raptor";
import { drawBox, type Material, type Stage, within, YOUNG } from "./stage";

const PINK: Material = ["#ffb3d0", "#ff83ae", "#d23683", "#47134f"];
const VIOLET: Material = ["#b48be0", "#8353c6", "#5f36a4", "#1c0c42"];
const GOLD: Material = ["#fff3b0", "#ffc93c", "#f7952f", "#47134f"];
const CREAM: Material = ["#ffffff", "#ffecd2", "#f3a0ab", "#47134f"];

interface Extra {
  /** Its place and size, in units of the house: from its middle, and from the ground. */
  x: number;
  y: number;
  width: number;
  height: number;
  material: Material;
  /** The side to which it falls. */
  side: 1 | -1;
}

/** What the house carries and does not need, in the order in which it goes. */
const EXTRAS: readonly Extra[] = [
  { x: -15, y: 12, width: 9, height: 12, material: VIOLET, side: -1 },
  { x: 10, y: 9, width: 8, height: 9, material: GOLD, side: 1 },
  { x: 11, y: 18, width: 6, height: 9, material: PINK, side: 1 },
  { x: -13, y: 20, width: 6, height: 8, material: GOLD, side: -1 },
  { x: -4, y: 40, width: 8, height: 6, material: VIOLET, side: 1 },
  { x: -2.5, y: 47, width: 5, height: 7, material: PINK, side: 1 },
  { x: 7, y: 33, width: 6, height: 10, material: VIOLET, side: 1 },
];

const LENGTH = 9;
const RETURN = 8.2;

/** Simple First: a house carries too much, piece after piece goes, and the good part stays. */
export function drawSimple({ view, scale, time }: Stage) {
  const { context, width, ground, night } = view;
  const now = time % LENGTH;
  const x = width * 0.69;
  const unit = scale * 1.4;

  EXTRAS.forEach((extra, index) => {
    drawExtra({ view, scale, time }, extra, x, now - 1.2 - index * 0.5);
  });

  drawBox(view, x - 9 * unit, ground - 20 * unit, 18 * unit, 20 * unit, CREAM);
  drawBox(view, x - 3 * unit, ground - 11 * unit, 6 * unit, 11 * unit, VIOLET);
  drawBox(view, x + 4.4 * unit, ground - 15.5 * unit, 3 * unit, 3.4 * unit, GOLD);
  drawRoof({ view, scale, time }, x, unit);

  const isCalm = within(now, 5.6, RETURN);

  if (isCalm) drawSparkles({ view, scale, time }, x, unit);

  const push = within(now, 1.1, 4.8) ? Math.max(0, Math.sin(((now - 1.1) / 0.5) * Math.PI * 2)) : 0;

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

/** GONE counts the seconds since this piece was pushed off. */
function drawExtra({ view, scale, time }: Stage, extra: Extra, x: number, gone: number) {
  const { ground, height } = view;
  const now = time % LENGTH;
  const unit = scale * 1.4;
  const isBack = now >= RETURN;

  if (gone > 1.4 && !isBack) return;

  const fall = clamp(gone, 0, 3);
  const drop = (1 - ease((now - RETURN) / 0.6)) * height;
  const flight = fall * scale * 34 - fall * fall * scale * 62;
  const left = x + extra.x * unit + (isBack ? 0 : extra.side * fall * scale * 34);
  const top = ground - extra.y * unit - (isBack ? drop : flight);

  if (top >= ground + 20) return;

  const lowest = ground - extra.height * unit;

  drawBox(
    view,
    left,
    Math.min(top, lowest),
    extra.width * unit,
    extra.height * unit,
    extra.material,
  );
}

function drawRoof({ view }: Stage, x: number, unit: number) {
  const { context, ground } = view;

  for (let down = 0; down <= 15 * unit; down += 1) {
    const half = Math.round(down * 0.86) + 1;
    const y = Math.round(ground - 35 * unit + down);

    context.fillStyle = "#47134f";
    context.fillRect(Math.round(x) - half - 1, y, half * 2 + 2, 1);
    context.fillStyle = down < 2 ? "#ffb3d0" : "#fa5595";
    context.fillRect(Math.round(x) - half, y, half * 2, 1);
    context.fillStyle = "#d23683";
    context.fillRect(Math.round(x + half * 0.3), y, Math.round(half * 0.7), 1);
  }
}

function drawSparkles({ view, time }: Stage, x: number, unit: number) {
  const { brush, ground } = view;

  brush.color = "#ffffff";

  for (let index = 0; index < 3; index += 1) {
    const angle = time * 2 + index * 2.1;
    const left = x + Math.cos(angle) * 20 * unit;
    const top = ground - 26 * unit + Math.sin(angle * 1.3) * 9 * unit;

    brush.dot(left, top, 1, 3);
    brush.dot(left - 1, top + 1, 3);
  }
}
