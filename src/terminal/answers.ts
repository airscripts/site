import { links } from "../data/links";
import { projects } from "../data/projects";
import { services } from "../data/services";
import { values } from "../data/values";
import { roles } from "../data/work";
import type { Post } from "../lib/posts";
import { slug } from "../lib/slug";
import type { Riddles } from "./riddles";
import { search } from "./search";
import { nameOf, secret, SECRET_COUNT } from "./secrets";

/** A line of a list. With an address or a command it can be opened. */
export interface Row {
  title: string;
  text?: string;
  url?: string;
  command?: string;
}

export type Action = "clear" | "run" | "day" | "night" | { goTo: string };

export interface Answer {
  /** Paragraphs and lists, in their order. */
  parts: readonly (string | readonly Row[])[];
  /** What to suggest next. Without it the suggestions stay. */
  next?: readonly string[];
  action?: Action;
  /** The name of a command that is on no list. */
  secret?: string;
}

/** The greeting, which stands in the page before any script runs. */
export const FIRST = {
  parts: [
    "Hey there! This is my terminal.",
    "Ask me something, type a command, or tap a suggestion below. Some commands are on no list.",
  ],
  next: ["whoami", "projects", "riddle", "blog", "contact"],
} satisfies Answer;

/** The most posts that a list shows. */
const LISTED = 8;

const address = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");

const say = (text: string, next?: readonly string[], action?: Action): Answer => ({
  parts: [text],
  ...(next && { next }),
  ...(action && { action }),
});

const files: Record<string, () => Answer> = {
  about: () => ({
    parts: [
      "I'm Francesco, known as Airscript on the web.",
      "I'm CTO at Beelzebub, where we build AI-powered deception and autonomous security platforms, and I work as a freelance software engineer.",
      "The rest is open source, Plastic Free, and dinosaurs.",
    ],
    next: ["values", "projects", "services", "contact"],
  }),

  values: () => ({
    parts: [values.map(({ title, text }) => ({ title, text }))],
    next: ["projects", "contact"],
  }),

  work: () => ({
    parts: [
      roles.map(({ sign, title, text, link }) => ({
        title: `${sign} ${title}`,
        text,
        ...(link && { url: link.url }),
      })),
    ],
    next: ["services", "projects", "contact"],
  }),

  services: () => ({
    parts: [
      "This is what I can help with. If it lives on a screen, tell me the idea.",
      services.map(({ title, text }) => ({ title, text })),
    ],
    next: ["contact", "projects"],
  }),

  contact: () => ({
    parts: [
      'Write to me, and put the word "dinosaur" in your message, so I know you made it this far.',
      links.map(({ name, url }) => ({ title: name, text: address(url), url })),
    ],
    next: ["services", "projects", "home"],
  }),
};

function listProjects(): Answer {
  return {
    parts: [
      "These are the ones I would show first. Open one to see it on GitHub.",
      projects.map(({ name, text, url }) => ({ title: name, text, url })),
    ],
    next: ["blog", "services", "contact", "raptor"],
  };
}

function listPosts(posts: readonly Post[]): Answer {
  return {
    parts: [
      "The latest from dev.to and from my blog, newest first.",
      posts.slice(0, LISTED).map(({ title, source, url }) => ({ title, text: source, url })),
    ],
    next: ["projects", "whoami", "contact"],
  };
}

function listFiles(withHidden: boolean): Answer {
  const nest: Row = { title: ".nest", text: "Hidden, and warm.", command: "open .nest" };

  return {
    parts: [
      [
        ...(withHidden ? [nest] : []),
        ...Object.keys(files).map((name) => ({ title: `${name}.md`, command: `open ${name}` })),
        { title: "projects/", command: "projects" },
        { title: "blog/", command: "blog" },
      ],
    ],
    next: ["projects", "blog", "help"],
  };
}

function help(): Answer {
  return {
    parts: [
      "You can ask in your own words. These also work:",
      [
        { title: "ls", text: "Look at what is here", command: "ls" },
        { title: "grep rust", text: "Search the whole site", command: "grep rust" },
        { title: "open krabb", text: "Open a project or a file", command: "open krabb" },
        { title: "raptor", text: "Let the raptor run", command: "raptor" },
        { title: "play", text: "Run with Pyro yourself", command: "play" },
        { title: "moon", text: "Bring the night", command: "moon" },
        { title: "volcano", text: "Better not", command: "volcano" },
        { title: "riddle", text: "Find what is on no list", command: "riddle" },
        { title: "clear", text: "Start fresh", command: "clear" },
      ],
      `The best ${SECRET_COUNT} are not here. Ask me a riddle to find one.`,
    ],
    next: ["whoami", "projects", "story", "home"],
  };
}

/** The file or project NAME, or nothing when there is none. */
function open(name: string, posts: readonly Post[]): Answer | undefined {
  const wanted = slug(name.replace(/\.md$/i, ""));
  const project = projects.find((project) => slug(project.name) === wanted);

  if (project) {
    const { text, url } = project;

    return {
      parts: [text, [{ title: project.name, text: address(url), url }]],
      next: ["projects", "blog", "contact"],
    };
  }

  if (wanted === "nest") {
    return say(
      "An egg, still warm. Tell me you found it, and I will know you like to look around.",
    );
  }

  if (wanted === "projects") return listProjects();
  if (wanted === "blog") return listPosts(posts);

  // Only names of its own, so that "constructor" is no file.
  return Object.hasOwn(files, wanted) ? files[wanted]!() : undefined;
}

