import { clamp, ease, mix, noise } from "../math";
import { drawRaptor } from "../raptor";
import { rock } from "../rocks";
import { PaintedSprites } from "../sprite";
import type { Stage } from "./stage";

/** A star between two flashes, and the banks. */
const DIM = "#6d4bb0";
const BANK = "#4b2f86";
const GRASS = "#8353c6";
const WATER = "#2a1763";
const RIPPLES = ["#5b3fb0", "#8f6fe0", "#ffb3d3"] as const;

const STARS = [0.06, 0.17, 0.31, 0.43, 0.58, 0.71, 0.83, 0.94] as const;

/** The stones in the river: where they lie between its banks, and what each looks like. */
const STONES = [
  { at: 0.17, parts: rock(25, 13, 3) },
  { at: 0.5, parts: rock(28, 14, 4) },
  { at: 0.83, parts: rock(25, 13, 6) },
];

/** Seconds: when the first stone falls, how far apart they come, and how long each falls. */
const FIRST = 0.6;
const EVERY = 1;
const FALL = 0.45;

/** When the first small one sets off, how far apart they go, and how long one hop takes. */
const SETS_OFF = 4;
const APART = 0.9;
const HOP = 0.55;

const LENGTH = 12.5;
const ENDS = 11.6;

/** How high the banks are above the water, in units. */
const HIGH = 9;

const sprites = new PaintedSprites();

/** My work: Pyro makes a way out of an idea, stone by stone, and others get where they want to go. */
export function drawCrossing({ view, time }: Stage) {
  const { context, width, height, ground } = view;
  const scale = Math.min(height / 92, width / 235);
  const now = time % LENGTH;
  const middle = width / 2;

  /** The banks, and where a place between them is. */
  const left = middle - 62 * scale;
  const right = middle + 32 * scale;
  const across = (at: number) => mix(left, right, at);
  const top = ground - HIGH * scale;

  context.clearRect(0, 0, width, height);
  drawStars({ view, time, scale });
  drawWater({ view, time, scale }, left, right);

  STONES.forEach(({ at, parts }, index) => {
    const fallen = (now - FIRST - index * EVERY) / FALL;

    if (fallen <= 0) return;

    const sunk = ease((now - ENDS) / 0.8) * 20;
    const above = (1 - Math.min(1, fallen) ** 2) * height;
    const feet = ground + (4 + sunk) * scale - above;

    context.save();
    context.beginPath();
    context.rect(0, 0, width, ground + 1);
    context.clip();
    sprites.draw(context, parts, across(at), feet, scale, 0);
    context.restore();

    if (fallen >= 1)
      drawSplash({ view, time, scale }, across(at), now - FIRST - index * EVERY - FALL);
  });

  drawBanks({ view, time, scale }, left, right, top);

  const isDone = now > FIRST + STONES.length * EVERY;
  const lands = STONES.some((_, index) => Math.abs(now - FIRST - index * EVERY) < 0.3);

  const pose = {
    stride: 0,
    sway: time * 1.8,
    look: isDone ? 0.5 : 0.8,
    jaw: isDone && time % 2.4 < 0.5 ? 0.5 : 0,
    flap: lands ? 0.7 : 0,
    crouch: lands ? 0.15 : 0,
    blink: time % 3.3 < 0.12,
  };

  const pyro = Math.round(right + 50 * scale);

  drawRaptor(context, pyro, top + 1, scale * 0.86, pose, { night: 0, flip: true });

  for (let small = 0; small < 3; small += 1) drawSmall(small);

  /** One of those who use the way. It waits on the left bank, and hops from stone to stone. */
  function drawSmall(index: number) {
    const waits = left - (14 + index * 19) * scale;
    const gone = (now - SETS_OFF - index * APART) / HOP;
    const places = [
      waits,
      across(0.17),
      across(0.5),
      across(0.83),
      right + (30 - index * 11) * scale,
    ];
    const hop = clamp(Math.floor(gone), 0, places.length - 2);
    const part = clamp(gone - hop);
    const isMoving = gone > 0 && gone < places.length - 1;
    const on = (place: number) => (place > 0 && place < places.length - 1 ? 1.5 * scale : 0);

    const x = mix(places[hop]!, places[hop + 1]!, ease(part));
    const arc = isMoving ? Math.sin(part * Math.PI) * 13 * scale : 0;
    const feet = top + 1 + mix(on(hop), on(hop + 1), part) - arc;
    const fade = now > ENDS ? 1 - clamp((now - ENDS) / 0.6) : clamp(now / 0.4);

    context.save();
    context.globalAlpha = Math.round(fade * 4) / 4;

    drawRaptor(
      context,
      Math.round(x),
      feet,
      scale * 0.36,
      {
        age: 0,
        stride: isMoving ? 0.7 : 0,
        phase: isMoving ? part * Math.PI : 0,
        flap: isMoving ? 0.7 : 0,
        look: 0.4,
        sway: time * 2.4 + index,
        jaw: isMoving ? 0.4 : 0,
        blink: (time + index) % 2.9 < 0.12,
      },
      { night: 0 },
    );

    context.restore();
  }
}

