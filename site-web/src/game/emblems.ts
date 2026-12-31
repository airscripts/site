import { type Joint, oval, type Point, polygon, rounded, tube } from "../world/shapes";
import { CENTER, FEET, type Material, type SpritePart } from "../world/sprite";

/** Small signs for the cups. Each is drawn around its own middle, about 22 wide and 22 high: across,
 * and downwards. */
const X = CENTER;
const Y = FEET - 20;

const part = (material: Material, group: string, shape: SpritePart["shape"]): SpritePart => ({
  material,
  group,
  shape,
});

const on = (material: Material, group: string, shape: SpritePart["shape"]): SpritePart => ({
  ...part(material, group, shape),
  within: true,
});

const at = (points: readonly Point[]) => points.map(([x, y]) => [X + x, Y + y] as const);

const edge = (...points: readonly Point[]) => polygon(at(points));
const mass = (...points: readonly Point[]) => rounded(at(points));
const dot = (x: number, y: number, wide: number, high = wide) => oval(X + x, Y + y, wide, high);

const line = (...joints: readonly Joint[]) =>
  tube(joints.map(([x, y, radius]) => [X + x, Y + y, radius] as const));

const star = (far: number, near: number, points = 5, x = 0, y = 0) =>
  edge(
    ...Array.from({ length: points * 2 }, (_, index): Point => {
      const angle = (index / points) * Math.PI - Math.PI / 2;
      const radius = index % 2 === 0 ? far : near;

      return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
    }),
  );

const flame = (x: number, y: number, size: number, group: string): SpritePart[] => [
  part(
    "fire",
    group,
    mass(
      [x, y - 11 * size],
      [x + 3 * size, y - 5 * size],
      [x + 6 * size, y - 6 * size],
      [x + 7 * size, y + 3 * size],
      [x, y + 9 * size],
      [x - 7 * size, y + 3 * size],
      [x - 5 * size, y - 3 * size],
      [x - 2 * size, y - 5 * size],
    ),
  ),
  on("gold", group, dot(x, y + 4 * size, 4 * size, 4.6 * size)),
];

const feather = (
  x: number,
  lean: number,
  group: string,
  material: Material = "body",
): SpritePart[] => [
  part(
    material,
    group,
    mass([x - 3, 8], [x - 4 + lean, -2], [x + lean, -10], [x + 4 + lean, -2], [x + 3, 8]),
  ),
  on("white", group, line([x, 10, 0.6], [x + lean, -6, 0.6])),
];

const calendar = (): SpritePart[] => [
  part("white", "page", edge([-9, -8], [9, -8], [9, 9], [-9, 9])),
  on("fire", "page", edge([-9, -8], [9, -8], [9, -3], [-9, -3])),
  part("dark", "left ring", line([-5, -10, 1], [-5, -6, 1])),
  part("dark", "right ring", line([5, -10, 1], [5, -6, 1])),
  part("leaf", "tick", line([-4, 2, 1.3], [-1, 5, 1.3], [5, -1, 1.3])),
];

const sword = (flip: 1 | -1, group: string): SpritePart[] => [
  part(
    "ice",
    `${group} blade`,
    edge([-9 * flip, -10], [-5 * flip, -9], [6 * flip, 3], [4 * flip, 5], [-8 * flip, -6]),
  ),
  part("gold", `${group} guard`, line([2 * flip, 7, 1.3], [8 * flip, 1, 1.3])),
  part("twig", `${group} grip`, line([6 * flip, 5, 1.3], [9 * flip, 8, 1.3])),
];

