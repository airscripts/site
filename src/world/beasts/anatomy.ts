import type { Reading } from "../flow";
import { clamp, cycle, ease, fraction, mix } from "../math";
import {
  bend,
  between,
  claw,
  DARKEST,
  flat,
  light,
  limb,
  lit,
  type Part,
  shade,
} from "../raptor/parts";
import { EMPTY, ink, LINE } from "../raptor/skins";
import { type Joint, oval, type Point, polygon, rounded } from "../shapes";

/** Where an animal is in its step: a whole turn is 1. */
export interface Moment {
  turn: number;
}

export const GROUND = 61.6;

export const wave = (turn: number, shift = 0) => Math.sin((turn + shift) * Math.PI * 2);

interface Hide {
  /** From which height on the belly begins, from -1, the back, to 1, below. */
  belly?: (along: number) => number;
  /** How much darker a place is than the skin around it, or another ink for it. */
  mark?: (at: Reading, tone: number, dither: number) => number | undefined;
  darker?: number;
}

/** Skin in one piece, with a light belly and whatever pattern it has. */
export const hide =
  ({ belly, mark, darker = 0 }: Hide) =>
  (at: Reading, dither: number): number => {
    if (at.out > 1) return EMPTY;

    if (belly && at.normalY > belly(at.along)) {
      const tone = shade(at.normalY * 0.93 - at.normalX * 0.3 - 0.42, dither);

      return ink("cream", Math.min(DARKEST, tone + darker));
    }

    const tone = Math.min(DARKEST, light(at, dither) + darker);

    return mark?.(at, tone, dither) ?? ink("pink", tone);
  };

/** Stripes that begin at the back and taper towards the belly. */
export const stripes =
  (apart: number, deepest: number, from = 0, to = 1) =>
  ({ along, distance, normalY }: Reading, tone: number) => {
    if (along < from || along > to) return undefined;

    const deep = [deepest, deepest - 0.35, deepest - 0.12][Math.floor(distance / apart) % 3]!;
    const half = 0.27 * clamp((deep - normalY) / (deep + 1));

    return Math.abs(fraction(distance / apart + normalY * 0.12) - 0.5) < half
      ? ink("violet", Math.min(DARKEST, tone + 1))
      : undefined;
  };

/** Where the foot is during a step: on the ground in the first half, in the air in the second. */
function footAt(turn: number, reach: number, rise: number) {
  const step = fraction(turn);
  const isDown = step < 0.5;
  const half = isDown ? step * 2 : (step - 0.5) * 2;

  return {
    ahead: isDown ? mix(reach / 2, -reach / 2, half) : mix(-reach / 2, reach / 2, ease(half)),
    lift: isDown ? 0 : Math.sin(Math.PI * half ** 0.8) * rise,
  };
}

interface Leg extends Moment {
  hip: Point;
  behind: boolean;
  /** How strong it is, where 1 fits an animal as tall as the stage. */
  size: number;
  mark?: Hide["mark"];
}

const HEEL = [-0.36, -0.26, -0.1, 0.2, 0.62, 0.92, 0.76, 0.06];
const TOES = [-0.1, 0, 0, 0.1, 0.6, 0.95, 0.6, -0.16];

/** The leg of one who walks on two: a mighty thigh, a slim shank, and three toes with claws. */
export function strider({ hip, turn, behind, size, mark }: Leg): Part[] {
  const darker = behind ? 2 : 0;
  const { ahead, lift } = footAt(turn, 30 * size, 13 * size);
  const heel = cycle(HEEL, turn);
  const toe = cycle(TOES, turn);
  const shank = 14 * size;

  const foot: Point = [hip[0] + 3 + ahead, GROUND - 2 - lift - (behind ? 1.4 : 0)];
  const ankle: Point = [foot[0] + Math.sin(heel) * shank, foot[1] - Math.cos(heel) * shank];
  const knee = bend(hip, ankle, 21 * size, 21 * size);

  const onFoot = (far: number, above: number, radius: number): Joint => [
    foot[0] + Math.cos(toe) * far + Math.sin(toe) * above,
    foot[1] + Math.sin(toe) * far - Math.cos(toe) * above,
    radius,
  ];

  const toes = [
    [2.2, 4.4],
    [6.8, 2.8],
    [11.4, 0.6],
  ].flatMap(([far = 0, up = 0], index) => [
    claw(
      [
        onFoot(far + 1, up, 1.7),
        onFoot(far + 3.4, up - 0.2, 1.4),
        onFoot(far + 5.6, up - 1.6, 0.4),
      ],
      darker + (index < 2 ? 1 : 0),
    ),
    limb(
      [
        [...onFoot(-1, 1.6, 2.4)],
        [...onFoot(far * 0.6, up + 0.9, 2.5)],
        [...onFoot(far + 1.4, up + 0.3, 2)],
      ],
      12,
      lit("pink", Math.min(3, darker + (index < 2 ? 1 : 0))),
      { outlined: !behind },
    ),
  ]);

  const leg = limb(
    [
      [hip[0] - 3 * size, hip[1] - 9 * size, 6 * size],
      [hip[0] - 1 * size, hip[1] - 1 * size, 12 * size],
      [hip[0] + 1.5 * size, hip[1] + 5 * size, 12.4 * size],
      [...between(hip, knee, 0.8), 9 * size],
      [knee[0] - 0.8, knee[1] + 1.4, 6.6 * size],
      [...between(knee, ankle, 0.5), 5 * size],
      [...ankle, 3.3 * size],
      [...between(ankle, foot, 0.55), 2.8 * size],
      [foot[0], foot[1] - 0.6, 3 * size],
    ],
    54,
    hide({ darker, ...(mark ? { mark } : {}) }),
    { casts: true, outlined: !behind },
  );

  return [...toes, leg];
}

