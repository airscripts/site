export interface Frame {
  /** Seconds since the page began to move. */
  time: number;
  /** Seconds since the last frame. */
  step: number;
  /** Whether this is one still picture, for people who asked for less motion. */
  still: boolean;
}

type Draw = (frame: Frame) => void;

/** Pixel art needs no more than about 30 pictures a second, and phones stay cool. */
const INTERVAL = 30;

/** After a pause the next step is no longer than this, so nothing jumps. */
const LONGEST = 0.08;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

export const isCalm = () => calm.matches;

/** Lets the page answer to whoever uses it before the work goes on. */
export const breathe = () => new Promise<void>((done) => setTimeout(done));

/** Calls DRAW for every frame while the page is visible, or once for each change of the page when
 * the visitor asked for less motion. Returns a function that draws a still picture now. */
export function startClock(draw: Draw): () => void {
  let time = 1;
  let before = performance.now();
  let wasCalm = isCalm();

  const drawStill = () => draw({ time, step: 0, still: true });

  const loop = (now: number) => {
    requestAnimationFrame(loop);

    // Asking for less motion ends at a still picture. The event for it may never come while a loop
    // reads the setting in every frame.
    if (isCalm() !== wasCalm) {
      wasCalm = isCalm();
      drawStill();
    }

    if (now - before < INTERVAL || document.hidden || isCalm()) return;

    const step = Math.min(LONGEST, (now - before) / 1000);

    before = now;
    time += step;
    draw({ time, step, still: false });
  };

  drawStill();
  requestAnimationFrame(loop);
  // While it moves, the next frame has the new size anyway.
  addEventListener("resize", () => {
    if (isCalm()) drawStill();
  });

  return drawStill;
}
