import { oval, polygon, rounded, tube } from "../world/shapes";
import { CENTER, FEET, type Material, type SpritePart } from "../world/sprite";
import type { Attack } from "./bodies";

const X = CENTER;
const Y = FEET;

type Spot = readonly [x: number, up: number];

/** Places on the stage, given as so far across and so high above the ground. */
const at = ([x, up]: Spot) => [X + x, Y - up] as const;

const line = (points: readonly (readonly [x: number, up: number, radius: number])[]) =>
  tube(points.map(([x, up, radius]) => [X + x, Y - up, radius] as const));

const swing = (turn: number, shift = 0) => Math.sin((turn + shift) * Math.PI * 2);

/** Sharp slabs of stone that burst out of the ground, taller than a short jump. */
function pillar(): SpritePart[] {
  /** A slab from its foot to its broken edge, with a lit crack down its front. */
  const slab = (
    group: string,
    points: readonly (readonly [number, number])[],
    crack: readonly (readonly [number, number])[],
  ): SpritePart[] => [
    {
      material: "stone",
      group,
      shape: polygon(points.map(([x, up]) => [X + x, Y - up] as const)),
    },
    {
      material: "fire",
      group,
      within: true,
      shape: tube(crack.map(([x, up]) => [X + x, Y - up, 0.8] as const)),
    },
  ];

  return [
    ...slab(
      "far",
      [
        [1, 0],
        [6, 30],
        [13, 42],
        [14, 24],
        [17, 0],
      ],
      [
        [12, 32],
        [10, 20],
        [13, 8],
      ],
    ),
    ...slab(
      "tall",
      [
        [-11, 0],
        [-10, 24],
        [-12, 38],
        [-3, 55],
        [-1, 46],
        [4, 50],
        [6, 28],
        [10, 0],
      ],
      [
        [-4, 45],
        [-6, 34],
        [0, 25],
        [-3, 13],
        [1, 4],
      ],
    ),
    ...slab(
      "near",
      [
        [-17, 0],
        [-19, 15],
        [-12, 23],
        [-6, 9],
        [-2, 0],
      ],
      [
        [-14, 15],
        [-12, 8],
        [-13, 2],
      ],
    ),
    { material: "leaf", group: "far", within: true, shape: oval(X + 13, Y - 42, 5, 5) },
    { material: "leaf", group: "tall", within: true, shape: oval(X - 11, Y - 40, 6, 5) },
  ];
}

/** A breaker of glowing ground that a stomp sent out. Its crest curls over towards Pyro. */
function wave(turn: number): SpritePart[] {
  const roll = Math.sin(turn * Math.PI * 2);

  /** What it tears up on its way. */
  const rubble = (x: number, up: number, size: number, index: number): SpritePart => ({
    material: "stone",
    group: `rubble ${index}`,
    shape: polygon([
      [X + x - size, Y - up],
      [X + x - size * 0.4, Y - up - size * 1.5],
      [X + x + size * 0.8, Y - up - size],
      [X + x + size, Y - up + size * 0.4],
    ]),
  });

  /** The curl, SIZE times as large around its foot. */
  const curl = (size: number): SpritePart["shape"] => {
    const at = (x: number, up: number) => [X + 2 + x * size, Y + 1 - up * size] as const;

    return rounded([
      at(20, 0),
      at(13, 6),
      at(7, 13),
      at(-1, 17.5 + roll * 0.6),
      at(-9, 16.5 + roll * 0.6),
      at(-15, 11),
      at(-15.5, 6.5),
      at(-11, 9.5),
      at(-7, 9),
      at(-6.5, 5),
      at(-11, 0),
    ]);
  };

  return [
    { material: "fire", group: "curl", shape: curl(1) },
    { material: "gold", group: "curl", within: true, shape: curl(0.68) },
    {
      material: "white",
      group: "curl",
      within: true,
      shape: tube([
        [X - 12, Y - 13.5 - roll * 0.6, 1.3],
        [X - 5, Y - 16.5 - roll * 0.6, 1.5],
        [X + 3, Y - 15.5 - roll * 0.6, 1],
      ]),
    },
    rubble(-15 - roll, 1, 2.6, 0),
    rubble(14 + roll, 9 + roll * 2, 2.8, 1),
    rubble(21 - roll, 3 - roll, 2.2, 2),
  ];
}

