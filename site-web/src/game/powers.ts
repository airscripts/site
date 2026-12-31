import type { Power } from "./course";

export const POWER_NAMES: Record<Power, { name: string; text: string }> = {
  egg: { name: "Egg Shield", text: "Takes one hit." },
  magnet: { name: "Magnet", text: "Pulls feathers in." },
  dash: { name: "Ember Dash", text: "Fast, and breaks everything." },
  slow: { name: "Slow Time", text: "More time to look." },
  double: { name: "Double Trouble", text: "Twice the points." },
  ride: { name: "Ptero Ride", text: "Jump to rise, Duck to sink." },
  rex: { name: "Rex Mode", text: "Huge. Each landing shakes the ground." },
  gold: { name: "Golden Touch", text: "Turns what is ahead into feathers." },
  pack: { name: "The Pack", text: "Two chicks double your feathers." },
  wings: { name: "Free Flight", text: "Flap as often as you like." },
  rain: { name: "Feather Rain", text: "They fall from the sky." },
  tiny: { name: "Tiny Pyro", text: "Half as large, and hard to hit." },
  burrow: { name: "Burrow", text: "Duck to run below the ground." },
};
