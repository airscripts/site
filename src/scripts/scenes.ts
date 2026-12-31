import { drawBeyond } from "../world/scenes/beyond";
import { Ending } from "../world/scenes/ending";
import { drawChase } from "../world/scenes/chase";
import { drawShared } from "../world/scenes/shared";
import { drawSimple } from "../world/scenes/simple";
import { drawHills, drawTurf, SmallSky, type Stage } from "../world/scenes/stage";
import { drawTrap } from "../world/scenes/trap";
import { drawUseful } from "../world/scenes/useful";
import { paintSign, type Sign } from "../world/signs";
import { View } from "../world/view";
import { type Frame, startClock } from "./clock";
import { currentTheme, onThemeChange } from "./theme";

const SCENES: Record<
  string,
  { draw: (stage: Stage) => void; hasMeadow?: boolean; isBare?: boolean; hasWords?: boolean }
> = {
  useful: { draw: drawUseful, hasMeadow: true },
  shared: { draw: drawShared, hasMeadow: true },
  simple: { draw: drawSimple, hasMeadow: true },
  beyond: { draw: drawBeyond },
  chase: { draw: drawChase, hasWords: true },
  trap: { draw: drawTrap, isBare: true },
};

/** The moment at which a scene tells the most, for people who see one still picture. */
const STILL: Record<string, number> = {
  useful: 5.1,
  shared: 3.2,
  simple: 7,
  beyond: 7.8,
  chase: 2.6,
  trap: 1.4,
};

/** From this width on, words leave room for the sun and the moon beside them. */
const BESIDE = 62.5;

const textSize = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/** Screen pixels for each pixel of a small picture, which needs finer ones than the hero. */
const cellSize = () => (innerWidth < 700 ? 1.5 : 2);

type Draw = (frame: Frame) => void;

function isOnScreen(canvas: HTMLCanvasElement) {
  const { top, bottom } = canvas.getBoundingClientRect();

  return bottom > 0 && top < innerHeight;
}

/** The size of a picture that fills its box, whose height the style sheet decides. */
function measure(canvas: HTMLCanvasElement) {
  const cell = cellSize();
  const box = canvas.parentElement!;

  return {
    cell,
    width: Math.ceil(box.clientWidth / cell),
    height: Math.round(box.clientHeight / cell),
  };
}

function prepareScene(canvas: HTMLCanvasElement, name: string): Draw | undefined {
  const scene = SCENES[name];

  if (!scene) return undefined;

  const view = new View(canvas, 1);
  const sky = new SmallSky();

  return (frame) => {
    const { cell, width, height } = measure(canvas);
    const time = frame.still ? (STILL[name] ?? frame.time) : frame.time;

    view.night = currentTheme() === "night" ? 1 : 0;

    view.resize({
      cell,
      width,
      height,
      unit: 3.4 / cell,
      ground: height - Math.round(height * 0.17),
    });

    // The moon is as bright as the words, so it shines only where there is room beside them.
    const hasLight = !scene.hasWords || innerWidth >= BESIDE * textSize();

    if (!scene.isBare) sky.draw(view, time, hasLight);

    if (scene.hasMeadow) {
      drawHills(view);
      drawTurf(view);
    }

    scene.draw({ view, time, scale: Math.min(height / 94, width / 140) });
  };
}

function prepareEnding(canvas: HTMLCanvasElement): Draw {
  const view = new View(canvas, 1);
  const ending = new Ending();

  return ({ time, still }) => {
    const { cell, width, height } = measure(canvas);
    const box = canvas.getBoundingClientRect();
    const seen = still ? 1 : (innerHeight - box.top) / (box.height - 6);

    view.night = currentTheme() === "night" ? 1 : 0;

    view.resize({
      cell,
      width,
      height,
      unit: 3.12 / cell,
      ground: height - Math.round(height * 0.12),
    });

    ending.draw(view, time, seen, still);
  };
}

/** Brings every small picture of the page to life while it is on the screen. */
export function startScenes() {
  const scenes = [...document.querySelectorAll<HTMLCanvasElement>("canvas[data-scene]")].flatMap(
    (canvas) => {
      const name = canvas.dataset.scene ?? "";
      const draw = name === "ending" ? prepareEnding(canvas) : prepareScene(canvas, name);

      return draw ? [{ canvas, draw }] : [];
    },
  );

  const drawStill = startClock((frame) => {
    for (const { canvas, draw } of scenes) {
      // Terminal Mode has no pictures, and one without a size cannot be drawn.
      if (canvas.parentElement!.clientWidth > 0 && (frame.still || isOnScreen(canvas))) draw(frame);
    }
  });

  const drawSigns = () => {
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-sign]")) {
      paintSign(canvas, canvas.dataset.sign as Sign, currentTheme() === "night" ? 1 : 0);
    }
  };

  drawSigns();

  // They come back when the mode ends, also where nothing moves.
  const watcher = new ResizeObserver(drawStill);

  for (const { canvas } of scenes) watcher.observe(canvas.parentElement!);

  onThemeChange(() => {
    drawStill();
    drawSigns();
  });
}
