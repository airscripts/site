import { fraction, noise, smooth } from "../math";
import { DARKEST, limb, type Part, shade } from "../raptor/parts";
import { EMPTY, ink } from "../raptor/skins";
import { type Joint, oval, type Point, rounded } from "../shapes";
import { flame, hide, horn, type Moment, pillar, skull, stripes, wave } from "./anatomy";

/** A frill like a shield, and three horns in front of it. */
export function trike({ turn }: Moment): Part[] {
  const bob = wave(turn * 2) * 0.8;
  const nod = wave(turn * 2, 0.2) * 0.9;
  const tail = (far: number) => wave(turn, -far * 0.3) * far * 2.4;

  const spine: Joint[] = [
    [-30, 44 + tail(1), 0.6],
    [-20, 38 + tail(0.7), 3.4],
    [-7, 31 + tail(0.35), 7],
    [8, 26 + bob, 13],
    [26, 23 + bob, 18],
    [45, 24 + bob, 18.6],
    [61, 27 + bob, 15],
    [74, 27 + bob, 11.6],
    [84, 26 + bob, 10],
  ];

  const trunk = limb(
    spine,
    88,
    hide({
      belly: (along) => 0.5 + smooth(0.42, 0.2, along) * 0.6,
      mark: stripes(11, 0.05, 0.12, 0.8),
    }),
  );

  const neck: Point = [82, 20 + bob * 0.5 + nod];
  const middle: Point = [neck[0] - 4, neck[1] - 10];
  const lean = 0.42;

  /** The frill, seen a little from the side: a wide shell with a scalloped rim. */
  const frill: Part = {
    box: [middle[0] - 26, middle[1] - 30, middle[0] + 24, middle[1] + 28],
    casts: true,
    outlined: true,

    inkAt(x, y, dither) {
      const wide = x - middle[0];
      const high = y - middle[1];
      const across = (wide * Math.cos(lean) + high * Math.sin(lean)) / 17;
      const up = (high * Math.cos(lean) - wide * Math.sin(lean)) / 24;
      const angle = Math.atan2(up, across);
      const far = Math.hypot(across, up);
      const scallop = 0.05 * Math.abs(Math.sin(angle * 6.5));

      if (far > 0.95 + scallop) return EMPTY;

      const turned = shade(up * 0.75 - across * 0.35, dither);

      if (far > 0.84) return ink("horn", fraction((angle * 6.5) / Math.PI) < 0.14 ? 3 : turned - 1);
      if (far > 0.77) return ink("violet", 3);

      // Rays run to the rim, with a bright eye between each pair of them.
      const ray = fraction((angle * 6.5) / Math.PI);
      const eye = ((ray - 0.5) * 2.3) ** 2 + ((far - 0.58) * 7.5) ** 2;

      if (eye < 0.42) return ink("gold", eye < 0.14 ? 1 : 2);
      if (eye < 0.85) return ink("violet", 2);

      return ink("pink", Math.min(DARKEST, turned + (ray < 0.12 ? 1 : 0)));
    },
  };

  const head = skull({
    at: neck,
    size: 1.5,
    tilt: 0.3 + nod * 0.02,
    jaw: 0.12 + Math.max(0, wave(turn)) * 0.14,
    hinge: [0, 4],
    upper: [
      [-7, -3],
      [-3, -7],
      [3, -7.6],
      [8, -6],
      [13, -4.6],
      [17, -2.6],
      [20.4, 1],
      [21, 5],
      [18.4, 5.6],
      [15, 4],
      [9, 4.4],
      [4, 5.6],
      [-2, 7],
      [-7, 4],
    ],
    lower: [
      [-4, 3.4],
      [4, 5],
      [11, 4.4],
      [16, 4.4],
      [16.6, 6.2],
      [12, 8],
      [5, 9],
      [-3, 8.4],
    ],
    face(ahead, down, dither) {
      // The beak is horn, and the cheek is pale.
      if (ahead > 14.6 + Math.sin(down) * 0.5) return ink("horn", shade((down - 1) / 5, dither));
      if (down > 1.6 + (ahead < 4 ? (4 - ahead) * 0.3 : 0)) return ink("cream", 2);
      if (Math.abs(down + 2.4) < 1.2 && ahead > -1 && ahead < 11) return ink("violet", 2);

      return ink("pink", shade(down / 6, dither));
    },
    eye: [4.6, -2.6, 1.3],
    nostril: [13.4, -1.2],
  });

  // The horns begin above the brow and rise away from it, so they never cover an eye.
  const browHorn = (shift: number, darker: number) => {
    const root = head.place([1.6 + shift, -7.4]);

    return horn(
      [
        [root[0] - 1, root[1] + 2, 3.2],
        [root[0] + 3, root[1] - 7, 2.9],
        [root[0] + 10, root[1] - 16, 2.2],
        [root[0] + 21, root[1] - 22, 0.9],
      ],
      darker,
    );
  };

  const nose = head.place([14, -3.4]);

  return [
    ...pillar({ hip: [63, 38 + bob], turn: turn + 0.75, behind: true, size: 0.9, knee: -2 }),
    ...pillar({ hip: [16, 36 + bob], turn: turn + 0.25, behind: true, size: 1, knee: 3 }),
    trunk,
    ...pillar({ hip: [56, 38 + bob], turn: turn + 0.25, behind: false, size: 1, knee: -2 }),
    ...pillar({ hip: [10, 34 + bob], turn: turn + 0.75, behind: false, size: 1.16, knee: 3 }),
    browHorn(4, 1),
    frill,
    ...head.front,
    horn([
      [nose[0] - 1, nose[1] + 2, 2.8],
      [nose[0] + 3, nose[1] - 4, 2],
      [nose[0] + 8, nose[1] - 9, 0.4],
    ]),
    browHorn(0, 0),
  ];
}

