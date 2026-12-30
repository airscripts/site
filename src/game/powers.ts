import type { Power } from "./course";

export const POWER_NAMES: Record<Power, { name: string; text: string }> = {
  egg: { name: "Egg Shield", text: "Takes one hit for you." },
  magnet: { name: "Magnet", text: "Pulls feathers in." },
  dash: { name: "Ember Dash", text: "Run through everything, for points." },
  slow: { name: "Slow Time", text: "More time to look." },
  double: { name: "Double Trouble", text: "Twice the points." },
  ride: { name: "Ptero Ride", text: "Fly on a friend. Hold Jump to rise, Duck to sink." },
  rex: { name: "Rex Mode", text: "Huge! Break everything, and land to shake the ground." },
  gold: { name: "Golden Touch", text: "Whatever is in the way turns into feathers." },
  pack: { name: "The Pack", text: "Two chicks double your feathers. Each takes a hit." },
};
