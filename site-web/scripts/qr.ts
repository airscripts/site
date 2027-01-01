/**
 * Draws the QR code of Links in the colors of the dawn, with the logo in the middle. Run it with
 * `pnpm qr` after a change of a color or the logo. A browser test reads the code as a phone does.
 */
import { readFile, writeFile } from "node:fs/promises";

const LOGO = new URL("../../site-assets/brand/svg/airscript-favicon.svg", import.meta.url);
const PICTURE = new URL("../public/images/links-qr.svg", import.meta.url);

/** The code of https://links.airscript.it: version 3, where a quarter may be covered (level Q). */
const CODE = [
  "#######..##..#######..#######",
  "#.....#.........##..#.#.....#",
  "#.###.#.#.#.####.#.##.#.###.#",
  "#.###.#..#.###.##.##..#.###.#",
  "#.###.#.#..#.#.##.#...#.###.#",
  "#.....#.####.#.#..##..#.....#",
  "#######.#.#.#.#.#.#.#.#######",
  ".............##.###..........",
  ".#..#.#.##..##..#.#.##.##.#..",
  "........#....##.##.##########",
  "..#.###...#..#.#.....#.#.##.#",
  ".#..#..#.#..###..##.##.#.#.##",
  ".#..#.#...###.####.##..#.#..#",
  "#.##.#.###.##.#.##....#.#.###",
  "#...####.####.#.#.#...#.#...#",
  "#...##.#...##.#.#...####.#.#.",
  "###...###.#.#..##......#.....",
  "#...##.#..#..##...#...#####.#",
  "..#####.#.#..###....#....##.#",
  ".......#..#....####....###.#.",
  "####..#.##..###..##.#####...#",
  "........###.##.##.###...#.###",
  "#######.....####.#.##.#.#...#",
  "#.....#.....#..######...##..#",
  "#.###.#.#.#.......#######...#",
  "#.###.#..#.#..#.##.....#.###.",
  "#.###.#..###.##.#.####....###",
  "#.....#.#.#####..#..#..#.#.##",
  "#######...####.#.#..#.#.##.#.",
];

/** The empty edge that a camera needs around a code, in squares. */
const EDGE = 4;

const LOGO_SIZE = 7;
const EYE_SIZE = 7;

const SIZE = CODE.length;
const WHOLE = SIZE + 2 * EDGE;
const LOGO_START = (SIZE - LOGO_SIZE) / 2;

const GROUND = "#fff6f2";
const EYE = "#1d1238";
const PUPIL = "#b0307f";

/** From night to dawn, each dark enough on the ground for a camera. */
const DAWN = ["#1d1238", "#3a1d6e", "#5a2d9c", "#8a2f95", "#b0307f"];

const isInLogo = (at: number) => at >= LOGO_START && at < LOGO_START + LOGO_SIZE;

/** Where AT lies inside an eye, or nothing when it lies between two. */
function inEye(at: number): number | undefined {
  if (at < EYE_SIZE) return at;

  return at >= SIZE - EYE_SIZE ? at - (SIZE - EYE_SIZE) : undefined;
}

/** The three large corners keep one color, and everything else follows the dawn. */
function colorOf(x: number, y: number): string {
  const column = inEye(x);
  const row = inEye(y);
  const isFourthCorner = x >= EYE_SIZE && y >= EYE_SIZE;

  if (column === undefined || row === undefined || isFourthCorner) {
    return DAWN[Math.floor((y / SIZE) * DAWN.length)]!;
  }

  const isPupil = [column, row].every((at) => at >= 2 && at <= 4);

  return isPupil ? PUPIL : EYE;
}

const shapes = new Map<string, string>();

CODE.forEach((line, y) => {
  for (let x = 0; x < SIZE; x += 1) {
    if (line[x] !== "#" || (isInLogo(x) && isInLogo(y))) continue;

    const color = colorOf(x, y);
    const square = `M${x + EDGE} ${y + EDGE}h1v1h-1z`;

    shapes.set(color, (shapes.get(color) ?? "") + square);
  }
});

const paths = [...shapes].map(([color, shape]) => `<path fill="${color}" d="${shape}"/>`);
const logo = (await readFile(LOGO, "utf8")).replace(/<title>.*?<\/title>/, "").trim();
const place = `x="${LOGO_START + EDGE}" y="${LOGO_START + EDGE}"`;
const size = `width="${LOGO_SIZE}" height="${LOGO_SIZE}"`;

const picture = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WHOLE} ${WHOLE}">`,
  `<path fill="${GROUND}" d="M0 0h${WHOLE}v${WHOLE}H0z"/>`,
  `<g shape-rendering="crispEdges">${paths.join("")}</g>`,
  logo.replace('width="512" height="512"', `${place} ${size}`),
  "</svg>\n",
];

await writeFile(PICTURE, picture.join(""));