/** Plates all over, a row of spikes, and a club that comes round. */
export function anky({ turn }: Moment): Part[] {
  const bob = wave(turn * 2) * 0.7;
  const swing = wave(turn);

  const tail: Joint[] = [
    [14, 36 + bob, 11],
    [0, 38 + bob, 7.4],
    [-8, 37 + swing * 2, 5],
    [-15, 32 + swing * 6, 3.9],
    [-21, 25 + swing * 11, 3.4],
  ];

  const rings = limb(
    tail,
    50,
    hide({
      belly: () => 0.5,
      mark: ({ distance }, tone) =>
        fraction(distance / 5.4) < 0.24 ? ink("pink", Math.min(DARKEST, tone + 1)) : undefined,
    }),
  );

  const [endX, endY] = tail.at(-1)!;

  const knob = (x: number, y: number, wide: number, high: number): Part => {
    const shape = oval(x, y, wide, high);

    return {
      box: shape.box,
      casts: true,
      outlined: true,

      inkAt: (atX, atY, dither) =>
        shape.contains(atX, atY)
          ? ink("horn", shade((atY - y) / high - ((atX - x) / wide) * 0.3 + 0.3, dither))
          : EMPTY,
    };
  };

  const back = rounded(
    (
      [
        [2, 40],
        [4, 24],
        [16, 10],
        [34, 3],
        [52, 5],
        [66, 14],
        [74, 27],
        [74, 37],
        [60, 42],
        [38, 45],
        [16, 45],
      ] as const
    ).map(([x, y]) => [x, y + bob] as const),
  );

  /** Overlapping plates in rows, each of them lit on its own, with a bright boss on some. */
  const dome: Part = {
    box: back.box,
    casts: true,
    outlined: true,

    inkAt(x, y, dither) {
      if (!back.contains(x, y)) return EMPTY;

      const high = y - bob;
      const curved = high + ((x - 38) / 38) ** 2 * -14;
      const row = Math.floor(curved / 8.2);
      const column = (x + (row & 1) * 6) / 12;
      const wide = (fraction(column) - 0.5) * 2;
      const down = (fraction(curved / 8.2) - 0.5) * 2;
      const edge = Math.max(Math.abs(wide) ** 2.4 + Math.abs(down) ** 2.4, 0);
      const round = (high - 24) / 24 - (x - 38) / 130;

      if (edge > 0.92) return ink("violet", round > 0.4 ? 4 : 3);

      const tone = shade(round * 0.8 + down * 0.42 - wide * 0.16, dither);
      const isBoss = wide * wide + down * down < 0.17 && row % 2 === 0;

      return isBoss ? ink("gold", Math.max(1, tone - 1)) : ink("violet", tone);
    },
  };

  const spikes = [4, 17, 31, 45, 59, 70].map((x, index) => {
    const root = 40 + bob - Math.abs(x - 38) * 0.05;

    return horn([
      [x + 2, root - 3, 3.4],
      [x + 1, root + 2, 2.6],
      [x - 3 - (index < 3 ? 3 : 0), root + 7, 0.4],
    ]);
  });

  const ridge = [12, 23, 35, 47, 58].map((x) => {
    const root = 11.5 + bob + ((x - 40) / 32) ** 2 * 13 - 6;

    return horn([
      [x + 1, root + 4, 3.8],
      [x - 1, root - 2, 2.6],
      [x - 5, root - 8, 0.4],
    ]);
  });

  const head = skull({
    at: [84, 34 + bob * 0.6],
    size: 1.32,
    tilt: 0.2 + wave(turn * 2) * 0.03,
    jaw: 0.1 + Math.max(0, wave(turn)) * 0.16,
    hinge: [0, 3],
    upper: [
      [-7, -4],
      [-3, -7.4],
      [3, -8],
      [9, -6.4],
      [14, -3.6],
      [17, 0],
      [17, 3.4],
      [13, 4],
      [7, 4],
      [2, 5],
      [-4, 6],
      [-8, 2],
    ],
    lower: [
      [-5, 3],
      [3, 4.4],
      [10, 3.8],
      [15, 3.4],
      [15, 5.4],
      [10, 7],
      [3, 8],
      [-5, 7],
    ],
    face(ahead, down, dither) {
      if (ahead > 13.4) return ink("horn", shade((down - 1) / 4, dither));

      // Small plates cover the skull too.
      if (down < -2.4) {
        const seam = fraction(ahead / 4.2 + 0.2) < 0.16 || Math.abs(down + 5) < 0.4;

        return ink("violet", seam ? 4 : shade(down / 9 + 0.3, dither));
      }

      return ink("pink", shade(down / 6, dither));
    },
    eye: [5, -1, 1.25],
    nostril: [12.4, 0.4],
  });

  const crest = (x: number, y: number, darker: number) => {
    const root = head.place([x, y]);

    return horn(
      [
        [root[0] + 1, root[1] + 2, 3],
        [root[0] - 4, root[1] - 3, 2.2],
        [root[0] - 11, root[1] - 7, 0.4],
      ],
      darker,
    );
  };

  return [
    ...pillar({ hip: [64, 44 + bob], turn: turn + 0.75, behind: true, size: 0.8 }),
    ...pillar({ hip: [20, 43 + bob], turn: turn + 0.25, behind: true, size: 0.86, knee: 2 }),
    rings,
    knob(endX - 7, endY - 3, 7, 6),
    knob(endX - 5, endY + 4, 7.4, 6.2),
    ...ridge,
    limb(
      [
        [60, 32 + bob, 12],
        [74, 32 + bob, 10],
        [86, 33 + bob, 8],
      ],
      24,
      hide({ belly: () => 0.4 }),
    ),
    ...pillar({ hip: [58, 45 + bob], turn: turn + 0.25, behind: false, size: 0.9 }),
    ...pillar({ hip: [14, 43 + bob], turn: turn + 0.75, behind: false, size: 1, knee: 2 }),
    crest(-1, -5, 1),
    dome,
    ...spikes,
    ...head.front,
    crest(-3, -3, 0),
  ];
}

