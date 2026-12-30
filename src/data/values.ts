/** What matters, each with the small scene that shows it. */
export interface Value {
  title: string;
  text: string;
  scene: "useful" | "shared" | "simple" | "beyond";
}

export const values: readonly Value[] = [
  {
    title: "Useful And Fun",
    text: "I build things people can use, and that I enjoy making.",
    scene: "useful",
  },
  {
    title: "Shared Freely",
    text: "Most of what I make is open source, for anyone to use and improve.",
    scene: "shared",
  },
  {
    title: "Simple First",
    text: "A pinch of philosophy, and nothing that is not needed.",
    scene: "simple",
  },
  {
    title: "Beyond Code",
    text: "I volunteer for Plastic Free, and mind the footprint of what I ship.",
    scene: "beyond",
  },
];