function drawStars({ view, time }: Stage) {
  const { context, width, height } = view;

  STARS.forEach((at, index) => {
    const isLit = Math.sin(time * 1.4 + index * 2.3) > -0.4;
    const y = height * (((index * 37) % 40) / 100);

    context.fillStyle = isLit ? "#ffd447" : DIM;
    context.fillRect(Math.round(width * at), Math.round(y), 2, 2);
  });
}

function drawWater({ view, time }: Stage, left: number, right: number) {
  const { context, ground, height } = view;
  const from = Math.round(left);
  const wide = Math.round(right) - from;

  context.fillStyle = WATER;
  context.fillRect(from, ground - 1, wide, height);

  for (let ripple = 0; ripple < 22; ripple += 1) {
    const y = ground + Math.floor(noise(ripple + 3) * (height - ground));
    const long = 4 + Math.round(noise(ripple * 3) * 8);
    const x = (noise(ripple) * wide + time * (5 + noise(ripple * 7) * 5)) % (wide - long);

    context.fillStyle = RIPPLES[ripple % RIPPLES.length]!;
    context.fillRect(from + Math.round(x), y, long, 1);
  }
}

/** Two banks with grass, which fade out to the sides, so that the picture has no frame. */
function drawBanks({ view, scale }: Stage, left: number, right: number, top: number) {
  const { context, width, height } = view;
  const first = Math.round(top);

  for (let x = 0; x < width; x += 1) {
    const isLeft = x < left;

    if (!isLeft && x < right) continue;

    const edge = isLeft ? left - x : x - right;
    const round = Math.round(Math.max(0, 1 - edge / (5 * scale)) ** 2 * 4 * scale);
    const end = Math.min(x, width - x) / (26 * scale);

    for (let y = first + round; y < height; y += 1) {
      if (end < 1 && noise((x >> 1) * 7 + (y >> 1) * 131) > end) continue;

      context.fillStyle = y < first + round + 2 ? GRASS : BANK;
      context.fillRect(x, y, 1, 1);
    }

    const blade = noise(Math.floor(x / 3) + 9);

    if (end >= 1 && blade > 0.55) {
      context.fillStyle = GRASS;
      context.fillRect(x, first + round - Math.round(blade * (x % 3 === 1 ? 4 : 2)), 1, 4);
    }
  }
}

/** Drops that fly up where a stone fell AGE seconds ago. */
function drawSplash({ view, scale }: Stage, x: number, age: number) {
  if (age > 0.6) return;

  const { brush, ground } = view;

  brush.color = "#d9c6ff";

  for (let drop = 0; drop < 9; drop += 1) {
    const out = (drop - 4) * 3.4 * scale * (0.5 + age * 1.6);
    const high = (22 + (drop % 3) * 9) * age * scale - 70 * age * age * scale;

    brush.dot(x + out, ground - high, 2, 2);
  }
}
