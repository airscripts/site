import { clamp, ease, mix, noise } from "../math";
import { drawRaptor } from "../raptor";
import { drawBox, drawPicture, type Material, type Stage, within, YOUNG } from "./stage";

const BIN: Material = ["#fff3b0", "#ffc93c", "#f7952f", "#47134f"];
const LID: Material = ["#ffffff", "#ffe57e", "#f7952f", "#47134f"];
const ARROW = ["..x..", ".xxx.", "xxxxx", ".....", "xxxxx"];

const LYING = [".lllll..", "lbbwbblp", "dbbwbblp", ".ddddd.."];

const STANDING = ["..p..", "..l..", ".lbb.", "lbbbd", "lwwwd", "lbbbd", "lbbbd", ".ddd."];

const BOTTLE = { l: "#ffffff", b: "#c9f0ff", w: "#ff85b7", d: "#7fb6e0", p: "#fa5595" };

const LENGTH = 10;

/** Seconds: it reaches the bottle, takes it, turns back, reaches the bin, throws, and rests. */
const REACH = 1.8;
const TAKE = 2.25;
const TURN = 2.8;
const BRING = 5;
const THROW = 5.2;
const THROWN = 5.6;
const LEAVE = 6.4;
const LEAP = 7;

/** Beyond Code: Pyro takes a bottle from the beach to the bin, and the sea answers. */
export function drawBeyond(stage: Stage) {
  const { view, scale, time } = stage;
  const { context, width, height, night } = view;
  const now = time % LENGTH;
  const sea = Math.round(height * 0.5);
  const shore = Math.round(height * 0.74);
  const ground = Math.round(height * 0.87);

  drawSea(stage, sea, shore);
  drawDolphin(stage, sea, clamp((now - LEAP) / 1.7));
  drawBeach(stage, shore);

  const spot = width * 0.69;
  const bin = width * 0.13;
  const start = width * 0.36;
  const near = spot - scale * 25;
  const back = bin + scale * 38;

  const walk = (): number => {
    if (now < REACH) return mix(start, near, ease(now / REACH));
    if (now < TURN) return near;
    if (now < BRING) return mix(near, back, ease((now - TURN) / (BRING - TURN)));
    if (now < LEAVE) return back;

    return mix(back, start, ease((now - LEAVE) / 1.6));
  };

  const isGoing = now < 1.7 || within(now, 2.9, 4.9) || within(now, 6.5, 7.9);
  const isBackwards = within(now, TURN, LEAVE);
  const bow = within(now, 1.7, TURN) ? Math.sin(((now - 1.7) / 1.1) * Math.PI) : 0;
  const isOpen = within(now, 1.8, 2.2) || within(now, 5.1, 5.5) || within(now, 8, 8.8);

  const drawBottle = (picture: readonly string[], x: number, y: number) => {
    drawPicture(view, picture, x, y, Math.max(2, Math.round(scale * 1.5)), BOTTLE);
  };

  drawBox(view, bin - scale * 7, ground - scale * 17, scale * 14, scale * 17, BIN);
  drawBox(view, bin - scale * 8.5, ground - scale * 19, scale * 17, scale * 3, LID);
  drawPicture(view, ARROW, bin - 3, ground - scale * 12, 1, { x: "#47134f" });

  if (now < TAKE) drawBottle(LYING, spot, ground - scale * 5);

  const pose = {
    ...YOUNG,
    stride: isGoing ? 1 : 0,
    phase: time * 9,
    look: isGoing ? 0 : now > 6.8 ? 0.5 : 0.2,
    sway: time * 2,
    crouch: bow * 1.2,
    jaw: isOpen ? 0.5 : 0,
    flap: within(now, 5.5, 6.2) ? 0.6 : 0,
    blink: time % 3.3 < 0.12,
  };

  const [mouthX, mouthY] = drawRaptor(context, Math.round(walk()), ground + 1, scale, pose, {
    night,
    flip: isBackwards,
  });

  if (now >= TAKE && now < THROW) {
    drawBottle(STANDING, mouthX - (isBackwards ? scale * 3 : 0), mouthY - scale);
  } else if (now >= THROW && now < THROWN) {
    const t = (now - THROW) / (THROWN - THROW);
    const arc = Math.sin(t * Math.PI) * scale * 6;

    drawBottle(
      STANDING,
      mix(mouthX, bin - scale * 2, t),
      mix(mouthY, ground - scale * 22, t) - arc,
    );
  }
}