/** Thin veins of lava between dark plates: the borders between cells around scattered points. */
function vein(x: number, y: number) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);

  let near = Infinity;
  let next = Infinity;

  for (let column = cellX - 1; column <= cellX + 1; column += 1) {
    for (let row = cellY - 1; row <= cellY + 1; row += 1) {
      const seed = column * 17.3 + row * 71.7;
      const far = Math.hypot(column + noise(seed) - x, row + noise(seed + 5.1) - y);

      if (far < near) {
        next = near;
        near = far;
      } else if (far < next) next = far;
    }
  }

  return next - near;
}

/** It came out of the volcano and has not cooled down since. */
export function magma({ turn }: Moment): Part[] {
  const bob = wave(turn * 2) * 0.8;
  const tail = (far: number) => wave(turn, -far * 0.3) * far * 3;
  const heat = 0.5 + wave(turn * 2) * 0.5;

  const cracked = ({
    distance,
    across,
    along,
  }: {
    distance: number;
    across: number;
    along: number;
  }) => {
    const crack = vein(distance / 9, across * 1.15 + 7);
    const wide = 0.07 + heat * 0.035;

    if (along < 0.06 || crack > wide * 2) return undefined;

    return ink("gold", crack < wide * 0.7 ? 1 : crack < wide * 1.3 ? 2 : 4);
  };

  const spine: Joint[] = [
    [-38, 22 + tail(1), 0.6],
    [-26, 28 + tail(0.72), 3.4],
    [-12, 30 + tail(0.42), 6],
    [4, 27 + bob, 10.4],
    [22, 24 + bob, 16],
    [42, 24 + bob, 17.6],
    [58, 22 + bob, 15.4],
    [70, 12 + bob, 11.4],
    [78, 0 + bob * 0.8, 9.4],
    [85, -11 + bob * 0.6, 8.6],
    [91, -17 + bob * 0.5, 7.8],
  ];

  const trunk = limb(spine, 96, hide({ mark: cracked }));

  const flames = [
    [-30, 24 + tail(0.8), 10, 3],
    [-17, 25 + tail(0.5), 13, 4],
    [-3, 21 + bob, 16, 5],
    [10, 13 + bob, 19, 5.6],
    [24, 9 + bob, 22, 6],
    [38, 7.6 + bob, 22, 6],
    [51, 7 + bob, 19, 5.6],
    [62, 2 + bob, 16, 5],
    [71, -8 + bob, 13, 4.4],
    [79, -18 + bob * 0.7, 10, 3.6],
  ].map(([x = 0, y = 0, high = 0, wide = 0], index) => {
    const beat = wave(turn * 2, index * 0.37);

    return flame(x, y + 3, high * (1 + beat * 0.16), wide, -high * 0.5 + beat * 2.4);
  });

  const bite = 0.36 + wave(turn) * 0.24;

  const head = skull({
    at: [90, -15 + bob * 0.5],
    size: 1.4,
    tilt: 0.12 - bite * 0.2,
    jaw: bite,
    hinge: [-1, 3],
    upper: [
      [-8, -2],
      [-5, -6],
      [0, -7],
      [5, -7.4],
      [8, -5.4],
      [14, -4.8],
      [19, -5.2],
      [22, -2.6],
      [22, 0.8],
      [18, 2],
      [12, 1.8],
      [6, 3],
      [-1, 5],
      [-7, 5],
    ],
    lower: [
      [-6, 2.6],
      [2, 4],
      [9, 3.2],
      [16, 2.4],
      [20.6, 2],
      [21.4, 4],
      [17, 6.4],
      [9, 7.2],
      [1, 8.6],
      [-6, 7.6],
    ],
    face(ahead, down, dither) {
      const crack = vein(ahead / 6 + 3, down / 6 + 9);

      if (crack < 0.1 && ahead < 17 && down > -5) return ink("gold", crack < 0.05 ? 1 : 3);

      return ink("pink", shade(down / 6, dither));
    },
    teeth: { from: [5, 2.4], to: [21, 1.4], count: 8, long: 2.4, low: [6, 20] },
    eye: [5, -3.2, 1.45],
    nostril: [19, -2.8],
  });

  const crown = (x: number, darker: number) => {
    const root = head.place([x, -5]);

    return horn(
      [
        [root[0] + 1, root[1] + 3, 3.2],
        [root[0] - 6, root[1] - 3, 2.7],
        [root[0] - 14, root[1] - 6, 1.9],
        [root[0] - 21, root[1] - 13, 0.5],
      ],
      darker,
    );
  };

  const mark = cracked;

  return [
    ...pillar({ hip: [60, 36 + bob], turn: turn + 0.75, behind: true, size: 0.95, knee: -2 }),
    ...pillar({ hip: [16, 36 + bob], turn: turn + 0.25, behind: true, size: 1, knee: 3 }),
    ...flames,
    ...head.behind,
    trunk,
    ...pillar({
      hip: [53, 36 + bob],
      turn: turn + 0.25,
      behind: false,
      size: 1.08,
      knee: -2,
      mark,
    }),
    ...pillar({ hip: [10, 34 + bob], turn: turn + 0.75, behind: false, size: 1.16, knee: 3, mark }),
    crown(1, 1),
    ...head.front,
    crown(-2.6, 0),
  ];
}
