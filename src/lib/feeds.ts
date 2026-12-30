import type { Post } from "./posts";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, name: string) => {
    if (name[0] !== "#") return ENTITIES[name] ?? entity;

    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));

    return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

/** A post, or an error when a feed sends something that does not belong on the page. */
function check(source: string, home: string, title: unknown, url: unknown, when: unknown): Post {
  const date = new Date(String(when));

  if (typeof title !== "string" || !title.trim()) throw new Error("a post has no title");

  if (typeof url !== "string" || !url.startsWith(home)) {
    throw new Error(`"${title}" is not at ${home}`);
  }

  if (Number.isNaN(date.getTime())) throw new Error(`"${title}" has no date`);

  return { title: title.trim(), date: date.toISOString().slice(0, 10), source, url };
}

/** The posts in an RSS feed of the blog. */
export function readBlog(text: string): Post[] {
  const items = [...text.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item = ""]) => {
    const field = (name: string) => {
      const value = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(item)?.[1];

      return value === undefined ? undefined : decode(value);
    };

    return check(
      "Blog",
      "https://blog.airscript.it/",
      field("title"),
      field("link"),
      field("pubDate"),
    );
  });

  if (items.length === 0) throw new Error("the feed has no posts");

  return items;
}

/** The articles in an answer of the dev.to API. */
export function readDevTo(text: string): Post[] {
  const articles: unknown = JSON.parse(text);

  if (!Array.isArray(articles) || articles.length === 0)
    throw new Error("the answer has no articles");

  return articles.map((article: Record<string, unknown>) => {
    return check(
      "dev.to",
      "https://dev.to/airscript/",
      article.title,
      article.url,
      article.published_at,
    );
  });
}
