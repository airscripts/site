/**
 * Draws the QR code of Links in the colors of the dawn, once for a dark ground and once for a light one.
 * Run it with `pnpm qr` after a change of a color or the logo. A browser test reads both as a phone does.
 */
import { readFile, writeFile } from "node:fs/promises";

const LOGO = new URL("../../site-assets/brand/svg/airscript-favicon.svg", import.meta.url);
const IMAGES = new URL("../public/images/", import.meta.url);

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

/** From top to bottom, each clear enough on its ground for a camera. */
const PICTURES = [
  { to: "links-qr-night.svg", dawn: ["#ffd447", "#ffb52e", "#ff9a5c", "#ff7f8a", "#ff5c9f"] },
  { to: "links-qr-day.svg", dawn: ["#1d1238", "#3a1d6e", "#5a2d9c", "#8a2f95", "#b0307f"] },
];

const LOGO_SIZE = 7;
const EYE_SIZE = 7;

const SIZE = CODE.length;
const LOGO_START = (SIZE - LOGO_SIZE) / 2;

const isInLogo = (at: number) => at >= LOGO_START && at < LOGO_START + LOGO_SIZE;

/** Where AT lies inside an eye, or nothing when it lies between two. */
function inEye(at: number): number | undefined {
  if (at < EYE_SIZE) return at;

  return at >= SIZE - EYE_SIZE ? at - (SIZE - EYE_SIZE) : undefined;
}

/** The three large corners look the same, and everything else follows the DAWN. */
function colorOf(x: number, y: number, dawn: readonly string[]): string {
  const column = inEye(x);
  const row = inEye(y);
  const isFourthCorner = x >= EYE_SIZE && y >= EYE_SIZE;

  if (column === undefined || row === undefined || isFourthCorner) {
    return dawn[Math.floor((y / SIZE) * dawn.length)]!;
  }

  const isPupil = [column, row].every((at) => at >= 2 && at <= 4);

  return isPupil ? dawn.at(-1)! : dawn[0]!;
}

function squares(dawn: readonly string[]): string {
  const shapes = new Map<string, string>();

  CODE.forEach((line, y) => {
    for (let x = 0; x < SIZE; x += 1) {
      if (line[x] !== "#" || (isInLogo(x) && isInLogo(y))) continue;

      const color = colorOf(x, y, dawn);

      shapes.set(color, `${shapes.get(color) ?? ""}M${x} ${y}h1v1h-1z`);
    }
  });

  return [...shapes].map(([color, shape]) => `<path fill="${color}" d="${shape}"/>`).join("");
}

const drawing = (await readFile(LOGO, "utf8")).replace(/<title>.*?<\/title>/, "").trim();
const ownSize = 'width="512" height="512"';
const place = `x="${LOGO_START}" y="${LOGO_START}" width="${LOGO_SIZE}" height="${LOGO_SIZE}"`;

// In another size the logo would cover the code.
if (!drawing.includes(ownSize)) throw new Error(`The logo needs ${ownSize}.`);

const logo = drawing.replace(ownSize, place);

for (const { to, dawn } of PICTURES) {
  const picture =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">` +
    `<g shape-rendering="crispEdges">${squares(dawn)}</g>${logo}</svg>\n`;

  await writeFile(new URL(to, IMAGES), picture);
}
