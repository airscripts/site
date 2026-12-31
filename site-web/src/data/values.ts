/** What matters, each with the small scene that shows it. */
export interface Value {
  title: string;
  text: string;
  scene: "useful" | "shared" | "simple" | "beyond";
}

export const values: readonly Value[] = [
  {
    title: "Happiness Through Code",
    text: "If it makes nobody smile, it is not finished.",
    scene: "useful",
  },
  {
    title: "Software Should Be Free",
    text: "I give mine away. It is the most honest way I know to make it.",
    scene: "shared",
  },
  {
    title: "Simplicity Is Kind",
    text: "What I leave out is what nobody has to understand.",
    scene: "simple",
  },
  {
    title: "Leave It Better",
    text: "A beach with Plastic Free, or a codebase: cleaner than I found it.",
    scene: "beyond",
  },
];