/** The leg of one who walks on four: a pillar with broad nails. */
export function pillar({
  hip,
  turn,
  behind,
  size,
  mark,
  knee: out = 0,
}: Leg & { knee?: number }): Part[] {
  const darker = behind ? 2 : 0;
  const { ahead, lift } = footAt(turn, 17, 6.5);
  const foot: Point = [hip[0] + ahead, GROUND - lift - (behind ? 1.4 : 0)];
  const middle = between(hip, foot, 0.56);
  const bent = out * (1 + lift * 0.12);

  const nails = [-1.9, 1.5, 4.7].map((far) =>
    limb(
      [
        [foot[0] + far * size, foot[1] - 2.6 * size, 1.9 * size],
        [foot[0] + (far + 0.7) * size, foot[1] - 1.5 * size, 1.7 * size],
      ],
      4,
      ({ out: away, normalY }) =>
        away > 1 ? EMPTY : ink("horn", Math.min(DARKEST, (normalY < 0 ? 1 : 3) + darker)),
    ),
  );

  const column = limb(
    [
      [hip[0] - 1, hip[1] - 7 * size, 5 * size],
      [hip[0] - 0.6, hip[1], 9.2 * size],
      [...between(hip, middle, 0.6), 8.6 * size],
      [middle[0] + bent, middle[1], 6.4 * size],
      [...between(middle, foot, 0.5), 5.2 * size],
      [foot[0] + 0.4, foot[1] - 4.6 * size, 5.6 * size],
      [foot[0] + 0.8, foot[1] - 3 * size, 5.8 * size],
    ],
    40,
    (at, dither) => {
      // Flat below, where it carries its weight, and with a fold above the foot.
      const fold = Math.abs(at.along - 0.72) < 0.018 && Math.abs(at.across) < 0.7;
      const inked = hide({ darker, ...(mark ? { mark } : {}) })(at, dither);

      return fold && inked !== EMPTY ? ink("pink", Math.min(DARKEST, 3 + darker)) : inked;
    },
    { casts: true, outlined: !behind },
  );

  const sole = foot[1];

  return [
    {
      ...column,
      inkAt: (x, y, dither) => (y > sole ? EMPTY : column.inkAt(x, y, dither)),
    },
    ...nails,
  ];
}

export interface Skull {
  /** Where it sits on the neck, how large it is, and how far it nods. */
  at: Point;
  size: number;
  tilt: number;
  /** From 0, closed, to 1, wide open. */
  jaw: number;
  /** Outlines: x runs to the nose and y runs down, in the measures of the head itself. */
  upper: readonly Point[];
  lower: readonly Point[];
  /** Where the jaw turns. */
  hinge: Point;
  /** The ink of the face, for a place on the head. */
  face(ahead: number, down: number, dither: number): number;
  /** Teeth: where the lip begins and ends, how many, and how long they are. */
  teeth?: { from: Point; to: Point; count: number; long: number; low: readonly [number, number] };
  eye: readonly [x: number, y: number, radius: number];
  nostril: Point;
}

