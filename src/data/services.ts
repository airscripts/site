/** What people can ask for. No prices: they depend on the work. */
export interface Service {
  title: string;
  text: string;
}

export const services: readonly Service[] = [
  { title: "CLI And TUI Tools", text: "Terminal programs people like to use every day." },
  {
    title: "AI-Powered Applications",
    text: "Products, agents and automations that put a model to real work.",
  },
  { title: "Websites And Web Apps", text: "From the first idea to something online." },
  { title: "Infrastructure And Tooling", text: "The parts that let a team ship calmly." },
  {
    title: "Career And Technical Advice",
    text: "Interview prep, resume reviews and a second opinion.",
  },
  {
    title: "Something Else Digital",
    text: "If it lives on a screen, I am curious. Tell me the idea.",
  },
];
