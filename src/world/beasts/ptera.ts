import { fraction, mix, smooth } from "../math";
import { between, claw, DARKEST, flat, limb, type Part, shade } from "../raptor/parts";
import { EMPTY, ink } from "../raptor/skins";
import { type Joint, oval, type Point, polygon, rounded } from "../shapes";
import { hide, type Moment, skull, wave } from "./anatomy";

/** One wing: skin between a long finger and the body, with folds that run out from the wrist. */
function wing(shoulder: Point, lift: number, behind: boolean): Part[] {
  const darker = behind ? 1 : 0;
  const size = behind ? 0.92 : 1;

  const from = (across: number, up: number): Point => [
    shoulder[0] + across * size,
    shoulder[1] - up * size,
  ];

  // On its way down it reaches forward and grips the air.
  const down = Math.max(0, -lift);
  const elbow = from(-7 + down * 6, 10 * lift + 3);
  const wrist = from(3 + down * 7, 28 * lift + 3);
  const bow = from(-26 + down * 30, 42 * lift + 1);
  const tip = from(-64 + down * 58, 44 * lift - 6);
  const hip = from(-36 + down * 4, -9 + down * 9);

  const trail = [0.26, 0.52, 0.78].map((part) => between(tip, hip, part));

  const skin = rounded([
    from(2, -3),
    elbow,
    wrist,
    between(wrist, bow, 0.5),
    bow,
    tip,
    ...trail.flatMap((point, index): Point[] => {
      const before = index === 0 ? tip : trail[index - 1]!;
      const hollow = between(before, point);

      return [
        [hollow[0] + 5, hollow[1] - 5 * Math.sign(lift || 1)],
        [point[0] - 2, point[1] + 2 * Math.sign(lift || 1)],
      ];
    }),
    hip,
  ]);

  const reach = Math.hypot(tip[0] - wrist[0], tip[1] - wrist[1]);

  const membrane: Part = {
    box: skin.box,
    casts: !behind,

    inkAt(x, y, dither) {
      if (!skin.contains(x, y)) return EMPTY;

      const far = Math.hypot(x - wrist[0], y - wrist[1]) / reach;
      const angle = Math.atan2(y - wrist[1], x - wrist[0]);
      const fold = fraction((angle / Math.PI) * 9 + 0.2);

      if (fold < 0.11 && far > 0.16) return ink("violet", Math.min(DARKEST, 1 + darker));

      // Bright near the arm, and dark towards the edge that beats the air.
      const tone = shade(far * 1.35 - 0.62 + (fold - 0.5) * 0.35, dither) + darker;
      const isEye = Math.hypot(far - 0.62, (fold - 0.55) * 0.3) < 0.075;

      return isEye ? ink("gold", 1 + darker) : ink("violet", Math.min(DARKEST, tone));
    },
  };

  const finger = limb(
    [
      [...wrist, 2.2 * size],
      [...between(wrist, bow, 0.5), 2 * size],
      [...bow, 1.6 * size],
      [...between(bow, tip, 0.55), 1.1 * size],
      [...tip, 0.3],
    ],
    34,
    hide({ darker }),
  );

  const arm = limb(
    [
      [shoulder[0], shoulder[1] + 1, 5.4 * size],
      [...elbow, 3.6 * size],
      [...between(elbow, wrist), 2.8 * size],
      [...wrist, 2.6 * size],
    ],
    26,
    hide({ darker }),
    { casts: !behind, outlined: !behind },
  );

  const claws = [0.5, -0.1].map((angle): Part => {
    const joint = (far: number, radius: number, curl = 0): Joint => [
      wrist[0] + Math.cos(angle + curl) * far * size,
      wrist[1] + Math.sin(angle + curl) * far * size,
      radius * size,
    ];

    return claw([joint(1, 1.4), joint(4, 1.1, 0.1), joint(6.6, 0.3, 0.5)], darker);
  });

  return [membrane, finger, ...claws, arm];
}

/** The sky is hers, and she wears the crown to prove it. */
export const ptera = (moment: Moment) => [...flyer(moment, true)];

/** One of her kind that has no crown to wear yet. */
export const ptero = (moment: Moment) => [...flyer(moment, false)];