/** A head with its jaw, teeth, and a cross look. PLACE finds a spot on it for horns and crests. */
export function skull(shape: Skull) {
  const { at, size, tilt, jaw, hinge } = shape;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const swing = jaw * 0.55;

  const place = ([x, y]: Point): [number, number] => [
    at[0] + (x * cos - y * sin) * size,
    at[1] + (x * sin + y * cos) * size,
  ];

  const locate = (x: number, y: number): [number, number] => {
    const wide = (x - at[0]) / size;
    const high = (y - at[1]) / size;

    return [wide * cos + high * sin, high * cos - wide * sin];
  };

  const hang = ([x, y]: Point): [number, number] => {
    const wide = x - hinge[0];
    const high = y - hinge[1];

    return place([
      hinge[0] + wide * Math.cos(swing) - high * Math.sin(swing),
      hinge[1] + wide * Math.sin(swing) + high * Math.cos(swing),
    ]);
  };

  const bone = rounded(shape.upper.map(place));
  const chin = rounded(shape.lower.map(hang));

  const face: Part = {
    box: bone.box,

    inkAt(x, y, dither) {
      return bone.contains(x, y) ? shape.face(...locate(x, y), dither) : EMPTY;
    },
  };

  const jawbone: Part = {
    box: chin.box,

    inkAt(x, y, dither) {
      if (!chin.contains(x, y)) return EMPTY;

      // Darker towards its lower edge, as if the light came past the teeth.
      const isLow = !chin.contains(x, y + (2.4 + dither) * 0.8);

      return ink("cream", isLow ? 3 : 2);
    },
  };

  const { teeth } = shape;
  const fangs: Part[] = [];
  const inside: Part[] = [];

  if (teeth) {
    const { from, to, count, long, low } = teeth;
    const gap = (to[0] - from[0]) / count;
    const lip = (x: number) => mix(from[1], to[1], (x - from[0]) / (to[0] - from[0]));

    const cavity = polygon([
      place([from[0] - 3, from[1] - 1]),
      place([to[0], to[1] - 1]),
      hang([low[1] + 0.6, to[1] + 1.4]),
      hang([from[0] - 3, from[1] + 2.4]),
    ]);

    inside.push({
      box: cavity.box,
      inkAt: (x, y, dither) =>
        cavity.contains(x, y)
          ? ink("mouth", locate(x, y)[0] < mix(from[0], to[0], 0.42) + dither * 2 ? 4 : 3)
          : EMPTY,
    });

    inside.push(
      limb(
        [
          [...hang([from[0] + 1, from[1] + 1.6]), 1.5 * size],
          [...hang([mix(from[0], to[0], 0.45), lip(mix(from[0], to[0], 0.45)) + 0.6]), 1.7 * size],
          [...hang([mix(from[0], to[0], 0.8), lip(mix(from[0], to[0], 0.8)) + 0.2]), 0.8 * size],
        ],
        18,
        ({ out, normalY }) => (out > 1 ? EMPTY : ink("mouth", normalY < -0.1 ? 0 : 1)),
      ),
    );

    for (let index = 0; index < count; index += 1) {
      const x = from[0] + index * gap;
      const length = long * [1, 0.72, 1.2, 0.8][index % 4]!;
      const y = lip(x) - 0.5;

      fangs.push(
        flat(
          "horn",
          index % 2 === 0 ? 0 : 1,
          polygon([
            place([x, y]),
            place([x + gap * 0.82, y]),
            place([x + gap * 0.3, y + length + 0.5]),
          ]),
        ),
      );
    }

    const lows = Math.round((low[1] - low[0]) / gap);

    for (let index = 0; index < lows; index += 1) {
      const x = low[0] + index * gap;
      const y = lip(x) + 1.4;

      fangs.push(
        flat(
          "horn",
          1,
          polygon([
            hang([x, y]),
            hang([x + gap * 0.8, y]),
            hang([x + gap * 0.4, y - long * (index % 2 === 0 ? 0.95 : 0.65)]),
          ]),
        ),
      );
    }
  }

  const [eyeX, eyeY] = place([shape.eye[0], shape.eye[1]]);
  const radius = shape.eye[2] * size;

  const eye = [
    flat("eye", LINE, oval(eyeX, eyeY, radius + 0.8, radius * 0.85 + 0.8)),
    flat("eye", 1, oval(eyeX, eyeY, radius, radius * 0.85)),
    flat("eye", 2, oval(eyeX, eyeY + radius * 0.5, radius * 0.8, radius * 0.4)),
    flat("eye", LINE, oval(eyeX + radius * 0.25, eyeY, radius * 0.36, radius * 0.8)),
    flat("eye", 0, oval(eyeX + radius * 0.55, eyeY - radius * 0.35, 0.7, 0.7)),
  ];

  const nostril = flat("pink", LINE, oval(...place(shape.nostril), 0.7 * size, 0.5 * size));

  return {
    place,
    behind: inside,
    front: [jawbone, ...fangs, face, nostril, ...eye] as Part[],
  };
}

/** A horn or a spike: pale at its tip, ringed at its root. */
export function horn(joints: readonly Joint[], darker = 0): Part {
  return limb(
    joints,
    22,
    ({ along, out, distance, normalY, normalX }) => {
      if (out > 1) return EMPTY;

      const across = normalY * 0.7 - normalX * 0.5;
      const ring = along < 0.45 && fraction(distance / 2.6) < 0.32 ? 1 : 0;
      const tone = across < -0.2 ? 0 : across < 0.4 ? 1 : 3;

      return ink("horn", Math.min(DARKEST, tone + ring + darker));
    },
    { outlined: true, casts: true },
  );
}

/** A tongue of fire that leans with the wind, glowing from its root. */
export function flame(x: number, y: number, high: number, wide: number, lean: number): Part {
  return limb(
    [
      [x, y, wide],
      [x + lean * 0.2, y - high * 0.35, wide * 0.92],
      [x + lean * 0.65, y - high * 0.7, wide * 0.5],
      [x + lean, y - high, 0.3],
    ],
    18,
    ({ along, out }, dither) => {
      if (out > 1) return EMPTY;

      const heat = along * 0.75 + out * 0.6 + dither * 0.12;

      return ink("gold", heat < 0.2 ? 0 : heat < 0.5 ? 1 : heat < 0.84 ? 2 : 3);
    },
  );
}
