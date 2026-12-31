import { fraction, mix, smooth } from "../math";
import { claw, DARKEST, limb, type Part, shade } from "../raptor/parts";
import { EMPTY, ink } from "../raptor/skins";
import type { Joint, Point } from "../shapes";
import { hide, type Moment, skull, stripes, strider, wave } from "./anatomy";

/** An arm with two or three claws, folded under the chest. */
function arm(shoulder: Point, size: number, turn: number, fingers: number, behind = false): Part[] {
  const darker = behind ? 2 : 0;
  const swing = wave(turn * 2) * 0.8;
  const elbow: Point = [shoulder[0] - 3 * size, shoulder[1] + 9 * size];
  const wrist: Point = [shoulder[0] + 7 * size, shoulder[1] + 12 * size + swing];

  const claws = Array.from({ length: fingers }, (_, index) => {
    const angle = 0.95 - index * 0.62;
    const joint = (far: number, radius: number, curl = 0): Joint => [
      wrist[0] + Math.cos(angle + curl) * far * size,
      wrist[1] + Math.sin(angle + curl) * far * size,
      radius * size,
    ];

    return claw([joint(1, 1.7), joint(4, 1.4, 0.1), joint(7.4, 0.4, 0.45)], darker);
  });

  const sleeve = limb(
    [
      [shoulder[0], shoulder[1] - 1, 5.2 * size],
      [shoulder[0] - 1.6 * size, shoulder[1] + 4.6 * size, 4.4 * size],
      [...elbow, 3.2 * size],
      [mix(elbow[0], wrist[0], 0.5), mix(elbow[1], wrist[1], 0.5) + 0.6, 2.9 * size],
      [...wrist, 2.2 * size],
    ],
    30,
    hide({ darker }),
    { casts: true, outlined: !behind },
  );

  return [...claws, sleeve];
}

/** All bite. The arms are for show. */
export function rex({ turn }: Moment): Part[] {
  const bob = wave(turn * 2) * 1.1;
  const bite = 0.42 + wave(turn) * 0.24;
  const tail = (far: number) => wave(turn, -far * 0.3) * far * 3.4;

  const spine: Joint[] = [
    [-37, 1 + tail(1), 0.5],
    [-24, 5 + tail(0.72), 3],
    [-9, 9 + tail(0.42), 6],
    [8, 12 + tail(0.16) + bob * 0.4, 9.6],
    [25, 14 + bob, 13.6],
    [42, 13.6 + bob, 17],
    [58, 10 + bob, 17.4],
    [71, 2 + bob, 14.4],
    [80, -8 + bob * 0.8, 11.6],
    [87, -17 + bob * 0.6, 10.6],
    [93, -22 + bob * 0.5, 9],
  ];

  const trunk = limb(
    spine,
    96,
    hide({
      belly: (along) => 0.42 + smooth(0.45, 0.2, along) * 0.7 - smooth(0.7, 0.9, along) * 0.16,
      mark: stripes(9.4, 0.3, 0.1, 0.88),
    }),
  );

  const head = skull({
    at: [92, -21 + bob * 0.5],
    size: 1.52,
    tilt: 0.1 - bite * 0.2,
    jaw: bite,
    hinge: [-1, 3],
    upper: [
      [-8, -3],
      [-5, -7],
      [0, -8.2],
      [4, -9.4],
      [7.4, -8.4],
      [9.4, -6.6],
      [15, -6.8],
      [20, -5.8],
      [23, -3],
      [23, 0.6],
      [20, 2.4],
      [14, 1.9],
      [8, 2.7],
      [3, 3.4],
      [-1, 5.4],
      [-7, 5],
    ],
    lower: [
      [-6, 2.6],
      [2, 4],
      [9, 3.5],
      [17, 2.8],
      [21, 2.4],
      [22, 4.2],
      [18.4, 6.8],
      [10, 8],
      [2, 9.4],
      [-5, 8],
    ],
    face(ahead, down, dither) {
      // A dark band runs through the eye, and folds follow the snout.
      if (Math.abs(down + 4 + ahead * 0.05) < 1.9 - ahead * 0.07 && ahead > -6) {
        return ink("violet", 2);
      }

      if (ahead > 9 && ahead < 21 && down > -2.6 && fraction(ahead / 3.1 + down * 0.16) < 0.24) {
        return ink("pink", 3);
      }

      return ink("pink", shade(down / 6 + 0.1 - ahead * 0.012, dither));
    },
    teeth: { from: [4.4, 2.6], to: [22, 1.6], count: 9, long: 2.7, low: [6, 21] },
    eye: [5.4, -4.4, 1.55],
    nostril: [20, -3.4],
  });

  const browed = limb(
    [
      [...head.place([0.6, -6.6]), 1],
      [...head.place([5, -7.1]), 2],
      [...head.place([8.6, -5]), 0.9],
    ],
    14,
    hide({ darker: 1 }),
    { casts: true, outlined: true },
  );

  return [
    ...strider({ hip: [47, 23 + bob], turn: turn + 0.5, behind: true, size: 1.02 }),
    ...arm([72, 14 + bob], 0.62, turn + 0.3, 2, true),
    ...head.behind,
    trunk,
    ...strider({
      hip: [40, 23 + bob],
      turn,
      behind: false,
      size: 1.08,
      mark: stripes(8, 0.9, 0.3, 0.62),
    }),
    ...arm([68, 15 + bob], 0.72, turn, 2),
    ...head.front,
    browed,
  ];
}

