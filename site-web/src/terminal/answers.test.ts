import { describe, expect, test } from "vitest";

import { projects } from "../data/projects";
import { type Answer, answer, complete, type Row } from "./answers";
import { Riddles } from "./riddles";
import { hintsOf, riddleOf, isSecret, SECRET_COUNT, SECRET_NAMES } from "./secrets";

const posts = [
  { title: "A Post", date: "2026-12-30", source: "Blog", url: "https://blog.airscript.it/a/" },
];

const ask = (text: string) => answer(text, posts, new Riddles(new Set()));
const rows = ({ parts }: Answer) =>
  parts.filter((part): part is Row[] => typeof part !== "string").flat();

test("answers questions in the visitor's own words", () => {
  expect(ask("What are you working on? Any projects?").parts[1]).toHaveLength(projects.length);
  expect(ask("who is this").parts[0]).toContain("Francesco");
  expect(ask("Can I hire you?").parts[0]).toContain("what I can help with");
  expect(ask("show me your projects").parts[1]).toHaveLength(projects.length);
  expect(ask("open the blog").parts[0]).toContain("newest first");
  expect(ask("can I play a game?").action).toEqual({ goTo: "/game/" });
  expect(ask("open story").action).toEqual({ goTo: "/story/" });
  expect(ask("help me with an app").parts[0]).toContain("what I can help with");
  expect(rows(ask("blog"))).toEqual([
    { title: "A Post", text: "December 2026", note: "Blog", url: posts[0]!.url },
  ]);
});

const post = posts[0]!;

test("a question mark alone asks for help", () => {
  expect(ask("?")).toEqual(ask("help"));
});

test("searches the whole site, and says when there is nothing", () => {
  expect(rows(ask("grep post"))).toContainEqual({ title: "A Post", text: "Blog", url: post.url });
  expect(rows(ask("grep RUST")).map(({ title }) => title)).toContain("Krabb");
  expect(ask("grep zzz").parts[0]).toBe("Nothing on this site mentions zzz.");
  expect(ask("grep").action).toBeUndefined();
});

describe("the riddles", () => {
  const playWith = (found: string[] = []) => {
    const riddles = new Riddles(new Set(found));

    return { riddles, say: (text: string) => answer(text, posts, riddles) };
  };

  test("each one leads to its own secret, with or without an article", () => {
    for (const name of SECRET_NAMES) {
      const { say } = playWith(SECRET_NAMES.filter((other) => other !== name));

      expect(say("riddle").parts[0]).toBeTypeOf("string");
      expect(say(`the ${name}`).secret, name).toBe(name);
    }
  });

  test("come in a mixed order, and none twice before all the others came", () => {
    const { say } = playWith(["42"]);
    const left = SECRET_NAMES.length - 1;
    const asked = Array.from({ length: left }, () => say("riddle").parts[0]);

    expect(new Set(asked).size).toBe(left);
    expect(asked).not.toContain(riddleOf("42"));
    expect(asked).not.toEqual(SECRET_NAMES.slice(1).map(riddleOf));
    expect(say("another").parts[0]).not.toBe(asked.at(-1));
  });

  test("the last one that is left comes back until it is found", () => {
    const { say } = playWith(SECRET_NAMES.slice(1));
    const only = riddleOf(SECRET_NAMES[0]!);

    expect([say("riddle"), say("another"), say("riddle")].map(({ parts }) => parts[0])).toEqual([
      only,
      only,
      only,
    ]);
  });

  test("a hint says more each time, and needs a riddle", () => {
    const { say } = playWith(SECRET_NAMES.slice(1));

    expect(say("hint").parts[0]).toBe("Ask me a riddle first.");
    say("riddle");

    const hints = Array.from({ length: 4 }, () => say("Hint!").parts[0]);

    expect(hints.slice(0, 2)).toEqual(hintsOf("42"));
    expect(hints[2]).toBe('It starts with "4" and is 2 characters long.');
    expect(hints[3]).toBe(hints[2]);
  });

  test("are asked for in one's own words, too", () => {
    const { say } = playWith();
    const first = say("give me a riddle").parts[0];

    expect(SECRET_NAMES.map(riddleOf)).toContain(first);
    expect(SECRET_NAMES.flatMap(hintsOf)).toContain(say("hint please").parts[0]);
    expect(say("another riddle").parts[0]).not.toBe(first);
  });

  test("a wrong guess and a question are answered as ever", () => {
    const { say } = playWith();

    say("riddle");
    expect(say("projects")).toEqual(ask("projects"));
    expect(say("lorem").parts[0]).toMatch(/do not know/);
    expect(say("do you know a marmot in the alps").secret).toBeUndefined();
  });

  test("a command stays a command while its own riddle is open", () => {
    const lines = {
      git: ["git blame", "grep git", "open git"],
      cowsay: ["cowsay hello", "cowsay hint"],
      make: ["make sandwich", "make a game"],
      coffee: ["blog about coffee", "grep riddle", "can you give me a hint about your prices"],
    };

    for (const [open, line] of Object.entries(lines).flatMap(([name, all]) =>
      all.map((line) => [name, line] as const),
    )) {
      expect(SECRET_NAMES).toContain(open);

      const { say } = playWith(SECRET_NAMES.filter((name) => name !== open));

      say("riddle");
      expect(say(line), line).toEqual(ask(line));
    }
  });

  test("end when everything is found", () => {
    const { riddles, say } = playWith(SECRET_NAMES);

    expect(say("riddle").parts[0]).toMatch(/No riddle is left/);
    expect(riddles.progress).toHaveLength(2);
  });
});

