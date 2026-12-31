import type { Answer } from "./answers";

const say = (...parts: Answer["parts"]): Answer => ({ parts });

const marmot = () =>
  say(
    "You found the most important command of all.",
    "Marmot is my wife. She is the kindest person I know, the one who makes me laugh on the worst days, and the reason why home is my favorite place.",
    "She believes in every idea of mine before it works, and still loves me when it does not. Whatever good you find here has something of her in it.",
    [
      {
        title: "pinnetta",
        text: "Her GitHub. I am her proud sponsor.",
        url: "https://github.com/pinnetta",
      },
    ],
  );

const FORTUNES = [
  "A small release today is worth a big one never.",
  "The bug is in the line you are sure about.",
  "Read it once more, and then delete half of it.",
  "Whoever feeds a raptor has a raptor.",
  "Today is a good day to write the test first.",
  "The planet needs help that no code can give.",
] as const;

const NEOFETCH = [
  { title: "OS", text: "Cretaceous 2.0" },
  { title: "Host", text: "Pyro, a pyroraptor" },
  { title: "Shell", text: "Egg, slightly cracked" },
  { title: "Uptime", text: "71 million years, with one long break" },
  { title: "Packages", text: "One bone, two feathers, no trackers" },
  { title: "Theme", text: "Dawn" },
] as const;

interface Secret {
  /** Other words that open it. */
  also?: readonly string[];
  /** Whether the rest of the line belongs to it, whatever that is about. */
  takesWords?: true;
  /** What leads to it, for those who ask. */
  riddle: string;
  /** What helps when the riddle is not enough, the vaguer one first. */
  hints: readonly [string, string];
  answer: (rest: string) => Answer;
}

