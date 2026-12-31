import { drawFlowers } from "../story/props";
import { drawNest } from "../world/egg";
import { clamp, mix } from "../world/math";
import type { View } from "../world/view";
import type { Sprites } from "./sprites";

/** When each part of the end begins, in seconds since Pyro came home. */
export const STIRS = 2;
export const HATCHES = 4;
export const ENDS = 9.5;

/** How long the egg takes from the back of Pyro into the nest, after a moment of rest. */
const REST = 0.5;
const DOWN = 1;

/** How far the nest is from Pyro, in units, and how large the egg is on the back and in it. */
const AHEAD = 74;
const EGG = 0.55;

const RAYS = 12;

/** What the middle of the screen says, where nothing moves by any more. */
export const CAPTIONS = [
  { from: 0, title: "Home", text: "You carried the last egg all the way." },
  { from: STIRS, title: "It Moves", text: "Somebody wants to get out." },
  { from: HATCHES, title: "Not Extinct", text: "The egg hatched. Life found a way." },
] as const;

/** The caption at SECONDS after Pyro came home. */
export const captionAt = (seconds: number) =>
  CAPTIONS.findLast(({ from }) => seconds >= from) ?? CAPTIONS[0];

interface Place {
  view: View;
  scale: number;
  stand: number;
}

interface Light {
  time: number;
  calm: boolean;
}

/** How far the egg has come from the back of Pyro to the nest, from 0 to 1. */
export const laidAt = (seconds: number) => clamp((seconds - REST) / DOWN);

export const isHatched = (seconds: number) => seconds >= HATCHES;

const nestAt = ({ scale, stand }: Place) => stand + AHEAD * scale;

/** What lies behind Pyro: light that comes out of the nest, flowers, and the nest. */
export function drawHaven(sprites: Sprites, place: Place, since: number, { time, calm }: Light) {
  const { view, scale } = place;
  const { context, ground } = view;
  const x = nestAt(place);
  const open = clamp((since - HATCHES) / 1.6);

  if (open > 0) {
    drawRays(place, open, calm ? 0 : time);
    drawFlowers(view, ground + 1, scale, open, calm ? 0 : time);
  }

  sprites.sign(context, x, ground + 2 * scale, "nest", (inner, middle, feet, scale) =>
    drawNest(inner, middle, feet, 46 * scale),
  );
}

function drawRays(place: Place, open: number, time: number) {
  const { context, width, ground } = place.view;
  const x = nestAt(place);
  const y = ground - 14 * place.scale;
  const far = width + ground;
  const step = Math.PI / RAYS;

  context.save();
  context.beginPath();
  context.rect(0, 0, width, ground);
  context.clip();
  context.globalAlpha = 0.22 * open;
  context.fillStyle = "#ffe682";

  for (let ray = 0; ray < RAYS * 2; ray += 2) {
    const angle = ray * step + time * 0.12;

    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
    context.lineTo(x + Math.cos(angle + step) * far, y + Math.sin(angle + step) * far);
    context.fill();
  }

  context.restore();
}

/** The egg on its way into the nest, where it leans and cracks until it opens. */
export function drawEggHome(
  sprites: Sprites,
  place: Place,
  { since, size, calm }: { since: number; size: number; calm: boolean },
) {
  const { view, scale, stand } = place;
  const { context, ground, night } = view;
  const laid = laidAt(since);
  const crack = clamp((since - STIRS) / (HATCHES - STIRS));
  const lean = calm || crack === 0 ? 0 : Math.round(Math.sin(since * 16) * 2) * 0.07;

  const x = mix(stand - 8 * size * scale, nestAt(place), laid);
  const low = mix(41 * size, 6, laid) + Math.sin(laid * Math.PI) * 46;

  sprites.egg(context, x, ground - low * scale, {
    crack,
    tilt: laid < 1 ? Math.round(-4 * (1 - laid)) * 0.06 : lean,
    night,
    size: EGG,
  });
}

const HEART = [".xx.xx.", "xxxxxxx", "xxxxxxx", ".xxxxx.", "..xxx..", "...x..."];

/** Hearts that rise between the two, one after the other. With less motion they stay in place. */
export function drawHearts({ view, scale, stand }: Place, since: number, calm: boolean) {
  const { context, ground } = view;
  const cell = Math.max(1, Math.round(scale));

  for (let heart = 0; heart < 3; heart += 1) {
    const begun = since - HATCHES - 0.6 - heart * 0.9;

    if (begun < 0) continue;

    const age = calm ? 0.8 : begun % 2.7;

    const x = Math.round(stand + (48 + heart * 13 + Math.sin(age * 4) * 3) * scale);
    const y = Math.round(ground - (58 + age * 26) * scale);

    context.save();
    context.globalAlpha = clamp((2.7 - age) / 0.8);

    HEART.forEach((line, row) => {
      for (const [column, mark] of [...line].entries()) {
        if (mark !== "x") continue;

        context.fillStyle = row === 1 && column === 1 ? "#ffffff" : "#ff5c9f";
        context.fillRect(x + (column - 3) * cell, y + row * cell, cell, cell);
      }
    });

    context.restore();
  }
}