test("opens every file that it lists", () => {
  const listed = rows(ask("ls -la"));

  expect(listed.map(({ title }) => title)).toContain(".nest");
  expect(rows(ask("ls")).map(({ title }) => title)).not.toContain(".nest");

  for (const { command, title } of listed) {
    expect(String(ask(command!).parts[0]), title).not.toMatch(/^Nothing here/);
  }
});

test("opens a project by its name, however it is written", () => {
  for (const { name, url } of projects) {
    expect(rows(ask(`open ${name}`))[0]?.url).toBe(url);
    expect(rows(ask(`cat ${name.toUpperCase().replaceAll(" ", "-")}`))[0]?.url).toBe(url);
  }
});

test("says so when it does not know something, also for names that every object has", () => {
  expect(ask("open constructor").parts[0]).toBe("Nothing here is called constructor.");
  expect(ask("open toString").parts[0]).toBe("Nothing here is called toString.");
  expect(ask("constructor").parts[0]).toMatch(/do not know/);
  expect(ask("lorem ipsum").parts[0]).toMatch(/do not know/);
});

test("never suggests something that it cannot answer", () => {
  const seen = new Set<string>();
  const waiting = ["help", "ls -a"];

  while (waiting.length > 0) {
    const text = waiting.pop()!;

    if (seen.has(text)) continue;

    seen.add(text);

    const reply = ask(text);

    expect(String(reply.parts[0]), text).not.toMatch(/do not know|Nothing here/);
    waiting.push(...(reply.next ?? []), ...rows(reply).flatMap(({ command }) => command ?? []));
  }

  expect(seen.size).toBeGreaterThan(15);
});

test("completes a command only when there is one that fits", () => {
  expect(complete("who")).toBe("whoami");
  expect(complete("open kr")).toBe("open krabb");
  expect(complete("s")).toBeUndefined();
  expect(complete("")).toBeUndefined();
});

test("knows more than it lists, and says which secret it was", () => {
  const found = ["marmot", "coffee", "hack", "sl", "git blame", "42"].map(
    (text) => ask(text).secret,
  );

  expect(found).toEqual(["marmot", "coffee", "hack", "sl", "git", "42"]);
  expect(SECRET_COUNT).toBeGreaterThan(found.length);
  expect(ask("wife").secret).toBe("marmot");
  expect(rows(ask("marmot"))[0]?.url).toBe("https://github.com/pinnetta");

  const listed = JSON.stringify([ask("help"), ask("ls -a")]);

  expect(listed).not.toMatch(/marmot|coffee|neofetch/);
});

test("a secret never stands in the way of a question", () => {
  const questions = [
    "whoami",
    "projects",
    "play",
    "sudo ls",
    "make me a website",
    "make games",
    "git projects",
    "hack projects",
    "exploit development",
    "ping me on telegram",
    "coffee chat about work",
    "whatever services you offer",
  ];

  for (const text of questions) {
    const { secret, parts } = ask(text);

    expect(secret, text).toBeUndefined();
    expect(JSON.stringify(parts), text).not.toContain("do not know");
  }
});

test("a secret opens with its own words and with punctuation", () => {
  for (const [text, name] of [
    ["Marmot!", "marmot"],
    ["wife?", "marmot"],
    ["git blame", "git"],
    ["make sandwich", "make"],
    ["cowsay hello, projects", "cowsay"],
  ] as const) {
    expect(ask(text).secret, text).toBe(name);
  }
});

test("only the name of a secret is one", () => {
  for (const value of [42, ["42"], null, "toString", "nothing"]) {
    expect(isSecret(value), String(value)).toBe(false);
  }

  expect(isSecret("42")).toBe(true);
});

test("tells the ways to write from the profiles, and shows the address only when asked", () => {
  const ways = rows(ask("contact")).map(({ title }) => title);

  expect(ways).toEqual(["LinkedIn", "Telegram", "Email"]);
  expect(JSON.stringify(ask("contact"))).not.toContain("@");
  expect(rows(ask("email"))[0]!.url).toMatch(/^mailto:.+@airscript\.it$/);
  expect(rows(ask("show me your socials")).map(({ title }) => title)).toContain("GitHub");
  expect(rows(ask("social")).map(({ title }) => title)).not.toContain("Krabb Lab");
});

test("the code of all links comes for its name, and for the links themselves", () => {
  for (const words of ["qr", "links", "open qr", "show me your links"]) {
    const reply = ask(words);

    expect(reply.picture?.alt, words).toBe("QR code of links.airscript.it");
    expect(rows(reply)[0]?.url, words).toBe("https://links.airscript.it");
  }
});

test("asks for the magic word", () => {
  expect(ask("sudo rm").parts[0]).toContain("magic word");
  expect(ask("sudo please").action).toBe("run");
});