/** A ball of snow that grew on its way. What sticks to it shows how it turns. */
function snowball(turn: number): SpritePart[] {
  const up = 16.5;

  const patches = [0, 1, 2, 3, 4, 5].map((index): SpritePart => {
    const angle = -(turn + index / 6) * Math.PI * 2;
    const far = index % 2 === 0 ? 10 : 6;
    const spot = (more: number, on: number): readonly [number, number, number] => [
      Math.cos(angle + on) * (far + more),
      up - Math.sin(angle + on) * (far + more),
      1.5,
    ];

    return {
      material: index % 3 === 0 ? "twig" : "white",
      group: "ball",
      within: true,
      shape: line([spot(0, 0), spot(2, 0.32), spot(1, 0.7)]),
    };
  });

  const crumbs = [0, 0.35, 0.7].map((shift, index): SpritePart => {
    const way = (turn + shift) % 1;

    return {
      material: "white",
      group: `crumb ${index}`,
      shape: oval(X + 15 + way * 11, Y - 2 - Math.sin(way * Math.PI) * 9, 2.4 - way, 2.2 - way),
    };
  });

  const rim = Array.from({ length: 14 }, (_, index): Spot => {
    const angle = -(turn + index / 14) * Math.PI * 2;
    const far = 16.6 + (index % 2 === 0 ? 0.9 : -0.5);

    return [Math.cos(angle) * far, up - Math.sin(angle) * far];
  });

  return [
    ...crumbs,
    { material: "ice", group: "ball", shape: rounded(rim.map(at)) },
    { material: "white", group: "ball", within: true, shape: oval(X + 3, Y - up - 9, 10, 5) },
    ...patches,
  ];
}

/** The breath of Frostbite: cold clouds that grow behind each other, with needles of ice ahead. */
function frost(turn: number): SpritePart[] {
  const middle = 65.5;

  const puffs = [
    [-34, 0, 5.4],
    [-23, 2.4, 6.6],
    [-20, -3.4, 5.6],
    [-8, 0.6, 8],
    [3, -3, 7],
    [8, 3.4, 7.2],
    [20, -0.6, 8.8],
    [32, 3, 7.8],
    [34, -4, 7],
    [45, 0, 7.6],
  ] as const;

  const clouds = puffs.flatMap(([x, up, size], index): SpritePart[] => {
    const swell = size + swing(turn, index * 0.31) * 0.9;

    return [
      {
        material: "ice",
        group: "cloud",
        shape: oval(X + x, Y - middle - up, swell * 1.15, swell),
      },
      {
        material: "white",
        group: "cloud",
        within: true,
        shape: oval(X + x + 1, Y - middle - up - swell * 0.3, swell * 0.66, swell * 0.42),
      },
    ];
  });

  // The bodies of all clouds first, so that no edge shows between them.
  const [bodies, shines] = [0, 1].map((kind) => clouds.filter((_, index) => index % 2 === kind));

  const needles = [
    [-52, 1, 15],
    [-45, 6.6, 11],
    [-44, -6, 11],
    [-30, 9, 9],
    [-28, -9, 9],
  ].map(([x = 0, up = 0, long = 0], index): SpritePart => {
    const from = x + swing(turn, index * 0.23) * 2;

    return {
      material: index % 2 === 0 ? "white" : "ice",
      group: `needle ${index}`,
      shape: polygon(
        (
          [
            [from - 2, middle + up],
            [from + long * 0.6, middle + up + 1.9],
            [from + long, middle + up],
            [from + long * 0.6, middle + up - 1.9],
          ] as const
        ).map(at),
      ),
    };
  });

  return [...bodies!, ...shines!, ...needles];
}

