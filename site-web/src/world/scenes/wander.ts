import { drawRaptor } from "../raptor";
import type { Stage } from "./stage";

/** Seconds for one walk across the picture, and where on the way Pyro stops for a look. */
const LENGTH = 13;
const STOPS = 5;
const GOES_ON = 7.6;

/** Units that Pyro walks in a second, and how fast the legs turn for that. */
const PACE = 5.2;

/** Behind the menu: Pyro strolls by, stops, and looks up at what there is to choose from. */
export function drawWander({ view, time }: Stage) {
  const { context, width, height, ground, night } = view;
  const now = time % LENGTH;
  const scale = Math.max(0.6, Math.min(height / 420, width / 190));
  const isResting = now > STOPS && now < GOES_ON;
  const walked = Math.min(now, STOPS) + Math.max(0, now - GOES_ON);
  const room = 60 * scale;
  const part = walked / (LENGTH - (GOES_ON - STOPS));

  const pose = {
    stride: isResting ? 0 : 0.7,
    phase: walked * PACE,
    look: isResting ? 0.9 : 0.1,
    jaw: isResting && now > STOPS + 1.2 && now < STOPS + 1.7 ? 0.6 : 0,
    sway: time * 1.8,
    blink: time % 3.1 < 0.12,
  };

  drawRaptor(context, Math.round(-room + part * (width + room * 2)), ground + 2, scale, pose, {
    night,
  });
}