function grep(words: string, posts: readonly Post[]): Answer {
  if (!words) return say("What shall I look for? Try grep rust.", ["grep rust", "grep agent"]);

  const rows = search(words, posts);

  if (rows.length === 0) {
    return say(`Nothing on this site mentions ${words}.`, ["ls", "projects", "blog"]);
  }

  return { parts: [`This mentions ${words}:`, rows], next: ["projects", "blog", "help"] };
}

/** Commands, which count only as the first word. */
const commands: Record<string, (rest: string, posts: readonly Post[]) => Answer> = {
  help,
  "?": help,
  grep,
  find: grep,
  search: grep,
  ls: (rest) => listFiles(/(^|\s)-\w*a/.test(rest)),
  clear: () => ({ parts: [], next: ["whoami", "projects", "blog", "contact"], action: "clear" }),
  pwd: () => say("/home/airscript, in the Cretaceous."),
  sudo: (rest) => say(rest.includes("sandwich") ? "Okay." : "Only the raptor has root here."),
  rm: () => say("Extinction is not available in this version."),
  vi: () => say("You would never get out."),
  vim: () => say("You would never get out."),
  emacs: () => say("It has a mode for dinosaurs, and it is still loading."),
};

const OPENERS = ["cat", "open", "less", "cd", "show"];

/** Words that may stand anywhere in a question. The first line that fits answers. */
const topics: readonly [words: RegExp, answer: (posts: readonly Post[]) => Answer][] = [
  [/\b(play|games?)\b/, () => say("Get ready to run.", undefined, { goTo: "/game/" })],
  [
    /\b(raptor|run|dino|dinosaur|pyro)\b/,
    () =>
      say(
        "This is Pyro, a Pyroraptor: the name means fire thief. Here it goes.",
        ["volcano", "story", "projects"],
        "run",
      ),
  ],
  [/\b(volcano|erupt)\b/, () => say("You asked for it.", undefined, { goTo: "/#volcano" })],
  [
    /\b(moon|night|dark)\b/,
    () => say("Good night. Mind the shooting stars.", ["sun", "projects", "home"], "night"),
  ],
  [/\b(sun|day|light)\b/, () => say("Good morning.", ["moon", "projects", "home"], "day")],
  [/\bstory\b/, () => say("Taking you to the nest.", undefined, { goTo: "/story/" })],
  [/\b(home|exit|quit|bye)\b/, () => say("See you, Pyro waves.", undefined, { goTo: "/" })],
  [/\bwork\b/, () => files.work!()],
  [/\b(projects?|build|krabb|keela|code)\b/, listProjects],
  [/\b(blog|posts?|write|writing|read)\b/, listPosts],
  [
    /\b(services?|hire|help me|freelance|price|websites?|apps?|develop(er|ment)?)\b/,
    files.services!,
  ],
  [/\b(contact|mail|email|telegram|linkedin|reach)\b/, files.contact!],
  [/\b(values?|care|believe)\b/, files.values!],
  [/\b(whoami|who|about|you|francesco|airscript)\b/, files.about!],
  [
    /\b(hi|hello|hey|ciao)\b/,
    () => say("Hey there! What would you like to see?", ["whoami", "projects", "blog"]),
  ],
];

/** What the terminal says to TEXT. POSTS are the ones it lists, and RIDDLES lead to its secrets. */
export function answer(text: string, posts: readonly Post[], riddles?: Riddles): Answer {
  const words = bare(text.trim().toLowerCase());
  const [first = "", ...rest] = words.split(/\s+/);

  // What follows a command belongs to it, so "grep hint" asks for no hint.
  const isCommand =
    rest.length > 0 && (Object.hasOwn(commands, first) || nameOf(first) !== undefined);

  return (isCommand ? undefined : riddles?.answer(words)) ?? reply(text, posts);
}

/** WORD without the marks at its end. A mark that stands alone is a word. */
function bare(word: string): string {
  let end = word.length;

  while (end > 1 && "!?,.:;".includes(word[end - 1]!)) end -= 1;

  return word.slice(0, end);
}

function reply(text: string, posts: readonly Post[]): Answer {
  const words = text.trim().toLowerCase();
  const [start = "", ...others] = words.split(/\s+/);
  const first = bare(start);
  const rest = others.join(" ");

  const topic = topics.find(([pattern]) => pattern.test(words))?.[1];

  // "show me your projects" names no file, but still says what it is about.
  if (OPENERS.includes(first) && rest) {
    const name = text.trim().slice(first.length).trim();

    return (
      open(name, posts) ??
      topic?.(posts) ??
      say(`Nothing here is called ${name}.`, ["ls", "projects", "blog"])
    );
  }

  // "help me" is a question about work, not the command.
  const isQuestion = words.startsWith("help me");

  if (!isQuestion && Object.hasOwn(commands, first)) return commands[first]!(rest, posts);

  return (
    secret(first, rest, topic !== undefined) ??
    topic?.(posts) ??
    say("I do not know that one yet. Try one of these.", [
      "help",
      "whoami",
      "projects",
      "blog",
      "contact",
    ])
  );
}

const COMPLETIONS = [
  "help",
  "ls",
  "whoami",
  "projects",
  "blog",
  "services",
  "contact",
  "values",
  "raptor",
  "play",
  "moon",
  "sun",
  "volcano",
  "story",
  "home",
  "clear",
  "grep ",
  "work",
  "riddle",
  ...projects.map(({ name }) => `open ${slug(name)}`),
];

/** The one command that starts with TEXT, if there is exactly one. */
export function complete(text: string): string | undefined {
  const matches = COMPLETIONS.filter((command) => command.startsWith(text.toLowerCase()));

  return text && matches.length === 1 ? matches[0] : undefined;
}
