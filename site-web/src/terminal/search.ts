import { projects } from "../data/projects";
import { services } from "../data/services";
import { chapters } from "../data/story";
import { values } from "../data/values";
import { roles } from "../data/work";
import type { Post } from "../lib/posts";
import type { Row } from "./answers";

/** More would be a list nobody reads. */
const MOST = 8;

/** Everything on the site that has a title, with the way to it. */
const pages: readonly Row[] = [
  ...projects.map(({ name, text, note, url }) => ({ title: name, text: `${text} ${note}`, url })),
  ...services.map(({ title, text }) => ({ title, text, command: "open services" })),
  ...roles.map(({ sign, title, text }) => ({
    title: `${sign} ${title}`,
    text,
    command: "open work",
  })),
  ...values.map(({ title, text }) => ({ title, text, command: "open values" })),
  ...chapters.map(({ title, text }) => ({ title, text, url: "/story/" })),
];

/** What on the site, POSTS included, holds WORDS, the closest first: whoever has them in the title. */
export function search(words: string, posts: readonly Post[]): Row[] {
  const wanted = words.toLowerCase();
  const holds = (text = "") => text.toLowerCase().includes(wanted);

  const found = [
    ...pages,
    ...posts.map(({ title, source, url }) => ({ title, text: source, url })),
  ].filter(({ title, text }) => holds(title) || holds(text));

  return found
    .toSorted((one, other) => Number(holds(other.title)) - Number(holds(one.title)))
    .slice(0, MOST);
}