function flyer({ turn }: Moment, isQueen: boolean): Part[] {
  const beat = 0.12 + wave(turn) * 0.88;
  const bob = -wave(turn, -0.12) * 2.6;
  const y = 28 + bob;

  const spine: Joint[] = [
    [2, y + 9, 0.8],
    [10, y + 7.6, 4],
    [22, y + 4, 8.4],
    [38, y, 11.4],
    [52, y - 2, 11],
    [62, y - 7, 7.6],
    [69, y - 15, 5.8],
    [76, y - 22, 5.6],
    [82, y - 25, 5.4],
  ];

  const trunk = limb(spine, 70, (at, dither) => {
    // Down, soft at its edge, and longest at the collar.
    const collar = smooth(0.5, 0.62, at.along) * smooth(0.8, 0.66, at.along);
    const fluff = (0.07 + collar * 0.22) * (1 - fraction(at.distance / 3.6));

    if (at.out > 1 + fluff) return EMPTY;
    if (at.normalY > 0.28 && at.along > 0.12) {
      return ink("cream", shade(at.normalY * 0.93 - at.normalX * 0.3 - 0.42, dither));
    }

    const tone = shade(at.normalY * 0.93 - at.normalX * 0.3, dither);
    const isTuft = fraction(at.distance / 5 + at.across * 0.5) < 0.2 && at.normalY < 0.1;

    return ink("pink", Math.min(DARKEST, tone + (isTuft ? 1 : 0)));
  });

  const leg = (shift: number, darker: number): Part[] => {
    const swing = wave(turn, 0.2) * 1.4;
    const knee: Point = [6 + shift, y + 13 + swing];
    const foot: Point = [-8 + shift, y + 15 + swing * 1.6];

    return [
      ...[0.5, 0, -0.5].map((spread) =>
        claw(
          [
            [foot[0], foot[1], 1.3],
            [foot[0] - 4, foot[1] + 1 + spread * 4, 1],
            [foot[0] - 7, foot[1] + 3 + spread * 5, 0.3],
          ],
          darker,
        ),
      ),
      limb(
        [
          [18 + shift, y + 7, 4.4],
          [...knee, 2.8],
          [...foot, 1.7],
        ],
        20,
        hide({ darker }),
      ),
    ];
  };

  const bite = 0.2 + Math.max(0, wave(turn, 0.3)) * 0.4;

  const head = skull({
    at: [84, y - 26],
    size: 1.3,
    tilt: 0.16 - bite * 0.12,
    jaw: bite,
    hinge: [0, 2],
    upper: [
      [-6, -2],
      [-3, -5.4],
      [2, -6],
      [7, -4.6],
      [14, -3],
      [24, -1.2],
      [36, 1.6],
      [37, 2.4],
      [26, 2.2],
      [14, 2.2],
      [5, 2.8],
      [0, 4],
      [-5, 3.4],
    ],
    lower: [
      [-4, 2],
      [3, 3],
      [12, 2.6],
      [22, 2.6],
      [32, 2.8],
      [24, 4.4],
      [13, 5],
      [4, 5.8],
      [-4, 5],
    ],
    face(ahead, down, dither) {
      const edge = 7.4 - Math.abs(down) * 0.7;

      if (ahead > edge + 1.1) {
        const isTip = ahead > 29 + dither;

        return ink(isTip ? "violet" : "gold", down < -1.4 + ahead * 0.06 ? 1 : 2);
      }

      if (ahead > edge) return ink("violet", 3);
      if (Math.abs(down + 1.4) < 1.5 && ahead > 0) return ink("violet", 3);

      return ink("pink", shade(down / 5, dither));
    },
    eye: [3.4, -1.7, 1.35],
    nostril: [12.4, -0.8],
  });

  /** A long blade that sweeps back from the skull, with bands. */
  const blade = limb(
    [
      [...head.place([3, -3]), 3.4],
      [...head.place([-5, -8]), 4],
      [...head.place([-15, -13]), 3],
      [...head.place([-26, -15]), 0.5],
    ],
    34,
    ({ along, out, normalY, distance }, dither) => {
      if (out > 1) return EMPTY;
      if (along > 0.72 + dither * 0.04) return ink("violet", normalY < 0 ? 1 : 2);

      const isBand = fraction(distance / 8) < 0.3;

      return ink(isBand ? "violet" : "gold", normalY < -0.2 ? 1 : normalY < 0.5 ? 2 : 3);
    },
    { casts: true, outlined: true },
  );

  const crown = polygon([
    head.place([-3.4, -4.4]),
    head.place([-5, -11.4]),
    head.place([-1.8, -8.4]),
    head.place([1, -13]),
    head.place([3.4, -8.4]),
    head.place([7.4, -10.6]),
    head.place([6, -4.2]),
  ]);

  const gold: Part = {
    box: crown.box,
    casts: true,
    outlined: true,

    inkAt(x, atY, dither) {
      if (!crown.contains(x, atY)) return EMPTY;

      const part = (x - crown.box[0]) / (crown.box[2] - crown.box[0]);

      return ink("horn", part + dither * 0.1 > 0.7 ? 0 : part > 0.3 ? 1 : 2);
    },
  };

  const jewel = flat("mouth", 1, oval(...head.place([1.4, -7]), 1.7, 1.5));

  return [
    ...wing([44, y - 5], mix(beat, 0.2, 0.12), true),
    ...leg(5, 2),
    ...leg(0, 0),
    ...head.behind,
    trunk,
    blade,
    ...head.front,
    ...(isQueen ? [gold, jewel] : []),
    ...wing([40, y - 3], beat, false),
  ];
}