/** Wind that the wings of the Queen stirred up. It stands on its tip and carries leaves around. */
function cyclone(turn: number): SpritePart[] {
  const rings = [
    [3, 3],
    [10, 5],
    [18, 7.5],
    [27, 10.5],
    [36, 13.5],
    [45, 16.5],
  ] as const;

  const sway = (up: number) => swing(turn, up / 60) * (1 + up / 18);

  const body = rounded(
    [
      ...rings.map(([up, wide]): Spot => [-wide + sway(up), up]),
      [-9 + sway(50), 51] as const,
      [9 + sway(50), 51] as const,
      ...[...rings].reverse().map(([up, wide]): Spot => [wide + sway(up), up]),
    ].map(at),
  );

  /** Bands of wind that run around it, each lower at its front. */
  const bands = rings.slice(1).flatMap(([up, wide], index): SpritePart[] => {
    const run = ((turn * 2 + index * 0.37) % 1) - 0.5;
    const x = sway(up);

    return [
      {
        material: "wing",
        group: "wind",
        within: true,
        shape: line([
          [x - wide, up + 1, 1],
          [x, up - 2.4, 1.5],
          [x + wide, up + 1, 1],
        ]),
      },
      {
        material: "white",
        group: "wind",
        within: true,
        shape: line([
          [x + run * wide * 1.5 - wide * 0.4, up + 2.6 - (1 - Math.abs(run) * 2) * 2, 0.9],
          [x + run * wide * 1.5 + wide * 0.3, up + 2.4 - (1 - Math.abs(run) * 2) * 2, 0.9],
        ]),
      },
    ];
  });

  const leaves = [0, 0.33, 0.66].map((shift, index): SpritePart => {
    const angle = (turn + shift) * Math.PI * 2;
    const up = 14 + index * 13;

    return {
      material: index === 1 ? "gold" : "leaf",
      group: `leaf ${index}`,
      shape: oval(X + Math.cos(angle) * (9 + index * 5), Y - up - Math.sin(angle) * 2, 2.8, 1.6),
    };
  });

  const dust = [-1, 1].map((side): SpritePart => ({
    material: "twig",
    group: `dust ${side}`,
    shape: oval(X + side * (7 + swing(turn) * side * 2), Y - 1.6, 5, 2.2),
  }));

  return [...dust, { material: "crystal", group: "wind", shape: body }, ...bands, ...leaves];
}

/** One of the eggs of the Queen. It is not a friendly one. */
function bomb(): SpritePart[] {
  const thorn = (x: number, up: number, toX: number, toUp: number): SpritePart => ({
    material: "gold",
    group: `thorn ${x} ${up}`,
    shape: line([
      [x, up, 2.6],
      [toX, toUp, 0.4],
    ]),
  });

  const egg = rounded(
    (
      [
        [0, 25],
        [6.5, 21],
        [10.5, 12],
        [8.5, 3.5],
        [0, 0],
        [-8.5, 3.5],
        [-10.5, 12],
        [-6.5, 21],
      ] as const
    ).map(at),
  );

  return [
    thorn(-8, 16, -14, 20),
    thorn(8, 16, 14, 20),
    thorn(-9, 7, -15.5, 6),
    thorn(9, 7, 15.5, 6),
    { material: "crystal", group: "egg", shape: egg },
    {
      material: "fire",
      group: "egg",
      within: true,
      shape: line([
        [-9, 13, 1.1],
        [-5, 10.5, 1.2],
        [-2, 14, 1.2],
        [2, 10.5, 1.2],
        [5, 14, 1.2],
        [9, 11.5, 1.1],
      ]),
    },
    {
      material: "gold",
      group: "egg",
      within: true,
      shape: line([
        [-4, 11.3, 0.6],
        [-2, 13.4, 0.6],
        [2, 11, 0.6],
        [4, 13, 0.6],
      ]),
    },
    { material: "white", group: "egg", within: true, shape: oval(X + 3.6, Y - 19, 1.8, 2.2) },
    { material: "wing", group: "egg", within: true, shape: oval(X - 4, Y - 5.4, 2.2, 1.7) },
    { material: "wing", group: "egg", within: true, shape: oval(X + 4, Y - 4.6, 1.8, 1.4) },
  ];
}

