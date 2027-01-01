import { questions } from "../data/faq";
import { type Link, LINKS, links } from "../data/links";
import { mailAddress } from "../lib/mail";
import { projects } from "../data/projects";
import { services } from "../data/services";
import { values } from "../data/values";
import { roles } from "../data/work";
import { month } from "../lib/month";
import type { Post } from "../lib/posts";
import { slug } from "../lib/slug";
import type { Riddles } from "./riddles";
import type { Sign } from "../world/signs";
import { search } from "./search";
import { nameOf, secret, SECRET_COUNT } from "./secrets";

/** A line of a list. With an address or a command it can be opened. */
export interface Row {
  title: string;
  text?: string;
  url?: string;
  command?: string;
  /** A few words of their own, such as the language of a project. */
  note?: string;
  /** What stands before the title: a picture, or a few large letters. */
  sign?: Sign;
  lead?: string;
}

/** How a list is laid out: cards of one size beside each other, names with a few words each, or files.
 * Without one it is a list of lines. */
type Look = "cards" | "table" | "files";

export type Action = "clear" | "run" | "day" | "night" | { goTo: string };

export interface Picture {
  src: string;
  alt: string;
  /** How wide and high it is, in pixels. */
  size: number;
}

export interface Answer {
  /** What stands large above it, with its picture. */
  head?: { title: string; sign: Sign };
  look?: Look;
  /** Stands between the title and the rest. */
  picture?: Picture;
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

const toRow = ({ name, url }: Link): Row => ({ title: name, text: address(url), url });

const say = (text: string, next?: readonly string[], action?: Action): Answer => ({
  parts: [text],
  ...(next && { next }),
  ...(action && { action }),
});

const files: Record<string, () => Answer> = {
  about: () => ({
    head: { title: "Airscript", sign: "egg" },
    look: "table",
    parts: [
      "I'm Francesco, known as Airscript on the web.",
      [
        { title: "Work", text: "AI engineer and CTO at Beelzebub" },
        { title: "Focus", text: "AI-powered deception and autonomous security" },
        { title: "Projects", text: projects.map(({ name }) => name).join(", ") },
        { title: "Free Time", text: "Volunteering, video games, and dinosaurs" },
      ],
    ],
    next: ["values", "projects", "services", "contact"],
  }),

  values: () => ({
    head: { title: "What I Care About", sign: "heart" },
    look: "cards",
    parts: [values.map(({ title, text }) => ({ title, text }))],
    next: ["projects", "contact"],
  }),

  work: () => ({
    head: { title: "Work", sign: "gears" },
    parts: [
      roles.map(({ sign, title, text, link }) => ({
        lead: sign,
        title,
        text,
        ...(link && { url: link.url }),
      })),
    ],
    next: ["services", "projects", "contact"],
  }),

  services: () => ({
    head: { title: "How I Can Help", sign: "compass" },
    look: "cards",
    parts: [
      "This is what I can help with. If it lives on a screen, tell me the idea.",
      services.map(({ title, text, sign }) => ({ title, text, sign })),
    ],
    next: ["contact", "projects"],
  }),

  contact: () => ({
    head: { title: "Contact", sign: "letter" },
    look: "table",
    parts: [
      'Write to me, and put the word "dinosaur" in your message, so I know you made it this far.',
      [
        ...links.filter(({ isDirect }) => isDirect).map(toRow),
        { title: "Email", text: "Show me the address", command: "email" },
      ],
    ],
    next: ["email", "social", "services"],
  }),

  faq: () => ({
    head: { title: "Common Questions", sign: "egg" },
    parts: [questions.map(({ ask, answer }) => ({ title: ask, text: answer }))],
    next: ["contact", "projects", "play"],
  }),

  social: () => ({
    head: { title: "Social", sign: "browser" },
    look: "table",
    parts: ["You can follow me here. To write to me, ask for contact.", links.map(toRow)],
    next: ["qr", "contact", "blog", "projects"],
  }),

  qr: () => ({
    head: { title: "Take My Links With You", sign: "feather" },
    picture: LINKS.picture,
    parts: [
      "Scan it with a phone, and all of my links open there.",
      [{ title: "Open Links", text: address(LINKS.url), url: LINKS.url }],
    ],
    next: ["social", "contact", "projects"],
  }),
};

function listProjects(): Answer {
  return {
    head: { title: "Projects", sign: "terminal" },
    look: "cards",
    parts: [
      "These are the ones I would show first. Open one to see it on GitHub.",
      projects.map(({ name, text, note, url }) => ({ title: name, text, note, url })),
    ],
    next: ["blog", "services", "contact", "raptor"],
  };
}

function listPosts(posts: readonly Post[]): Answer {
  return {
    head: { title: "Latest Writing", sign: "feather" },
    parts: [
      "The latest from dev.to and from my blog, newest first.",
      posts
        .slice(0, LISTED)
        .map(({ title, source, date, url }) => ({ title, text: month(date), note: source, url })),
    ],
    next: ["projects", "whoami", "contact"],
  };
}

function listFiles(withHidden: boolean): Answer {
  const nest: Row = { title: ".nest", text: "Hidden, and warm.", command: "open .nest" };

  return {
    look: "files",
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
    head: { title: "Commands", sign: "pad" },
    look: "table",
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
        { title: "qr", text: "Take my links with you", command: "qr" },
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
    const { name, text, note, url } = project;

    return {
      head: { title: name, sign: "terminal" },
      parts: [text, [{ title: "Open On GitHub", text: address(url), note, url }]],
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
  sudo: (rest) => {
    if (rest.includes("sandwich")) return say("Okay.");

    if (/\bplease\b/.test(rest)) {
      return say("Access granted. Hold on to your feathers.", ["raptor"], "run");
    }

    return say("Ah ah ah! You did not say the magic word.", ["sudo please", "help"]);
  },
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
  [
    /\b(e-?mail|mail)\b/,
    () => ({
      parts: [
        "Here it is. Programs that send spam do not ask, so they do not get it.",
        [{ title: mailAddress(), text: "Opens your mail app", url: `mailto:${mailAddress()}` }],
      ],
      next: ["contact", "social", "home"],
    }),
  ],
  [/\b(faq|questions?)\b/, files.faq!],
  [/\b(qr|links|scan)\b/, files.qr!],
  [/\b(socials?|profiles?|follow)\b/, files.social!],
  [/\b(contact|telegram|linkedin|reach)\b/, files.contact!],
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
  "social",
  "qr",
  "links",
  "email",
  "faq",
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
