import { clamp, ease, mix } from "../math";
import { drawRaptor } from "../raptor";
import { oval, polygon, rounded } from "../shapes";
import { CENTER, drawSprite, FEET, type SpritePart } from "../sprite";
import { drawBox, type Stage, VIOLET } from "./stage";

/** The ground, and a star between two flashes. */
const DIM = "#6d4bb0";

const X = CENTER;
const Y = FEET;

/** The rocket from the ground up, in the order in which its parts arrive. */
const STAGES: readonly (readonly SpritePart[])[] = [
  [
    {
      material: "body",
      group: "left fin",
      shape: polygon([
        [X - 8, Y - 16],
        [X - 16, Y - 6],
        [X - 16, Y],
        [X - 8, Y - 4],
      ]),
    },
    {
      material: "body",
      group: "right fin",
      shape: polygon([
        [X + 8, Y - 16],
        [X + 16, Y - 6],
        [X + 16, Y],
        [X + 8, Y - 4],
      ]),
    },
    {
      material: "shell",
      group: "engine",
      shape: polygon([
        [X - 9, Y - 18],
        [X + 9, Y - 18],
        [X + 7, Y - 3],
        [X - 7, Y - 3],
      ]),
    },
  ],
  [
    {
      material: "shell",
      group: "hull",
      shape: polygon([
        [X - 10, Y - 37],
        [X + 10, Y - 37],
        [X + 9, Y - 18],
        [X - 9, Y - 18],
      ]),
    },
    { material: "gold", group: "window", shape: oval(X, Y - 28, 5.4, 5.4) },
    { material: "ice", group: "window", shape: oval(X, Y - 28, 3.6, 3.6), within: true },
  ],
  [
    {
      material: "body",
      group: "nose",
      shape: rounded([
        [X, Y - 55],
        [X + 7, Y - 46],
        [X + 10, Y - 37],
        [X - 10, Y - 37],
        [X - 7, Y - 46],
      ]),
    },
  ],
];

/** Seconds: from one part to the next, how long it falls, the checks, the start, and the whole. */
const EVERY = 1.1;
const FALL = 0.5;
const CHECKED = 3.5;
const CHECK = 0.5;
const START = 5.4;
const AWAY = 7.6;
const LENGTH = 9.5;

const LAMPS = 3;
const STARS = [0.06, 0.17, 0.31, 0.43, 0.58, 0.71, 0.83, 0.94] as const;
const FIRE = ["#ffffff", "#ffe682", "#ffc93c", "#f7952f"] as const;

/** My work: something is put together part by part, every check turns green, and it takes off. */
export function drawLaunch({ view, time }: Stage) {
  const { context, width, height, ground } = view;
  const scale = Math.min(height / 88, width / 230);
  const now = time % LENGTH;
  const pad = Math.round(width * 0.36);
  const gone = clamp((now - START) / (AWAY - START));
  const high = gone * gone * (height + 60 * scale);

  context.clearRect(0, 0, width, height);
  drawStars({ view, time, scale });

  context.fillStyle = DIM;

  // The ground is only a line of light, so the picture has no frame.
  for (let x = 0; x < width; x += 6) context.fillRect(x, ground + 2, 3, 2);

  drawTower({ view, time, scale }, pad - 34 * scale, now);
  drawBox(view, pad - 18 * scale, ground - 4 * scale, 36 * scale, 4 * scale, VIOLET);

  if (now > START - 0.4) drawSmoke({ view, time, scale }, pad, now);

  if (gone < 1) {
    const feet = ground - 4 * scale - high;

    if (now > START) drawFire({ view, time, scale }, pad, feet);

    STAGES.forEach((parts, index) => {
      const fallen = ease(clamp((now - index * EVERY) / FALL));

      if (fallen === 0) return;

      const above = mix(height, 0, fallen);

      drawSprite(context, parts, pad, Math.round(feet - above), scale, { night: 0 });
    });
  }

  const isProud = now > START + 0.4;

  const pose = {
    stride: 0,
    sway: time * 1.8,
    look: isProud ? 0.9 : 0.5,
    jaw: isProud ? 0.6 : 0,
    blink: time % 3.3 < 0.12,
  };

  drawRaptor(context, Math.round(pad + 86 * scale), ground + 1, scale * 0.9, pose, {
    night: 0,
    flip: true,
  });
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

/** Beside the pad stands a tower with one lamp for each check. */
function drawTower({ view, scale }: Stage, x: number, now: number) {
  const { context, ground } = view;
  const size = Math.max(3, Math.round(scale * 6));
  const wide = size * 2;
  const tall = size * 8;
  const left = Math.round(x - wide / 2);

  drawBox(view, left, ground - tall, wide, tall, VIOLET);

  for (let lamp = 0; lamp < LAMPS; lamp += 1) {
    const isGreen = now > CHECKED + lamp * CHECK;

    context.fillStyle = isGreen ? "#6fe08c" : "#ff5c9f";

    context.fillRect(
      left + Math.round(size / 2),
      ground - tall + size * (1.5 + lamp * 2),
      size,
      size,
    );
  }
}

function drawFire({ view, time, scale }: Stage, x: number, feet: number) {
  const { context } = view;
  const cell = Math.max(1, Math.round(scale));

  for (let row = 0; row < 16; row += 1) {
    const flicker = Math.sin(time * 40 + row * 1.7) * 1.4;
    const half = Math.max(0, Math.round(6 - row * 0.36 + flicker)) * cell;

    context.fillStyle = FIRE[Math.min(FIRE.length - 1, Math.floor(row / 4))]!;
    context.fillRect(x - half, Math.round(feet + row * cell - 2 * cell), half * 2, cell);
  }
}

function drawSmoke({ view, scale }: Stage, x: number, now: number) {
  const { context, ground } = view;
  const age = clamp((now - START + 0.4) / 2.6);

  if (age >= 1) return;

  context.save();
  context.globalAlpha = 1 - age;

  for (let puff = 0; puff < 9; puff += 1) {
    const side = puff % 2 === 0 ? 1 : -1;
    const far = ease(age) * (12 + puff * 6) * scale;
    const size = Math.round((5 + ((puff * 5) % 6)) * scale * (0.6 + age * 0.6));

    context.fillStyle = puff % 3 === 0 ? "#ffffff" : puff % 3 === 1 ? "#e6d8ff" : "#b99bff";

    context.fillRect(
      Math.round(x + side * far - size / 2),
      Math.round(ground - size - ((puff * 3) % 7) * age * scale),
      size,
      size,
    );
  }

  context.restore();
}