/** A drop of the mountain that skips over the ground, with its fire behind it. */
function fireball(turn: number): SpritePart[] {
  const lick = swing(turn);
  const other = swing(turn, 0.25);

  /** SIZE times as large around its heart. */
  const flame = (size: number) =>
    rounded(
      (
        [
          [-11, 12],
          [-8, 20],
          [0, 23],
          [9, 22 + other],
          [17 + lick * 2, 28 + other],
          [14, 20],
          [24 + other * 2, 18 + lick],
          [15, 13],
          [18 + lick * 2, 7],
          [8, 3],
          [0, 1],
          [-8, 4],
        ] as const
      )
        .map(([x, up]): Spot => [x * size, 12 + (up - 12) * size])
        .map(at),
    );

  const spark = (shift: number, up: number): SpritePart => {
    const way = (turn + shift) % 1;

    return {
      material: "gold",
      group: `spark ${shift}`,
      shape: oval(X + 18 + way * 14, Y - up - way * 5, 1.8 - way, 1.8 - way),
    };
  };

  return [
    spark(0, 13),
    spark(0.5, 21),
    { material: "fire", group: "flame", shape: flame(1) },
    { material: "gold", group: "flame", within: true, shape: flame(0.74) },
    { material: "stone", group: "heart", shape: oval(X - 2, Y - 12, 7.4, 7) },
    {
      material: "fire",
      group: "heart",
      within: true,
      shape: line([
        [-8, 13, 0.9],
        [-4, 10, 1.1],
        [-1, 14, 1.1],
        [4, 11, 0.9],
      ]),
    },
  ];
}

/** The ground opens and spits out what is under it. */
function geyser(turn: number): SpritePart[] {
  /** A jet of fire: wide where it breaks out, and torn into three tongues at its tip. */
  const jet = (size: number, top: number) => {
    const sway = (up: number) => swing(turn, up / 40) * 1.5;
    const [left, right] = [swing(turn, 0.2) * 3, swing(turn, 0.6) * 3];

    return polygon(
      (
        [
          [-12 * size, 0],
          [-9.5 * size + sway(10), 10],
          [-9 * size + sway(20), 20],
          [-10.5 * size + sway(30), top * 0.72 + left],
          [-6 * size + sway(30), top * 0.64],
          [-2 * size + sway(40), top],
          [3 * size + sway(30), top * 0.7],
          [8.5 * size + sway(30), top * 0.84 + right],
          [9.5 * size + sway(20), 20],
          [9 * size + sway(10), 10],
          [12 * size, 0],
        ] as const
      ).map(at),
    );
  };

  /** Each one is thrown out, and falls beside it. */
  const drop = (side: number, shift: number): SpritePart => {
    const way = (turn + shift) % 1;

    return {
      material: way < 0.5 ? "gold" : "fire",
      group: `drop ${side} ${shift}`,
      shape: oval(
        X + side * (7 + way * 13),
        Y - 46 - Math.sin(way * Math.PI) * 7 + way * 30,
        2.4 - way,
        2.8 - way,
      ),
    };
  };

  const slab = (x: number, lean: number): SpritePart => ({
    material: "stone",
    group: `slab ${x}`,
    shape: polygon(
      (
        [
          [x - 6, 0],
          [x - 3 + lean, 7],
          [x + 3 + lean, 9],
          [x + 6, 0],
        ] as const
      ).map(at),
    ),
  });

  return [
    drop(-1, 0),
    drop(1, 0.3),
    drop(-1, 0.55),
    drop(1, 0.8),
    { material: "fire", group: "column", shape: jet(1, 51) },
    { material: "gold", group: "column", within: true, shape: jet(0.62, 40) },
    { material: "white", group: "column", within: true, shape: jet(0.28, 25) },
    slab(-13, -4),
    slab(13, 4),
  ];
}

