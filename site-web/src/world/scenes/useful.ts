import { clamp } from "../math";
import { drawRaptor } from "../raptor";
import { oval, rounded, tube } from "../shapes";
import { CENTER, FEET, PaintedSprites, type SpritePart } from "../sprite";
import { drawPicture, type Stage, within, YOUNG } from "./stage";

const X = CENTER;
const Y = FEET;

/** A tall stone with a smooth face to write on, moss on its shoulder, and grass at its foot. */
const STONE: readonly SpritePart[] = [
  {
    material: "stone",
    group: "stone",
    shape: rounded([
      [X - 21, Y - 1],
      [X - 24, Y - 20],
      [X - 21, Y - 36],
      [X - 9, Y - 43],
      [X + 9, Y - 43],
      [X + 21, Y - 36],
      [X + 24, Y - 18],
      [X + 20, Y - 1],
    ]),
  },
  {
    material: "wing",
    group: "stone",
    within: true,
    shape: rounded([
      [X - 16, Y - 8],
      [X - 18, Y - 22],
      [X - 15, Y - 34],
      [X + 1, Y - 37],
      [X + 15, Y - 34],
      [X + 17, Y - 20],
      [X + 15, Y - 8],
      [X, Y - 7],
    ]),
  },
  { material: "leaf", group: "stone", within: true, shape: oval(X - 17, Y - 40, 11, 5) },
  { material: "leaf", group: "stone", within: true, shape: oval(X + 23, Y - 6, 5, 7) },
  {
    material: "dark",
    group: "stone",
    within: true,
    shape: tube([
      [X + 21, Y - 34, 0.5],
      [X + 18, Y - 29, 0.6],
      [X + 20, Y - 24, 0.4],
    ]),
  },
];

/** What Pyro scratches: a prompt, which turns into a smile once it works. */
const PROMPT = ["a......", ".a.....", "..a....", ".a.....", "a...bbb"];
const COLORS = { a: "#ffd447", b: "#ff85b7" };

const SMILE = ["a.....a", "a.....a", ".......", "a.....a", ".a...a.", "..aaa.."];

const LENGTH = 9;
const FADES = 8.5;
const WRITTEN = 3.8;
const WORKS = 4.3;

/** How fast the small one hops, and when it is back on the stone after the last of its hops. */
const HOPS = 4.2;
const LANDS = WORKS + (5 * Math.PI) / HOPS;

const sprites = new PaintedSprites();

/** Happiness Through Code: Pyro scratches a prompt into a stone, it turns into a smile, and a small one
 * hops for joy. */
export function drawUseful({ view, scale, time }: Stage) {
  const { context, width, ground, night } = view;
  const now = time % LENGTH;
  const isWriting = now < WRITTEN;
  const isHappy = within(now, WORKS, LANDS);
  const hop = isHappy ? Math.abs(Math.sin((now - WORKS) * HOPS)) : 0;
  const x = Math.round(width * 0.7);
  const size = Math.max(2, Math.round(scale * 3.4));

  sprites.draw(context, STONE, x, ground + 3, scale, night);

  const isDone = now >= WORKS;
  const picture = isDone ? SMILE : PROMPT;
  // The smile goes row by row, and leaves the stone empty for the next prompt.
  const written = isDone ? 1 - (now - FADES) / (LENGTH - FADES) : now / WRITTEN;
  const rows = picture.map((row, index) => {
    const part = clamp(written * picture.length - index);

    return row.slice(0, Math.ceil(row.length * part));
  });

  const top = ground - 22 * scale - (picture.length / 2) * size;

  drawPicture(view, rows, x - 3.5 * size, top, size, COLORS);

  const scratch = isWriting ? Math.sin(time * 16) : 0;

  const pose = {
    ...YOUNG,
    look: isWriting ? 0.6 : 0.4,
    sway: time * 2,
    crouch: isWriting ? 0.1 + scratch * 0.04 : 0,
    flap: isWriting ? 0.35 + scratch * 0.2 : isHappy ? 0.4 : 0,
    jaw: isHappy ? 0.5 : 0,
    blink: time % 3.1 < 0.12,
  };

  drawRaptor(context, Math.round(width * 0.27), ground + 1, scale, pose, { night });

  const small = {
    age: 0,
    stride: 0,
    look: -0.3,
    sway: time * 2.6,
    flap: hop * 0.8,
    jaw: hop > 0.3 ? 0.6 : 0,
    blink: time % 2.7 < 0.12,
  };

  // It sits on the stone, where it sees everything.
  const feet = ground - 40 * scale - hop * 8 * scale;

  drawRaptor(context, x + 2, feet, scale * 0.42, small, {
    night,
    flip: true,
  });
}
