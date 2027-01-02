import type { APIRoute } from "astro";

import { about } from "../data/about";
import { questions } from "../data/faq";
import { links } from "../data/links";
import { projects } from "../data/projects";
import { services } from "../data/services";
import { site } from "../data/site";
import { chapters } from "../data/story";
import { roles } from "../data/work";
import { posts } from "../lib/posts";

const LATEST = 10;

/** Titles come from feeds, and must stay one line with one link. */
const plain = (text: string) => text.replace(/\s+/g, " ").replace(/[[\]\\]/g, "\\$&");

const list = (rows: readonly { name: string; url: string; text?: string }[]) =>
  rows
    .map(({ name, url, text }) => `- [${plain(name)}](${url})${text ? `: ${text}` : ""}`)
    .join("\n");

/** The whole site in plain words, for assistants that answer questions about it. */
export const GET: APIRoute = ({ site: home }) => {
  const at = (path: string) => new URL(path, home).href;

  const pages = [
    { name: "Home", url: at("/"), text: "Who I am, my projects, my work, and my latest posts." },
    { name: "About Me", url: at("/about/"), text: "Who I am, in a minute." },
    { name: "My Story", url: at("/story/"), text: "From an egg to today, in eleven chapters." },
    { name: "Pyro Run", url: at("/game/"), text: site.game },
    { name: "Terminal", url: at("/terminal/"), text: "The same answers, as a conversation." },
  ];

  const parts = [
    `# ${site.title}`,
    `> ${site.summary}`,
    "## About Me",
    about.join(" "),
    "## Pages",
    list(pages),
    "## Projects",
    list(projects),
    "## Work",
    roles.map(({ sign, title, text }) => `- **${sign} ${title}:** ${text}`).join("\n"),
    "## Services",
    services.map(({ title, text }) => `- **${title}:** ${text}`).join("\n"),
    "## Story",
    chapters.map(({ title, text }) => `- **${title}:** ${text}`).join("\n"),
    "## Common Questions",
    questions.map(({ ask, answer }) => `- **${ask}** ${answer}`).join("\n"),
    "## Latest Posts",
    list(posts.slice(0, LATEST).map(({ title, url, date }) => ({ name: title, url, text: date }))),
    "## Contact",
    site.contact,
    list(links.filter(({ isDirect }) => isDirect)),
    `The button for email is on the home page: ${at("/#contact")}`,
    "## Profiles",
    list(links.filter(({ isDirect }) => !isDirect)),
  ];

  return new Response(`${parts.join("\n\n")}\n`);
};
