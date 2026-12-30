import type { Power } from "./course";

export const POWER_NAMES: Record<Power, { name: string; text: string }> = {
  egg: { name: "Egg Shield", text: "Takes one hit for you." },
  magnet: { name: "Magnet", text: "Pulls feathers in." },
  dash: { name: "Ember Dash", text: "Run through everything, for points." },
  slow: { name: "Slow Time", text: "More time to look." },
  double: { name: "Double Feathers", text: "Twice the points." },
};
