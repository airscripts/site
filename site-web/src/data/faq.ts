/** What people ask, each with a short answer that stands on its own. */
export interface Question {
  ask: string;
  answer: string;
}

export const questions: readonly Question[] = [
  {
    ask: "What Does Airscript Mean?",
    answer:
      "It comes from calisthenics. A friend saw me do an L-sit and said I was sitting in the air, so I became Airsit. JavaScript did the rest.",
  },
  {
    ask: "Can We Work Together?",
    answer:
      "Write to me and tell me what you want to build, in a few lines. I will tell you honestly whether I can help.",
  },
  {
    ask: "What Do You Build?",
    answer:
      "Mostly open source tools for developers: programs for the terminal, and software around AI agents. You find a few of them under Projects.",
  },
  {
    ask: "Can I Contribute To Your Projects?",
    answer:
      "Yes, please. Start with an issue on GitHub: a bug you met, or an idea you miss. A star helps, too.",
  },
  {
    ask: "Why Is There A Dinosaur Here?",
    answer:
      "I have loved dinosaurs since I was a kid. This one is Pyro, a pyroraptor. The name means fire thief.",
  },
  {
    ask: "Does This Site Track Me?",
    answer:
      "No. There are no cookies and no analytics. Your progress in the game and the terminal, and a copy of the site for days without a connection, stay in your own browser.",
  },
];
