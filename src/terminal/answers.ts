import { links } from "../data/links";
import { projects } from "../data/projects";
import { services } from "../data/services";
import { values } from "../data/values";
import { roles } from "../data/work";
import type { Post } from "../lib/posts";
import { slug } from "../lib/slug";
import { besides, isPlace, pathOf, type Place, PLACES } from "./places";
import { search } from "./search";
import { secret } from "./secrets";

/** A line of a list. With an address or a command it can be opened. */
export interface Row {
  title: string;
  text?: string;
  url?: string;
  command?: string;
}

export type Action =
  | "clear"
  | "run"
  | "day"
  | "night"
  | "leave"
  | { goTo: string }
  /** Scrolls to a section of the page around the terminal. */
  | { show: Place }
  /** Marks a word wherever the page has it. */
  | { mark: string };

export interface Answer {
  /** Paragraphs and lists, in their order. */
  parts: readonly (string | readonly Row[])[];
  /** What to suggest next. Without it the suggestions stay. */
  next?: readonly string[];
  action?: Action;
  /** The section of the home page that says the same. */
  place?: Place;
  /** The name of a command that is on no list. */
  secret?: string;
}

export const FIRST: Answer = {
  parts: [
    "Hey there! This is my terminal.",
    "Ask me something, type a command, or tap a suggestion below. Some commands are on no list.",
  ],
  next: ["whoami", "projects", "blog", "contact", "raptor"],
};

/** The greeting over the page, where the terminal is a mode of it. */
export const WELCOME: Answer = {
  parts: ["Type, and the page follows."],
  next: ["next", "projects", "help", "exit"],
};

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
    place: "values",
    parts: [values.map(({ title, text }) => ({ title, text }))],
    next: ["projects", "contact"],
  }),

  work: () => ({
    place: "work",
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
    place: "services",
    parts: [
      "This is what I can help with. If it lives on a screen, tell me the idea.",
      services.map(({ title, text }) => ({ title, text })),
    ],
    next: ["contact", "projects"],
  }),

  contact: () => ({
    place: "contact",
    parts: [
      'Write to me, and put the word "dinosaur" in your message, so I know you made it this far.',
      links.map(({ name, url }) => ({ title: name, text: address(url), url })),
    ],
    next: ["services", "projects", "home"],
  }),
};

function listProjects(): Answer {
  return {
    place: "projects",
    parts: [
      "These are the ones I would show first. Open one to see it on GitHub.",
      projects.map(({ name, text, url }) => ({ title: name, text, url })),
    ],
    next: ["blog", "services", "contact", "raptor"],
  };
}

function listPosts(posts: readonly Post[]): Answer {
  return {
    place: "blog",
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

/** What moves the page around, where there is one. */
const steering: readonly Row[] = [
  { title: "next, back", text: "Go to the section after or before this one", command: "next" },
  { title: "cd projects", text: "Go to a section", command: "cd projects" },
  { title: "exit", text: "Leave Terminal Mode", command: "exit" },
];

function help(here?: Place): Answer {
  return {
    parts: [
      "You can ask in your own words. These also work:",
      [
        { title: "ls", text: "Look at what is here", command: "ls" },
        ...(here ? steering : []),
        { title: "grep rust", text: "Search the whole site", command: "grep rust" },
        { title: "open krabb", text: "Open a project or a file", command: "open krabb" },
        { title: "raptor", text: "Let the raptor run", command: "raptor" },
        { title: "play", text: "Run with Pyro yourself", command: "play" },
        { title: "moon", text: "Bring the night", command: "moon" },
        { title: "volcano", text: "Better not", command: "volcano" },
        { title: "clear", text: "Start fresh", command: "clear" },
      ],
      "The best ones are not here. Try what you would try anywhere else.",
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

  return { parts: [`This mentions ${words}:`, rows], action: { mark: words } };
}

/** Commands, which count only as the first word. */
const commands: Record<string, (rest: string, posts: readonly Post[]) => Answer> = {
  help: () => help(),
  "?": () => help(),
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

const LEAVERS = ["exit", "quit", "logout", ":q", ":q!", ":wq"];

const goTo = (place: Place): Answer => ({ parts: [], action: { show: place } });

/** What only makes sense with a page around the terminal, where one looks at HERE. */
function steer(first: string, rest: string, here: Place): Answer | undefined {
  const isAlone = rest === "";

  if (LEAVERS.includes(first)) {
    return { parts: [], action: "leave" };
  }

  if ((first === "help" || first === "?") && isAlone) return help(here);
  if (first === "pwd") return say(`/home/airscript${pathOf(here).slice(1)}`);

  if (isAlone && (first === "next" || first === "back")) {
    const place = besides(here, first === "next" ? 1 : -1);

    return place ? goTo(place) : say(first === "next" ? "This is the end." : "This is the top.");
  }

  if (first === "cd") {
    if (isAlone || rest === "~" || rest === "/" || rest === "..") return goTo("home");
    if (isPlace(rest)) return goTo(rest);
  }

  if (first === "home" && isAlone) return goTo("home");

  return undefined;
}

/** What the terminal says to TEXT. POSTS are all there are. When it is a mode of the home page, one
 * looks at the section HERE, and the page itself shows what would be a list. */
export function answer(text: string, posts: readonly Post[], here?: Place): Answer {
  const words = text.trim().toLowerCase();
  const [first = "", ...rest] = words.split(/\s+/);
  const steered = here && steer(first, rest.join(" ").replace(/\/$/, ""), here);

  if (steered) return steered;

  // "ls" lists the section in sight, as it would a folder.
  const isList = here && here !== "home" && here !== "game" && words === "ls";
  const { place, ...said } = isList ? reply(`open ${here}`, posts) : reply(text, posts);

  if (!here || !place || isList) return said;

  return {
    parts: [`${pathOf(place)}: here it is.`],
    next: ["next", "back", "ls", "exit"],
    action: { show: place },
  };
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
  ...projects.map(({ name }) => `open ${slug(name)}`),
];

const STEERING = ["next", "back", "exit", ...PLACES.map((place) => `cd ${place}`)];

/** The one command that starts with TEXT, if there is exactly one. Some of them need a page around
 * the terminal, as it IS_MODE has. */
export function complete(text: string, isMode = false): string | undefined {
  const known = isMode ? [...COMPLETIONS, ...STEERING] : COMPLETIONS;
  const matches = known.filter((command) => command.startsWith(text.toLowerCase()));

  return text && matches.length === 1 ? matches[0] : undefined;
}
