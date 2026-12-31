import { describe, expect, test } from "vitest";

import { projects } from "../data/projects";
import { type Answer, answer, complete, type Row } from "./answers";
import type { Place } from "./places";
import { isSecret, SECRET_COUNT } from "./secrets";

const posts = [
  { title: "A Post", date: "2026-12-30", source: "Blog", url: "https://blog.airscript.it/a/" },
];

const ask = (text: string) => answer(text, posts);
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
  expect(rows(ask("blog"))).toEqual([{ title: "A Post", text: "Blog", url: posts[0]!.url }]);
});

const post = posts[0]!;

test("a question mark alone asks for help", () => {
  expect(ask("?")).toEqual(ask("help"));
});

test("searches the whole site, and says when there is nothing", () => {
  expect(rows(ask("grep post"))).toContainEqual({ title: "A Post", text: "Blog", url: post.url });
  expect(rows(ask("grep RUST")).map(({ title }) => title)).toContain("Krabb");
  expect(ask("grep rust").action).toEqual({ mark: "rust" });
  expect(ask("grep zzz").parts[0]).toBe("Nothing on this site mentions zzz.");
  expect(ask("grep").action).toBeUndefined();
});

describe("as a mode of the home page", () => {
  const at = (here: Place, text: string) => answer(text, posts, here);

  test("shows a section instead of a list of it", () => {
    expect(at("home", "projects")).toMatchObject({
      parts: ["~/projects: here it is."],
      action: { show: "projects" },
    });

    expect(at("home", "can I hire you?").action).toEqual({ show: "services" });
    expect(at("home", "open work").action).toEqual({ show: "work" });
    expect(at("home", "cd blog/").action).toEqual({ show: "blog" });
    expect(at("blog", "cd ..").action).toEqual({ show: "home" });
  });

  test("lists the section in sight", () => {
    expect(rows(at("projects", "ls"))).toHaveLength(projects.length);
    expect(at("projects", "ls").action).toBeUndefined();
    expect(rows(at("home", "ls")).map(({ title }) => title)).toContain("projects/");
    expect(at("game", "ls").action).toBeUndefined();
    expect(at("contact", "pwd").parts[0]).toBe("/home/airscript/contact");
  });

  test("goes on, goes back, and stops at both ends", () => {
    expect(at("home", "next").action).toEqual({ show: "values" });
    expect(at("values", "back").action).toEqual({ show: "home" });
    expect(at("contact", "next").action).toBeUndefined();
    expect(at("home", "back").action).toBeUndefined();
  });

  test("leaves on every word for it, and keeps its secrets", () => {
    for (const word of ["exit", "quit", ":q"]) expect(at("work", word).action).toBe("leave");

    expect(at("home", "marmot").secret).toBe("marmot");
    expect(at("home", "play").action).toEqual({ goTo: "/game/" });
  });

  test("completes what moves the page, which means nothing elsewhere", () => {
    expect(complete("ne", true)).toBe("next");
    expect(complete("ne")).toBeUndefined();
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