export const EMBLEMS = {
  foot: () => [
    part("body", "sole", mass([-4, 9], [-5, 3], [0, -1], [5, 3], [4, 9], [0, 10])),
    part("body", "left toe", line([-6, -1, 2], [-8, -6, 1])),
    part("body", "middle toe", line([0, -4, 2.2], [0, -10, 1])),
    part("body", "right toe", line([6, -1, 2], [8, -6, 1])),
  ],
  flag: () => [
    part("twig", "pole", line([-7, -10, 1.1], [-7, 11, 1.1])),
    part("white", "flag", edge([-6, -10], [10, -8], [10, 3], [-6, 2])),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((field) => {
      const x = -6 + (field % 3) * 5.4;
      const y = -11 + Math.floor(field / 3) * 4.8;

      return field % 2 === 0
        ? [on("dark", "flag", edge([x, y], [x + 5.4, y], [x + 5.4, y + 4.8], [x, y + 4.8]))]
        : [];
    }),
  ],
  continents: () => [
    part("ice", "sea", dot(0, 0, 11, 11)),
    on("leaf", "sea", mass([-9, -6], [-3, -8], [-1, -2], [-5, 1], [-3, 8], [-8, 4])),
    on("leaf", "sea", mass([2, -8], [9, -5], [8, 2], [5, 8], [3, 1])),
    part("white", "left arrow", edge([-1.6, -2], [-1.6, 4], [-5, 1])),
    part("white", "right arrow", edge([1.6, -2], [1.6, 4], [5, 1])),
  ],
  moon: () => [
    part("gold", "moon", dot(-1, 0, 9.6)),
    part("dark", "night", dot(3.6, -2.6, 8.2)),
    part("white", "star", star(3.4, 1.2, 4, 5, -3)),
  ],
  planet: () => [
    part("crystal", "planet", dot(0, 0, 7.6)),
    on("body", "planet", line([-7, -2, 1], [7, -3, 1])),
    part("gold", "ring", line([-11, 4, 1], [0, 4, 1.5], [11, -4, 1])),
  ],
  globe: () => [
    part("ice", "globe", dot(0, -1, 8.6)),
    on("leaf", "globe", mass([-8, -4], [-1, -8], [2, -3], [-3, 0], [-5, 6])),
    on("leaf", "globe", mass([3, 0], [8, -1], [6, 6], [3, 5])),
    part("gold", "path", line([-10, 5, 1.2], [0, 10, 1.2], [9, 6, 1.2])),
    part("gold", "tip", edge([7, 2], [12, 3], [9, 9])),
  ],
  warm: () => flame(0, 1, 0.9, "flame"),
  star: () => [part("gold", "star", star(11, 4.8, 5, 0, 1))],
  temple: () => [
    part("white", "roof", edge([-11, -4], [0, -11], [11, -4])),
    ...[-7.5, 0, 7.5].map((x, index) =>
      part("shell", `column ${index}`, line([x, -2, 1.6], [x, 6, 1.6])),
    ),
    part("white", "step", edge([-11, 7], [11, 7], [11, 10], [-11, 10])),
  ],
  sun: () => [
    part("fire", "rays", star(11.5, 7, 9)),
    part("gold", "sun", dot(0, 0, 6.4)),
    part("dark", "left eye", dot(-2.4, -0.6, 0.9, 1.3)),
    part("dark", "right eye", dot(2.4, -0.6, 0.9, 1.3)),
    part("dark", "smile", line([-2.4, 2.6, 0.6], [0, 3.6, 0.6], [2.4, 2.6, 0.6])),
  ],
  // Hills with the sun between them.
  valley: () => [
    part("gold", "sun", dot(1, -3, 6)),
    part("leaf", "far", mass([-13, 9], [-9, -2], [-4, -3], [2, 9])),
    part("leaf", "near", mass([-3, 9], [4, 1], [9, -1], [13, 9])),
    part("twig", "ground", edge([-12, 7], [12, 7], [10, 10], [-10, 10])),
  ],
  quill: () => feather(0, 2, "feather", "platinum"),
  book: () => [
    part("twig", "cover", edge([-12, -7], [12, -7], [12, 9], [-12, 9])),
    part("white", "left", edge([-10, -9], [-0.6, -6.5], [-0.6, 7], [-10, 5])),
    part("white", "right", edge([10, -9], [0.6, -6.5], [0.6, 7], [10, 5])),
    part("dark", "mark", line([-7, -4, 0.7], [-4, -3.2, 0.7])),
    part("body", "print", dot(5, -1, 2.4, 2.8)),
  ],
  feather: () => feather(0, 2, "feather"),
  feathers: () => [
    ...feather(-4, -4, "left"),
    ...feather(4, 4, "right"),
    ...feather(0, 0, "middle"),
  ],
  pillow: () => [
    part(
      "ice",
      "pillow",
      mass([-11, -6], [0, -5], [11, -7], [9, 0], [11, 7], [0, 6], [-11, 8], [-9, 0]),
    ),
    ...feather(5, 3, "feather").map((item) => ({ ...item, group: `loose ${item.group}` })),
  ],
  mattress: () => [
    part("body", "low", mass([-11, 5], [11, 5], [11, 10], [-11, 10])),
    part("ice", "middle", mass([-11, -1], [11, -1], [11, 4], [-11, 4])),
    part("gold", "high", mass([-11, -7], [11, -7], [11, -2], [-11, -2])),
    part("white", "pillow", mass([-10, -11], [-2, -11], [-2, -7], [-10, -7])),
  ],
  razor: () => [
    part("ice", "blade", edge([-11, -7], [5, -7], [5, -1], [-10, -1])),
    part("twig", "handle", line([5, -4, 2], [8, 3, 2], [3, 9, 2])),
  ],
  devil: () => [
    part("gold", "left horn", edge([-8, -3], [-10, -11], [-3, -7])),
    part("gold", "right horn", edge([8, -3], [10, -11], [3, -7])),
    part("fire", "face", dot(0, 1, 8.6, 8.2)),
    part("dark", "left eye", edge([-6, -2], [-1.6, 0.6], [-5, 1.6])),
    part("dark", "right eye", edge([6, -2], [1.6, 0.6], [5, 1.6])),
    part("white", "grin", mass([-5, 4], [0, 5], [5, 4], [0, 8])),
  ],
  pole: () => [
    part("white", "pole", edge([-4, -7], [4, -7], [4, 8], [-4, 8])),
    on("fire", "pole", line([-6, 0, 1.4], [6, -8, 1.4])),
    on("ice", "pole", line([-6, 5, 1.4], [6, -3, 1.4])),
    on("fire", "pole", line([-6, 10, 1.4], [6, 2, 1.4])),
    part("gold", "cap", mass([-6, -7], [0, -12], [6, -7])),
    part("gold", "foot", edge([-6, 8], [6, 8], [5, 11], [-5, 11])),
  ],
  fire: () => flame(0, 1, 1.12, "flame"),
  wildfire: () => [
    ...flame(-5, 0, 0.8, "left"),
    ...flame(5, 0, 0.8, "right"),
    ...flame(0, 3, 0.86, "near"),
  ],
  volcano: () => [
    part("fire", "smoke", mass([-3, -4], [-5, -10], [0, -8], [4, -11], [3, -4])),
    part("wing", "mountain", edge([-11, 10], [-4, -4], [4, -4], [11, 10])),
    on("gold", "mountain", line([-1, -5, 2.2], [-2, 1, 1], [1, 6, 0.8])),
  ],
  umbrella: () => [
    part("twig", "stick", line([0, -4, 0.9], [0, 8, 0.9], [3, 9.4, 0.9], [4, 7, 0.9])),
    part(
      "body",
      "roof",
      mass([-11, 1], [-8, -7], [0, -10], [8, -7], [11, 1], [5, -1], [0, 1], [-5, -1]),
    ),
    on("white", "roof", line([0, -10, 1.4], [0, 1, 1.4])),
  ],
  storm: () => [
    part("gold", "bolt", edge([2, 0], [-4, 6], [0, 6], [-3, 12], [5, 4], [1, 4], [4, 0])),
    part("ice", "cloud", dot(-5, -3, 5.6, 4.6)),
    part("ice", "cloud", dot(4.6, -3, 6, 4.8)),
    part("ice", "cloud", dot(0, -6.4, 5.6, 5)),
  ],
  shell: () => [
    part("shell", "egg", dot(0, 0, 8, 10.6)),
    on("gold", "egg", dot(-3, -4, 2.4)),
    on("body", "egg", dot(3.6, 2, 2.8)),
    on("wing", "egg", dot(-3, 5, 1.8)),
  ],
  omelette: () => [
    part("dark", "pan", dot(-1, 1, 10.4, 9)),
    part("dark", "handle", line([8, -4, 1.4], [12, -8, 1.4])),
    part("white", "egg", mass([-8, 0], [-3, -6], [3, -4], [6, 1], [2, 6], [-5, 6])),
    part("gold", "yolk", dot(-1, 0, 3.2)),
  ],
  rubble: () => [
    part("stone", "left", edge([-10, 8], [-9, -5], [-2, -9], [-3, -1], [-5, 2], [-2, 8])),
    part("stone", "right", edge([1, 8], [-1, 2], [1, -1], [1, -8], [8, -5], [10, 8])),
    part("gold", "spark", star(4, 1.4, 4, 0, -7)),
  ],
  hammer: () => [
    part("twig", "handle", line([-7, 9, 1.6], [3, -3, 1.6])),
    part("stone", "head", edge([-4, -7], [2, -11], [11, -2], [6, 3])),
  ],
  six: () =>
    (["body", "gold", "leaf", "ice", "wing", "fire"] as const).map((material, index) => {
      const angle = (index / 6) * Math.PI * 2;

      return part(
        material,
        `token ${index}`,
        dot(Math.cos(angle) * 7.4, Math.sin(angle) * 7.4, 3.4),
      );
    }),
  bag: () => [
    part("wing", "bag", mass([-8, -2], [0, -4], [8, -2], [10, 6], [0, 10], [-10, 6])),
    part("gold", "string", line([-4, -4.6, 1.2], [4, -4.6, 1.2])),
    part("wing", "neck", mass([-5, -10], [0, -8], [5, -10], [3, -6], [-3, -6])),
    part("gold", "sign", star(4.6, 1.8, 4, 0, 3)),
  ],
  coins: () =>
    [8, 4, 0, -4].map((y, index) =>
      part("gold", `coin ${index}`, dot(index % 2 === 0 ? -1 : 1.4, y, 8.4, 3.2)),
    ),
  chicks: () => [
    part("shell", "left", dot(-5, 2, 4.8, 6.4)),
    part("shell", "right", dot(5, 2, 4.8, 6.4)),
    on("body", "left", dot(-6, 0, 1.8)),
    on("gold", "right", dot(6, 3, 1.8)),
    part("fire", "heart", mass([0, -4], [-4, -8], [-2, -11], [0, -9], [2, -11], [4, -8])),
  ],
  dawn: () => [
    part("gold", "sun", dot(0, 3, 7)),
    part("fire", "rays", star(3, 1, 4, 0, -8)),
    part("fire", "left ray", star(2.6, 1, 4, -8, -4)),
    part("fire", "right ray", star(2.6, 1, 4, 8, -4)),
    part("wing", "land", edge([-12, 4], [12, 4], [12, 10], [-12, 10])),
  ],
  eggs: () => [
    part("shell", "left", dot(-6, 3, 4.6, 6)),
    part("shell", "right", dot(6, 3, 4.6, 6)),
    part("shell", "middle", dot(0, -1, 5.4, 7.4)),
    on("body", "middle", dot(1.6, -3, 2)),
  ],
  phoenix: () => [
    part("fire", "left wing", mass([-1, 2], [-11, -4], [-11, -10], [-5, -6])),
    part("fire", "right wing", mass([1, 2], [11, -4], [11, -10], [5, -6])),
    part("gold", "tail", edge([-3, 2], [0, 12], [3, 2])),
    part("gold", "body", mass([-3, 4], [-3, -4], [0, -10], [3, -4], [3, 4])),
    part("dark", "eye", dot(0.4, -6, 0.9)),
  ],
  drop: () => [
    part("ice", "drop", mass([0, -11], [5, -2], [6, 4], [0, 9], [-6, 4], [-5, -2])),
    on("white", "drop", dot(-2.4, 3, 1.4, 2.6)),
  ],
  dotted: () => [part("white", "dot", dot(0, 0, 3))],
  penguin: () => [
    part("wing", "left wing", mass([-6, -3], [-10, 5], [-6, 4])),
    part("wing", "right wing", mass([6, -3], [10, 5], [6, 4])),
    part("dark", "body", dot(0, 0, 7, 10)),
    part("white", "belly", dot(0, 3, 4.4, 6)),
    part("white", "left eye", dot(-2.4, -5, 1.5)),
    part("white", "right eye", dot(2.4, -5, 1.5)),
    part("gold", "beak", edge([-2, -3.4], [2, -3.4], [0, 0])),
    part("gold", "feet", line([-4, 10, 1.4], [4, 10, 1.4])),
  ],
  glass: () => [
    part("ice", "glass", edge([-7, -9], [7, -9], [1, 0], [7, 9], [-7, 9], [-1, 0])),
    on("gold", "glass", edge([-6, 9], [6, 9], [0, 3])),
    on("gold", "glass", edge([-4, -4], [4, -4], [0, 1])),
    part("twig", "high", line([-8, -10, 1.2], [8, -10, 1.2])),
    part("twig", "low", line([-8, 10, 1.2], [8, 10, 1.2])),
  ],
  nest: () => [
    part("shell", "left", dot(-4, -2, 4, 5.4)),
    part("shell", "right", dot(4, -2, 4, 5.4)),
    part("twig", "nest", mass([-11, 0], [11, 0], [7, 8], [-7, 8])),
    on("gold", "nest", line([-9, 3, 0.7], [8, 1, 0.7])),
    on("gold", "nest", line([-7, 6, 0.7], [8, 5, 0.7])),
  ],
  hat: () => [
    part("wing", "hat", edge([-6, -11], [6, -11], [5.4, 5], [-5.4, 5])),
    on("gold", "hat", edge([-7, 0], [7, 0], [7, 3.4], [-7, 3.4])),
    part("wing", "brim", mass([-11, 5], [11, 5], [9, 8.4], [-9, 8.4])),
    ...feather(7, 2, "feather"),
  ],
  calendar,
  jar: () => [
    part("ice", "jar", mass([-7, -6], [7, -6], [9, 0], [8, 9], [-8, 9], [-9, 0])),
    on("body", "jar", line([-4, 7, 1.4], [-6, 1, 1.4])),
    on("gold", "jar", line([0, 7, 1.4], [1, -1, 1.4])),
    on("leaf", "jar", line([4, 7, 1.4], [6, 2, 1.4])),
    part("twig", "lid", edge([-7, -10], [7, -10], [7, -6.6], [-7, -6.6])),
  ],
  chest: () => [
    part("twig", "lid", mass([-10, -1], [-9, -7], [0, -9], [9, -7], [10, -1])),
    part("twig", "box", edge([-10, 0], [10, 0], [10, 9], [-10, 9])),
    on("gold", "box", line([-10, 1, 1], [10, 1, 1])),
    on("gold", "lid", line([0, -9, 1.2], [0, 0, 1.2])),
    part("gold", "lock", dot(0, 2, 2.6)),
    on("dark", "lock", dot(0, 2.4, 0.9)),
  ],
  picture: () => [
    part("gold", "frame", edge([-11, -9], [11, -9], [11, 9], [-11, 9])),
    on("ice", "frame", edge([-8, -6], [8, -6], [8, 6], [-8, 6])),
    on("white", "frame", dot(4, -2.6, 1.9)),
    on("leaf", "frame", edge([-8, 6], [-8, 3], [-3, -2], [1, 3], [4, 1], [8, 4], [8, 6])),
  ],
  peak: () => [
    part("wing", "far", edge([-11, 9], [-4, -4], [3, 9])),
    part("ice", "near", edge([-4, 9], [4, -10], [11, 9])),
    on("white", "near", edge([0, -1], [4, -10], [7.6, -1], [5, -3], [3, 0])),
    on("white", "far", edge([-7, 1.4], [-4, -4], [-1, 1.4], [-4, 0])),
  ],
  heart: () => [
    part(
      "fire",
      "heart",
      mass([0, -5], [5, -9], [10, -5], [8, 2], [0, 10], [-8, 2], [-10, -5], [-5, -9]),
    ),
    on("white", "heart", line([-6, -4, 1.2], [-4, -6, 1.2])),
  ],
  hanger: () => [
    part("twig", "hook", line([2, -10, 1], [-1, -10, 1], [-1, -8, 1], [0, -5, 1])),
    part(
      "wing",
      "coat",
      mass([-3, -4], [3, -4], [10, 1], [8, 4], [6, 10], [-6, 10], [-8, 4], [-10, 1]),
    ),
    on("gold", "coat", line([0, -4, 0.8], [0, 10, 0.8])),
    on("gold", "coat", line([-6, 9, 0.8], [6, 9, 0.8])),
  ],
  quills: () => [
    ...feather(-5, -4, "left", "platinum"),
    ...feather(5, 4, "right", "platinum"),
    ...feather(0, 0, "middle", "gold"),
  ],
  crystal: () => [
    part("crystal", "left", edge([-9, 9], [-8, 0], [-5, -4], [-2, 1], [-2, 9])),
    part("crystal", "right", edge([2, 9], [3, 2], [6, -2], [9, 2], [9, 9])),
    part("ice", "middle", edge([-4, 9], [-4, -4], [0, -11], [4, -4], [4, 9])),
    on("white", "middle", line([-1.6, -4, 0.7], [-1.6, 6, 0.7])),
  ],
  again: () => [
    part(
      "leaf",
      "ring",
      line(
        [5, -6.4, 1.8],
        [-1, -8.6, 1.8],
        [-7.4, -4, 1.8],
        [-8, 3, 1.8],
        [-2, 8, 1.8],
        [5, 7, 1.8],
        [8.4, 1.4, 1.8],
      ),
    ),
    part("leaf", "tip", edge([2, -11], [11, -7], [4, -1])),
  ],
  helix: () => [
    ...[-7.4, -2.6, 2.6, 7.4].map((y, index) =>
      part(
        "white",
        `rung ${index}`,
        line([-Math.cos(y / 3.4) * 5, y, 0.8], [Math.cos(y / 3.4) * 5, y, 0.8]),
      ),
    ),
    part(
      "body",
      "one",
      line(
        ...Array.from({ length: 12 }, (_, step): Joint => [
          Math.cos((step * 2 - 11) / 3.4) * 6,
          step * 2 - 11,
          1.5,
        ]),
      ),
    ),
    part(
      "ice",
      "two",
      line(
        ...Array.from({ length: 12 }, (_, step): Joint => [
          -Math.cos((step * 2 - 11) / 3.4) * 6,
          step * 2 - 11,
          1.5,
        ]),
      ),
    ),
  ],
  apple: () => [
    part(
      "body",
      "apple",
      mass([0, -4], [6, -7], [10, 0], [5, 9], [0, 8], [-5, 9], [-10, 0], [-6, -7]),
    ),
    on("gold", "apple", dot(-5, -2, 1.6, 2.4)),
    part("twig", "stem", line([0, -5, 0.9], [1.4, -10, 0.9])),
    part("leaf", "leaf", mass([1, -7], [7, -11], [8, -7])),
  ],
  skull: () => [
    part(
      "white",
      "skull",
      mass([-9, -3], [-5, -9], [5, -9], [9, -3], [6, 4], [4, 9], [-4, 9], [-6, 4]),
    ),
    part("dark", "left eye", dot(-3.6, -1.6, 2.4, 2.8)),
    part("dark", "right eye", dot(3.6, -1.6, 2.4, 2.8)),
    part("dark", "nose", edge([-1, 4], [0, 2], [1, 4])),
  ],
  balloons: () => [
    part("white", "strings", line([-6, 0, 0.5], [0, 11, 0.5], [6, 0, 0.5])),
    part("fire", "left", dot(-6, -3, 4.4, 5.4)),
    part("ice", "right", dot(6, -3, 4.4, 5.4)),
    part("gold", "middle", dot(0, -6, 4.6, 5.6)),
  ],
  crown: () => [
    part("gold", "crown", edge([-10, 7], [-11, -6], [-5, 0], [0, -10], [5, 0], [11, -6], [10, 7])),
    on("body", "crown", dot(0, 3, 2)),
    on("ice", "crown", dot(-6, 4, 1.4)),
    on("ice", "crown", dot(6, 4, 1.4)),
  ],
  sword: () => sword(1, "sword"),
  swords: () => [...sword(-1, "far"), ...sword(1, "near")],
  shield: () => [
    part("ice", "shield", mass([-9, -8], [0, -10], [9, -8], [8, 2], [0, 10], [-8, 2])),
    on("gold", "shield", line([0, -10, 1.6], [0, 10, 1.6])),
    on("gold", "shield", line([-9, -2, 1.6], [9, -2, 1.6])),
  ],
  bone: () => [
    part("white", "bone", line([-6, 5, 1.8], [6, -5, 1.8])),
    ...(
      [
        [-9, 5],
        [-6, 8.6],
        [9, -5],
        [6, -8.6],
      ] as const
    ).map(([x, y]) => part("white", "bone", dot(x, y, 3))),
  ],
  drumstick: () => [
    part("white", "bone", line([2, 3, 1.4], [8, 8, 1.4])),
    part("white", "bone", dot(9, 7, 2)),
    part("white", "bone", dot(7, 9.4, 2)),
    part("twig", "meat", mass([-9, -3], [-3, -10], [5, -5], [4, 3], [-4, 5])),
    on("gold", "meat", dot(-4, -4, 1.8, 2.6)),
  ],
  unknown: () => [
    part(
      "white",
      "mark",
      line([-4.6, -5, 1.8], [0, -9, 1.8], [4.8, -5, 1.8], [0, 0, 1.8], [0, 3, 1.8]),
    ),
    part("white", "point", dot(0, 8.4, 2)),
  ],
} satisfies Record<string, () => SpritePart[]>;

export type Emblem = keyof typeof EMBLEMS;