/** Long jaws for the river, and a sail that everybody sees from afar. */
export function spino({ turn }: Moment): Part[] {
  const bob = wave(turn * 2) * 1;
  const bite = 0.32 + wave(turn) * 0.2;
  const tail = (far: number) => wave(turn, -far * 0.3) * far * 3.2;

  const spine: Joint[] = [
    [-38, 11 + tail(1), 0.8],
    [-25, 13 + tail(0.72), 3.6],
    [-9, 15.6 + tail(0.42), 5.6],
    [8, 18 + tail(0.16) + bob * 0.4, 8.6],
    [25, 20 + bob, 12],
    [42, 20 + bob, 14.4],
    [58, 17 + bob, 14.2],
    [71, 9 + bob, 11],
    [80, -1 + bob * 0.8, 8],
    [86, -11 + bob * 0.6, 7],
    [92, -17 + bob * 0.5, 6.4],
  ];

  const trunk = limb(
    spine,
    96,
    hide({
      belly: (along) => 0.34 + smooth(0.45, 0.2, along) * 0.8 - smooth(0.7, 0.9, along) * 0.1,

      mark({ distance, normalY, along }, tone) {
        // Spots in two rows, like a big fish.
        const row = normalY < -0.28 ? 0 : 1;
        const across = (normalY + (row ? -0.02 : 0.56)) * 4.2;
        const wide = (fraction(distance / 8 + row * 0.5) - 0.5) * 5;

        return along > 0.08 && along < 0.92 && wide * wide + across * across < 1.3
          ? ink("violet", Math.min(DARKEST, tone + 1))
          : undefined;
      },
    }),
  );

  /** The upper edge of the sail, from the tail to the neck. */
  const sailAt = (part: number) => {
    const high = Math.sin(Math.PI * part ** 0.86) ** 0.72;
    const notch = Math.abs(fraction(part * 9) - 0.5) * 2.2;

    return 14 + bob - high * (47 - notch) - part * 3;
  };

  const FROM = 4;
  const TO = 78;

  const sail: Part = {
    box: [FROM, -39, TO, 24],
    casts: false,

    inkAt(x, y, dither) {
      if (x < FROM || x > TO || y > 22 + bob - Math.max(0, x - 58)) return EMPTY;

      // The rays fan out, so each place belongs to the ray that leads there.
      const middle = mix(FROM, TO, 0.5);
      const lift = (16 - y) / 60;
      const root = middle + (x - middle) / (1 + lift * 0.22);
      const part = (root - FROM) / (TO - FROM);

      if (part <= 0 || part >= 1) return EMPTY;

      const top = sailAt(part);

      if (y < top) return EMPTY;

      const far = (y - top) / (16 - top);
      const ray = fraction(part * 9 + 0.5);
      const isRay = Math.min(ray, 1 - ray) < 0.09;

      if (far < 0.13 + dither * 0.03) return ink("violet", isRay ? 1 : 2);
      if (isRay) return ink("gold", far < 0.5 ? 1 : 2);

      const isBand = Math.abs(far - 0.42 - Math.sin(part * 9) * 0.03) < 0.085;

      if (isBand) return ink("violet", 2);

      return ink("gold", far + dither * 0.1 < 0.36 ? 2 : far + dither * 0.1 < 0.74 ? 3 : 4);
    },
  };

  const head = skull({
    at: [91, -16 + bob * 0.5],
    size: 1.36,
    tilt: 0.16 - bite * 0.2,
    jaw: bite,
    hinge: [-1, 2.4],
    upper: [
      [-7, -2],
      [-4, -5],
      [0, -6],
      [4, -6.4],
      [7, -5.4],
      [10, -3.6],
      [16, -3.2],
      [23, -2.6],
      [28, -2.6],
      [30.6, -0.8],
      [30, 1.6],
      [27, 2.6],
      [24, 1],
      [18, 1.4],
      [10, 2.4],
      [3, 3],
      [-1, 4.6],
      [-6, 4],
    ],
    lower: [
      [-5, 2],
      [2, 3.2],
      [10, 3],
      [18, 2.2],
      [25, 1.6],
      [29, 1.8],
      [29.4, 3.6],
      [26, 4.8],
      [17, 5],
      [8, 6],
      [1, 7.4],
      [-5, 6.4],
    ],
    face(ahead, down, dither) {
      if (Math.abs(down + 2.9 + ahead * 0.02) < 1.5 - ahead * 0.06 && ahead > -5) {
        return ink("violet", 2);
      }

      if (down > 0.9 && ahead > 6) return ink("cream", 2);

      return ink("pink", shade(down / 5 + 0.08, dither));
    },
    teeth: { from: [5, 2.4], to: [29, 1.6], count: 13, long: 2.3, low: [7, 28] },
    eye: [4.6, -3, 1.35],
    nostril: [15, -1.6],
  });

  const crest = limb(
    [
      [...head.place([2, -5.4]), 0.6],
      [...head.place([5.4, -7.6]), 1.7],
      [...head.place([9.6, -4.4]), 0.8],
    ],
    14,
    ({ out, normalY }) => (out > 1 ? EMPTY : ink("gold", normalY < 0 ? 1 : 3)),
    { outlined: true },
  );

  return [
    ...strider({ hip: [45, 28 + bob], turn: turn + 0.5, behind: true, size: 0.9 }),
    ...arm([70, 18 + bob], 1, turn + 0.3, 3, true),
    sail,
    ...head.behind,
    trunk,
    ...strider({ hip: [38, 28 + bob], turn, behind: false, size: 0.95 }),
    ...arm([65, 19 + bob], 1.12, turn, 3),
    ...head.front,
    crest,
  ];
}
