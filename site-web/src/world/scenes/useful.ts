import { clamp } from "../math";
import { YELLOW } from "../palette";
import { drawRaptor } from "../raptor";
import {
  drawBox,
  drawPicture,
  GOLD,
  type Material,
  type Stage,
  VIOLET,
  within,
  YOUNG,
} from "./stage";

const CREAM: Material = ["#ffffff", "#ffe6df", "#eebccb", "#47134f"];
const RUNNER = ["...aa", "..aaa", "aaa..", ".aa..", ".a.a."];

/** The lines of the program, as parts of the width of the screen. */
const LINES = [0.5, 0.72, 0.38, 0.6, 0.8];
const LINE_COLORS = [YELLOW, "#ff85b7", "#b99bff"];

const LENGTH = 9;
const TYPED = 3.6;
const BUILT = 4.2;

/** How many hurdles come in a second. */
const PACE = 1.15;

interface Screen {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Useful And Fun: Pyro writes a program, it becomes a small game, and Pyro plays along. */
export function drawUseful({ view, scale, time }: Stage) {
  const { context, width, ground, night } = view;
  const now = time % LENGTH;
  const isTyping = now < TYPED;
  const isPlaying = within(now, BUILT, 8.6);
  const beat = ((now - BUILT) * PACE) % 1;
  const hop = isPlaying ? Math.sin(clamp(beat * 1.7) * Math.PI) : 0;

  const wide = Math.round(scale * 46);
  const high = Math.round(scale * 34);
  const x = Math.round(width * 0.75 - wide / 2);
  const y = Math.round(ground - scale * 11 - high);

  drawBox(view, x + wide * 0.36, y + high, wide * 0.28, scale * 7, VIOLET);
  drawBox(view, x + wide * 0.12, ground - scale * 4, wide * 0.76, scale * 4, GOLD);
  drawBox(view, x, y, wide, high, CREAM);

  const edge = Math.max(2, Math.round(scale * 2.4));

  const screen: Screen = {
    x: x + edge,
    y: y + edge,
    width: wide - edge * 2,
    height: high - edge * 2,
  };

  context.fillStyle = "#1d1238";
  context.fillRect(screen.x, screen.y, screen.width, screen.height);

  if (isTyping) drawProgram(view.context, screen, now);
  else if (now < BUILT) drawProgress(view.context, screen, (now - TYPED) / (BUILT - TYPED));
  else drawGame(view, screen, now - BUILT, beat, hop);

  const tapping = 0.16 + (Math.sin(time * 20) > 0 ? 0.06 : 0);

  const pose = {
    ...YOUNG,
    look: 0.55,
    sway: time * 2,
    crouch: isTyping ? tapping : 0,
    flap: hop * 0.6,
    jaw: hop > 0.2 ? 0.55 : 0,
    blink: time % 3.1 < 0.12,
  };

  const feet = ground + 1 - hop * scale * 9;

  drawRaptor(context, Math.round(width * 0.27), feet, scale, pose, { night });
}

function drawProgram(context: CanvasRenderingContext2D, screen: Screen, now: number) {
  const row = Math.max(2, Math.round(screen.height / 6));
  const written = (now / 3.4) * LINES.length;

  LINES.forEach((wide, index) => {
    const part = clamp(written - index);

    if (part <= 0) return;

    const x = screen.x + 2 + (index % 3) * 2;
    const y = screen.y + 2 + index * row;
    const length = Math.round(wide * (screen.width - 8) * part);

    context.fillStyle = LINE_COLORS[index % LINE_COLORS.length]!;
    context.fillRect(x, y, length, Math.max(1, row - 2));

    if (part < 1 && now % 0.3 < 0.16) {
      context.fillStyle = "#ffffff";
      context.fillRect(x + length + 1, y, 2, Math.max(1, row - 2));
    }
  });
}

function drawProgress(context: CanvasRenderingContext2D, screen: Screen, done: number) {
  const x = screen.x + screen.width * 0.15;
  const y = screen.y + screen.height / 2 - 1;
  const width = screen.width * 0.7;

  context.fillStyle = "#3a2466";
  context.fillRect(x, y, width, 3);
  context.fillStyle = YELLOW;
  context.fillRect(x, y, width * done, 3);
}

function drawGame(view: Stage["view"], screen: Screen, played: number, beat: number, hop: number) {
  const { context } = view;
  const floor = screen.y + screen.height - 3;
  const last = screen.x + screen.width - 3;
  const hurdle = screen.x + screen.width - ((beat + 0.08) % 1) * screen.width;
  const points = Math.min(5, Math.floor(played * PACE) + 1);

  context.fillStyle = "#ff85b7";
  context.fillRect(screen.x, floor, screen.width, 3);
  context.fillStyle = YELLOW;
  context.fillRect(Math.round(clamp(hurdle, screen.x, last)), floor - 5, 4, 5);

  drawPicture(
    view,
    RUNNER,
    screen.x + screen.width * 0.4,
    floor - 5 - hop * screen.height * 0.5,
    1,
    { a: "#ffffff" },
  );

  const score = Array.from({ length: points }, () => "*").join(".");

  drawPicture(view, [score], screen.x + 3, screen.y + 3, 2, { "*": YELLOW });
}
