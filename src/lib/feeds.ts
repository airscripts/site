import type { Post } from "./posts";

export interface Source {
  name: string;
  /** Where the list of posts is. */
  url: string;
  /** How the address of each post starts. Anything else is not a post of this source. */
  home: string;
  read: (text: string) => Entry[];
}

interface Entry {
  title: unknown;
  url: unknown;
  date: unknown;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text: string): string {
  const raw = /^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/.exec(text)?.[1];

  if (raw !== undefined) return raw;

  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, name: string) => {
    if (name[0] !== "#") return ENTITIES[name] ?? entity;

    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));

    return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

function between(text: string, start: string, end: string): string | undefined {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);

  return from < 0 || to < 0 ? undefined : text.slice(from + start.length, to);
}

function readRss(text: string): Entry[] {
  const items = text.split("<item>").slice(1);

  return items.map((item) => {
    const field = (name: string) => {
      const value = between(item, `<${name}>`, `</${name}>`);

      return value === undefined ? undefined : decode(value);
    };

    return { title: field("title"), url: field("link"), date: field("pubDate") };
  });
}

function readDevTo(text: string): Entry[] {
  const articles: unknown = JSON.parse(text);

  if (!Array.isArray(articles)) throw new Error("the answer is not a list");

  return articles.map((article: Record<string, unknown>) => ({
    title: article.title,
    url: article.url,
    date: article.published_at,
  }));
}

export const SOURCES: readonly Source[] = [
  {
    name: "Blog",
    url: "https://blog.airscript.it/index.xml",
    home: "https://blog.airscript.it/posts/",
    read: readRss,
  },
  {
    name: "dev.to",
    url: "https://dev.to/api/articles?username=airscript&per_page=100",
    home: "https://dev.to/",
    read: readDevTo,
  },
];

/** The posts of SOURCE in TEXT. What is no post, such as a page, is left out. */
export function readPosts({ name, home, read }: Source, text: string): Post[] {
  const posts = read(text).flatMap(({ title, url, date }): Post[] => {
    const day = new Date(String(date));

    if (typeof title !== "string" || !title.trim()) return [];
    if (typeof url !== "string" || !url.startsWith(home)) return [];
    if (Number.isNaN(day.getTime())) return [];

    return [{ title: title.trim(), date: day.toISOString().slice(0, 10), source: name, url }];
  });

  if (posts.length === 0) throw new Error("the answer has no posts");

  return posts;
}