/** Commands that are on no list. Whoever finds one is told how many there are. */
const SECRETS: Record<string, Secret> = {
  marmot: {
    riddle: "She sleeps through winter in the mountains, and is behind everything good here.",
    hints: ["A small, round animal that whistles.", "It is the nickname of my wife."],
    also: ["marmotta", "wife", "pinnetta"],
    answer: marmot,
  },

  coffee: {
    riddle: "Black, hot, and the true runtime of every release.",
    hints: ["You drink it, most likely in the morning.", "Beans, water, and a mug."],
    also: ["tea", "brew"],
    answer: () => say("418. I am a teapot, and Pyro drank the coffee. Now nobody here sleeps."),
  },

  hack: {
    riddle: "What people in hoods do in films, two on one keyboard.",
    hints: [
      "Films do it with green letters falling down a black screen.",
      "To break into a computer, in one short word.",
    ],
    also: ["exploit", "nmap", "ssh", "root"],
    answer: () =>
      say(
        "Access granted. Welcome, root.",
        "Just kidding: this is a honey pot, and you are the bee. It is what I do for a living.",
      ),
  },

  meteor: {
    riddle: "It ended a party that had lasted 165 million years.",
    hints: [
      "It fell from the sky, and the dinosaurs did not like it.",
      "A shooting star that does not burn up on the way.",
    ],
    also: ["asteroid", "extinction", "apocalypse"],
    answer: () => ({ ...say("Incoming. Look up, and run."), action: "night" }),
  },

  sl: {
    riddle: "Ask for a list, but let your fingers trip.",
    hints: ["The command that lists files has two letters.", "Type ls the wrong way round."],
    also: ["gti"],
    answer: () => ({ ...say("You typed too fast. So does Pyro."), action: "run" }),
  },

  neofetch: {
    riddle: "A vain command: it draws a logo and brags about its machine.",
    hints: [
      "Linux users put it in every screenshot of their desktop.",
      "Its name is new, and what a dog does with a stick.",
    ],
    also: ["uname", "fastfetch"],
    answer: () => ({
      head: { title: "Pyro@Cretaceous", sign: "terminal" },
      look: "table",
      parts: [NEOFETCH],
    }),
  },
  ping: {
    riddle: "I say it, you say pong.",
    hints: [
      "It is also half of a game with a small white ball.",
      "It asks another machine whether it is there.",
    ],
    answer: () => say("Pong. 0 ms. Pyro stands right here."),
  },
  cowsay: {
    riddle: "A farm animal that repeats whatever you type.",
    hints: [
      "The animal gives milk.",
      "Two words in one: the animal, and what it does with your text.",
    ],
    also: ["cow", "moo"],
    takesWords: true,
    answer: (rest) => say(`"${rest || "Rawr"}", says the raptor. The cow was here before lunch.`),
  },

  fortune: {
    riddle: "It hides in a cookie and tells you about tomorrow.",
    hints: [
      "You get the cookie after dinner in a Chinese restaurant.",
      "Another word for luck, or for a lot of money.",
    ],
    also: ["cookie"],
    answer: () => say(FORTUNES[new Date().getDate() % FORTUNES.length]!),
  },

  make: {
    riddle: "Older than most of us, and it still builds whatever its file says.",
    hints: [
      "Its file has a capital M, and no patience for spaces.",
      "What you do with a sandwich, or with software.",
    ],
    answer: (rest) =>
      say(
        rest.includes("sandwich")
          ? "Make it yourself. Or try it with sudo."
          : "Nothing to be done. Go outside.",
      ),
  },

  squall: {
    riddle: "The quiet hero of Final Fantasy VIII. I knew how he felt.",
    hints: ["He carries a blade that is also a gun.", "His name is a sudden, strong wind."],
    also: ["ff8", "finalfantasy", "whatever"],
    answer: () => say("...Whatever."),
  },

  turtle: {
    riddle: "It carries its house, and is never late by its own clock.",
    hints: [
      "A slow reptile. I am very fond of them.",
      "Four of them are ninjas, and they love pizza.",
    ],
    also: ["turtles"],
    answer: () => say("It is on its way. Please hold. It is still on its way."),
  },

  lsit: {
    riddle: "Legs straight, on the rings, seated in the air. My name began there.",
    hints: [
      "A hold from calisthenics, and the body looks like a letter.",
      "The letter is L, and the rest is what you do on a chair.",
    ],
    also: ["airsit", "l-sit", "calisthenics"],
    answer: () =>
      say(
        "Seated in the air. This is where the name comes from: first Airsit, then JavaScript did the rest.",
      ),
  },

  jurassic: {
    riddle: "The park where no expense was spared.",
    hints: [
      "Michael Crichton wrote the book, Steven Spielberg made the film.",
      "The period before the Cretaceous.",
    ],
    also: ["park", "crichton"],
    answer: () => say("No expense was spared, except on the fences."),
  },

  git: {
    riddle: "It remembers who wrote the bug, and it blames.",
    hints: ["Every developer types it many times a day.", "GitHub is named after it."],
    answer: (rest) =>
      say(
        rest.includes("blame")
          ? "It was me. It is always me, six months ago."
          : "On branch dawn. Your nest is clean, and your egg is up to date.",
      ),
  },

  "42": {
    riddle: "The answer to life, the universe, and everything.",
    hints: ["Ask Douglas Adams, or his guide for hitchhikers.", "A number between 41 and 43."],
    answer: () => say("That is the answer. Nobody here wrote down the question."),
  },

  plastic: {
    riddle: "The sea needs none of it. Pick it up.",
    hints: ["Bottles, bags, and straws are made of it.", "I volunteer to be free of it."],
    also: ["trash", "recycle"],
    answer: () =>
      say("Pick up one piece today. It counts, and nobody has to see it.", [
        {
          title: "Plastic Free",
          text: "Where I volunteer",
          url: "https://www.plasticfreeonlus.it/",
        },
      ]),
  },

  xyzzy: {
    riddle: "A magic word from the first cave in a computer. It lives at the end of the alphabet.",
    hints: [
      "Adventurers of 1976 typed it to jump from place to place.",
      "Five letters, from x to z and back to y.",
    ],
    answer: () => say("A hollow voice says: Rawr."),
  },
};

export const SECRET_NAMES = Object.keys(SECRETS);
export const SECRET_COUNT = SECRET_NAMES.length;

export const riddleOf = (name: string) => SECRETS[name]!.riddle;
export const hintsOf = (name: string) => SECRETS[name]!.hints;

const names = new Map(
  Object.entries(SECRETS).flatMap(([name, { also = [] }]) =>
    [name, ...also].map((word) => [word, name] as const),
  ),
);

/** The secret that WORD opens. */
export const nameOf = (word: string) => names.get(word);

/** The secret that the word FIRST opens, with what it says to the REST of the line. When that is
 * about something that HAS_ANSWER, it was a question and no secret. */
export function secret(first: string, rest: string, hasAnswer: boolean): Answer | undefined {
  const name = names.get(first);

  if (!name) return undefined;

  const { answer, takesWords } = SECRETS[name]!;

  if (rest && hasAnswer && !takesWords) return undefined;

  return { ...answer(rest), secret: name };
}

/** Whether NAME, which may be anything, is one of them. */
export const isSecret = (name: unknown): name is string =>
  typeof name === "string" && Object.hasOwn(SECRETS, name);