/** A rock from the tail of the Wrecking Ball. Its edges and cracks show how it turns. */
function hurled(turn: number): SpritePart[] {
  const up = 14;
  const far = [13.5, 12, 14, 12.4, 13.8, 11.8, 13.6, 12.6];

  const around = (part: number, radius: number): Spot => {
    const angle = -(turn + part) * Math.PI * 2;

    return [Math.cos(angle) * radius, up - Math.sin(angle) * radius];
  };

  const crack = (part: number, material: Material): SpritePart => ({
    material,
    group: "rock",
    within: true,
    shape: line([
      [...around(part, 12.5), 1],
      [...around(part + 0.07, 8), 1.1],
      [...around(part - 0.02, 4), 0.8],
    ]),
  });

  return [
    {
      material: "stone",
      group: "rock",
      shape: polygon(far.map((radius, index) => at(around(index / far.length, radius)))),
    },
    {
      material: "gold",
      group: "rock",
      within: true,
      shape: polygon([around(0.02, 11), around(0.14, 12), around(0.1, 5)].map(at)),
    },
    crack(0.32, "dark"),
    crack(0.58, "dark"),
    crack(0.83, "gold"),
  ];
}

/** Thorns that a blow of the tail drives out of the ground, in a long row. */
function thorns(): SpritePart[] {
  const row = [
    [-40, 10, -3],
    [-29, 15, -2],
    [-17, 12, -2],
    [-6, 18, -1],
    [6, 13, 1],
    [18, 17, 2],
    [30, 12, 2],
    [40, 14, 3],
  ] as const;

  return row.flatMap(([x, high, lean], index): SpritePart[] => [
    {
      material: "twig",
      group: `heap ${index}`,
      shape: oval(X + x, Y, 7, 3.4),
    },
    {
      material: "bronze",
      group: `thorn ${index}`,
      shape: polygon(
        (
          [
            [x - 5, 0],
            [x - 2.6 + lean * 0.6, high * 0.6],
            [x + lean, high + 1],
            [x + 2.8 + lean * 0.6, high * 0.55],
            [x + 5, 0],
          ] as const
        ).map(at),
      ),
    },
    {
      material: "shell",
      group: `thorn ${index}`,
      within: true,
      shape: oval(X + x + lean, Y - high, 3.6, high * 0.36),
    },
  ]);
}

/** A roar that one can see: rings of air that open as they come. */
function roar(turn: number): SpritePart[] {
  const middle = 66;
  const tones: readonly Material[] = ["white", "gold", "fire", "body"];

  return tones.map((material, index): SpritePart => {
    const x = -24 + index * 14 + swing(turn, index * 0.25) * 1.6;
    const high = 10.5 - index * 1.7;
    const thick = 2.5 - index * 0.25;

    return {
      material,
      group: `ring ${index}`,
      shape: line([
        [x + 9, middle + high, thick * 0.5],
        [x + 3.4, middle + high * 0.72, thick * 0.9],
        [x, middle + high * 0.28, thick],
        [x, middle - high * 0.28, thick],
        [x + 3.4, middle - high * 0.72, thick * 0.9],
        [x + 9, middle - high, thick * 0.5],
      ]),
    };
  });
}

