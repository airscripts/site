import { clamp, mix } from "../math";
import { drawRaptor } from "../raptor";
import { oval, polygon } from "../shapes";
import { CENTER, drawSprite, FEET, type SpritePart } from "../sprite";
import { drawPicture, type Stage } from "./stage";

const X = CENTER;
const Y = FEET;

/** A honeypot, as the ones that catch curious visitors on a network. */
const POT: readonly SpritePart[] = [
  { material: "twig", group: "pot", shape: oval(X, Y - 16, 20, 16) },
  {
    material: "bronze",
    group: "label",
    shape: polygon([
      [X - 9, Y - 21],
      [X + 9, Y - 21],
      [X + 9, Y - 9],
      [X - 9, Y - 9],
    ]),
  },
  { material: "gold", group: "drop", shape: oval(X, Y - 14, 3, 4) },
  { material: "gold", group: "honey", shape: oval(X, Y - 32, 15, 4.5) },
  { material: "gold", group: "honey", shape: oval(X - 9, Y - 27, 3, 6) },
  { material: "gold", group: "honey", shape: oval(X + 5, Y - 28, 2.6, 4) },
];

const BUG = [
  ["a...a.", ".bbbb.", "bbebeb", ".bbbb.", "a.a.a."],
  [".a.a..", ".bbbb.", "bbebeb", ".bbbb.", ".a.a.a"],
];

const COLORS = { a: "#ff85b7", b: "#ff5c9f", e: "#ffffff" };

/** Seconds from one bug to the next, and how much of them each one needs to the pot. */
const EVERY = 2.6;
const WALK = 0.62;

const STARS = [0.06, 0.17, 0.31, 0.43, 0.58, 0.71, 0.83, 0.94] as const;

/** My work: bugs walk into a honeypot, and Pyro has been waiting for them. */
export function drawTrap({ view, time }: Stage) {
  const { context, width, height, ground } = view;
  const scale = Math.min(height / 84, width / 250);
  const pot = width * 0.37;

  context.clearRect(0, 0, width, height);

  STARS.forEach((at, index) => {
    const isLit = Math.sin(time * 1.4 + index * 2.3) > -0.4;

    context.fillStyle = isLit ? "#ffd447" : "#6d4bb0";
    context.fillRect(
      Math.round(width * at),
      Math.round(height * (((index * 37) % 40) / 100)),
      2,
      2,
    );
  });

  // The ground is only a line of light, so the picture has no frame.
  context.fillStyle = "#6d4bb0";

  for (let x = 0; x < width; x += 6) context.fillRect(x, ground + 2, 3, 2);

  const now = (time % EVERY) / EVERY;
  const size = Math.max(2, Math.round(scale * 1.6));
  const jump = clamp((now - WALK) / 0.2);
  const from = pot - scale * 44;

  // Two walk at once, one behind the other.
  for (const behind of [0, 1]) {
    const walked = clamp(now / WALK) - behind;
    const x = mix(from - scale * 46, from, walked) + (behind ? 0 : jump * scale * 40);
    const high = behind ? 0 : mix(0, 34, jump) + Math.sin(jump * Math.PI) * 16;

    if (!behind && jump >= 1) continue;

    const step = Math.floor(time * 8) % 2;

    drawPicture(view, BUG[step]!, x, ground - size * 5 - high * scale, size, COLORS);
  }

  drawSprite(context, POT, pot, ground + 1, scale, { night: 0 });

  const isCaught = now > WALK + 0.16;

  if (isCaught) {
    const splash = (now - WALK - 0.16) / (1 - WALK - 0.16);

    context.fillStyle = "#ffd447";

    for (const side of [-1, 0, 1]) {
      const high = 36 + Math.sin(splash * Math.PI) * (16 - Math.abs(side) * 5);

      if (splash < 0.8) {
        context.fillRect(
          Math.round(pot + side * splash * 20 * scale),
          Math.round(ground - high * scale),
          size,
          size,
        );
      }
    }
  }

  const pose = {
    stride: 0,
    sway: time * 1.8,
    look: 0.35,
    jaw: isCaught ? 0.6 : 0,
    crouch: isCaught ? 0 : 0.25,
    blink: time % 3.3 < 0.12,
  };

  drawRaptor(context, Math.round(pot + 66 * scale), ground + 1, scale, pose, {
    night: 0,
    flip: true,
  });
}
