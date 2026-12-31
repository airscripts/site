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
  answer: (rest: string) => Answer;
}

/** Commands that are on no list. Whoever finds one is told how many there are. */
const SECRETS: Record<string, Secret> = {
  marmot: {
    riddle: "She sleeps through winter in the mountains, and is behind everything good here.",
    also: ["marmotta", "wife", "pinnetta"],
    answer: marmot,
  },

  coffee: {
    riddle: "Black, hot, and the true runtime of every release.",
    also: ["tea", "brew"],
    answer: () => say("418. I am a teapot, and Pyro drank the coffee. Now nobody here sleeps."),
  },

  hack: {
    riddle: "What people in hoods do in films, two on one keyboard.",
    also: ["exploit", "nmap", "ssh", "root"],
    answer: () =>
      say(
        "Access granted. Welcome, root.",
        "Just kidding: this is a honey pot, and you are the bee. It is what I do for a living.",
      ),
  },

  meteor: {
    riddle: "It ended a party that had lasted 165 million years.",
    also: ["asteroid", "extinction", "apocalypse"],
    answer: () => ({ ...say("Incoming. Look up, and run."), action: "night" }),
  },

  sl: {
    riddle: "Ask for a list, but let your fingers trip.",
    also: ["gti"],
    answer: () => ({ ...say("You typed too fast. So does Pyro."), action: "run" }),
  },

  neofetch: {
    riddle: "A vain command: it draws a logo and brags about its machine.",
    also: ["uname", "fastfetch"],
    answer: () => say(NEOFETCH),
  },
  ping: {
    riddle: "I say it, you say pong.",
    answer: () => say("Pong. 0 ms. Pyro stands right here."),
  },
  cowsay: {
    riddle: "A farm animal that repeats whatever you type.",
    also: ["cow", "moo"],
    takesWords: true,
    answer: (rest) => say(`"${rest || "Rawr"}", says the raptor. The cow was here before lunch.`),
  },

  fortune: {
    riddle: "It hides in a cookie and tells you about tomorrow.",
    also: ["cookie"],
    answer: () => say(FORTUNES[new Date().getDate() % FORTUNES.length]!),
  },

  make: {
    riddle: "Older than most of us, and it still builds whatever its file says.",
    answer: (rest) =>
      say(
        rest.includes("sandwich")
          ? "Make it yourself. Or say please, with sudo."
          : "Nothing to be done. Go outside.",
      ),
  },

  squall: {
    riddle: "The quiet hero of Final Fantasy VIII. I knew how he felt.",
    also: ["ff8", "finalfantasy", "whatever"],
    answer: () => say("...Whatever."),
  },

  turtle: {
    riddle: "It carries its house, and is never late by its own clock.",
    also: ["turtles"],
    answer: () => say("It is on its way. Please hold. It is still on its way."),
  },

  lsit: {
    riddle: "Legs straight, on the rings, seated in the air. My name began there.",
    also: ["airsit", "l-sit", "calisthenics"],
    answer: () => say("Seated in the air. This is where the name comes from: Air Sit, and script."),
  },

  jurassic: {
    riddle: "The park where no expense was spared.",
    also: ["park", "crichton"],
    answer: () => say("No expense was spared, except on the fences."),
  },

  git: {
    riddle: "It remembers who wrote the bug, and it blames.",
    answer: (rest) =>
      say(
        rest.includes("blame")
          ? "It was me. It is always me, six months ago."
          : "On branch dawn. Your nest is clean, and your egg is up to date.",
      ),
  },

  "42": {
    riddle: "The answer to life, the universe, and everything.",
    answer: () => say("That is the answer. Nobody here wrote down the question."),
  },

  plastic: {
    riddle: "The sea needs none of it. Pick it up.",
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
    answer: () => say("A hollow voice says: Rawr."),
  },
};

export const SECRET_NAMES = Object.keys(SECRETS);
export const SECRET_COUNT = SECRET_NAMES.length;

export const riddleOf = (name: string) => SECRETS[name]!.riddle;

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
