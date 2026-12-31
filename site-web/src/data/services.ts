import type { Sign } from "../world/signs";

/** What people can ask for. No prices: they depend on the work. */
export interface Service {
  sign: Sign;
  title: string;
  text: string;
}

export const services: readonly Service[] = [
  {
    sign: "terminal",
    title: "CLI And TUI Tools",
    text: "Terminal programs people like to use every day.",
  },
  {
    sign: "robot",
    title: "AI-Powered Applications",
    text: "Products, agents and automations that put a model to real work.",
  },
  {
    sign: "browser",
    title: "Websites And Web Apps",
    text: "From the first idea to something online.",
  },
  {
    sign: "gears",
    title: "Infrastructure And Tooling",
    text: "The parts that let a team ship calmly.",
  },
  {
    sign: "compass",
    title: "Career And Technical Advice",
    text: "Interview prep, resume reviews and a second opinion.",
  },
  {
    sign: "egg",
    title: "Something Else Digital",
    text: "If it lives on a screen, I am curious. Tell me the idea.",
  },
];