/** The ground breaks under a heavy foot, and what glows below looks out. */
function fissure(turn: number): SpritePart[] {
  const glow = swing(turn);

  const slab = (
    x: number,
    wide: number,
    high: number,
    lean: number,
    index: number,
  ): SpritePart => ({
    material: "stone",
    group: `slab ${index}`,
    shape: polygon(
      (
        [
          [x - wide, -2],
          [x - wide * 0.5 + lean, high],
          [x + wide * 0.6 + lean, high * 0.7],
          [x + wide, -2],
        ] as const
      ).map(at),
    ),
  });

  const crack = (part: number) =>
    polygon(
      (
        [
          [-57, 0],
          [-44, 2.4],
          [-32, 0.8],
          [-20, 2.8],
          [-6, 1.2],
          [8, 3],
          [20, 1],
          [34, 2.6],
          [46, 1],
          [57, 0],
          [45, -3.6],
          [31, -2],
          [18, -4.4],
          [4, -2.6],
          [-10, -4.6],
          [-24, -2.4],
          [-38, -4.2],
          [-49, -2],
        ] as const
      )
        .map(([x, up]): Spot => [x * (0.6 + part * 0.4), -0.6 + (up + 0.6) * part])
        .map(at),
    );

  const spark = (x: number, shift: number): SpritePart => {
    const way = (turn + shift) % 1;

    return {
      material: "gold",
      group: `spark ${x}`,
      shape: oval(X + x, Y - 2 - way * 9, 1.5 - way * 0.9, 1.5 - way * 0.9),
    };
  };

  return [
    { material: "dark", group: "crack", shape: crack(1.35) },
    { material: "fire", group: "crack", within: true, shape: crack(0.98 + glow * 0.05) },
    { material: "gold", group: "crack", within: true, shape: crack(0.5 + glow * 0.1) },
    slab(-58, 7, 6, -3, 0),
    slab(58, 7, 7, 3, 1),
    spark(-30, 0),
    spark(-4, 0.4),
    spark(24, 0.7),
  ];
}

/** A wave that Sailback pushes along. Its crest breaks towards Pyro. */
function tide(turn: number): SpritePart[] {
  const roll = swing(turn);

  const curl = (wide: number, high: number) =>
    rounded(
      (
        [
          [30, 0],
          [22, 7],
          [15, 18],
          [8, 29],
          [-2, 36 + roll],
          [-12, 35 + roll],
          [-18, 28],
          [-18.5, 21],
          [-13.5, 25],
          [-8.5, 24],
          [-7, 17],
          [-10, 8],
          [-18, 0],
        ] as const
      )
        .map(([x, up]): Spot => [x * wide, up * high])
        .map(at),
    );

  const drop = (shift: number, x: number, up: number): SpritePart => {
    const way = (turn + shift) % 1;

    return {
      material: "white",
      group: `drop ${shift}`,
      shape: oval(X + x - way * 7, Y - up - Math.sin(way * Math.PI) * 5 + way * 9, 1.7, 1.9),
    };
  };

  const foam = [-18, -10, -1, 9, 19, 28].map((x, index): SpritePart => ({
    material: "white",
    group: `foam ${index}`,
    shape: oval(
      X + x + swing(turn, index * 0.3),
      Y - 0.8,
      5.2,
      2.6 + swing(turn, index * 0.4) * 0.6,
    ),
  }));

  return [
    drop(0, -14, 33),
    drop(0.5, -6, 38),
    { material: "ice", group: "curl", shape: curl(1, 1) },
    {
      material: "white",
      group: "curl",
      within: true,
      shape: line([
        [-17.5, 23, 1.7],
        [-16.5, 29.5 + roll, 2],
        [-10, 34 + roll, 2.2],
        [0, 34.5 + roll, 1.8],
        [8, 28, 1],
      ]),
    },
    ...(
      [
        [2, 26, 15, 4],
        [7, 19, 21, 3],
        [-4, 18, 6, 3],
      ] as const
    ).map(([x, up, toX, toUp], index): SpritePart => ({
      material: index === 1 ? "white" : "ice",
      group: "curl",
      within: true,
      shape: line([
        [x, up, 0.7],
        [(x + toX) / 2 - 1, (up + toUp) / 2, 0.9],
        [toX, toUp, 0.7],
      ]),
    })),
    ...foam,
  ];
}

const PARTS: Record<Exclude<Attack, "fish">, (turn: number) => SpritePart[]> = {
  pillar,
  wave,
  snowball,
  frost,
  cyclone,
  bomb,
  fireball,
  geyser,
  boulder: hurled,
  spikes: thorns,
  roar,
  fissure,
  tide,
};

/** What a boss brings, TURN of the way through its movement. */
export const attackParts = (attack: Exclude<Attack, "fish">, turn: number) => PARTS[attack](turn);