function drawSea({ view, time }: Stage, sea: number, shore: number) {
  const { context, colors, width, height } = view;

  context.fillStyle = colors.wood;
  context.fillRect(0, sea, width, height);
  context.fillStyle = colors.woodLit;

  for (let y = sea + 2; y < shore; y += 3) {
    for (let wave = 0; wave < 5; wave += 1) {
      const x = Math.round((noise(y + wave * 7) * width + time * (2 + wave)) % width);

      context.fillRect(x, y, 4 + (wave % 3) * 2, 1);
    }
  }

  // The light on the water grows wider towards the beach.
  context.fillStyle = colors.sun;

  for (let y = sea + 1; y < shore; y += 3) {
    const wide = 3 + (y - sea) * 0.5;
    const x = width * 0.8 - wide / 2 + Math.sin(time * 1.3 + y) * 2;

    context.fillRect(Math.round(x), y, Math.round(wide), 1);
  }
}

function drawBeach({ view, time }: Stage, shore: number) {
  const { context, width, height, night } = view;

  const [sand, dune, foam] =
    night < 0.5 ? ["#ffdf9e", "#f7b76f", "#fff6ee"] : ["#8a6bc0", "#5b3f98", "#cbb4f2"];

  for (let x = 0; x < width; x += 1) {
    const wave = Math.sin(x * 0.06 + time * 0.9) * 1.6 + Math.sin(x * 0.023) * 2;
    const edge = shore + Math.round(wave);

    context.fillStyle = foam!;
    context.fillRect(x, edge - 2, 1, 2);
    context.fillStyle = sand!;
    context.fillRect(x, edge, 1, height);

    if (noise(x * 3) > 0.8) {
      context.fillStyle = dune!;
      context.fillRect(x, edge + 3 + Math.round(noise(x) * (height - edge)), 2, 1);
    }
  }

  context.fillStyle = dune!;
  context.fillRect(0, height - 2, width, 2);
}

/** A dolphin that leaps once the beach is clean. LEAP runs from 0 to 1. */
function drawDolphin({ view, scale }: Stage, sea: number, leap: number) {
  if (leap <= 0 || leap >= 1) return;

  const { context, brush, width, height } = view;
  const cell = Math.ceil(scale);
  const turn = (leap - 0.5) * 2;
  const middleX = Math.round(width * 0.78 + turn * scale * 22);
  const middleY = Math.round(sea + height * 0.1 - (1 - turn * turn) * height * 0.3);

  for (let part = -9; part <= 9; part += 1) {
    const t = part / 9;
    const x = Math.round(middleX + part * scale);
    const y = middleY + Math.round((turn * part * 0.7 + part * part * 0.035) * scale);
    const thick = Math.max(1, Math.round((1 - t * t) * scale * 4.4));

    // What is under water does not show.
    if (y > sea + height * 0.12) continue;

    context.fillStyle = "#5f36a4";
    context.fillRect(x, y - thick, cell, thick + 1);
    context.fillStyle = "#b99bff";
    context.fillRect(x, y - thick, cell, 1);
    context.fillStyle = "#ffd3e4";
    context.fillRect(x, y, cell, 1);

    if (part === -1 || part === 0) {
      const fin = y - thick - Math.round((part + 3) * scale);

      context.fillStyle = "#5f36a4";
      context.fillRect(x, fin, cell, Math.round(3 * scale));
    }
  }

  if (leap >= 0.25 && leap <= 0.75) return;

  brush.color = "#ffffff";

  for (let drop = 0; drop < 7; drop += 1) {
    const high = Math.abs(Math.sin(drop * 3 + leap * 20)) * 5;

    brush.dot(middleX + (drop - 3) * 3, sea + height * 0.1 - high);
  }
}
