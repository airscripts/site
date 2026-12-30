/**
 * Saves the latest posts of the blog and of dev.to in src/data/posts.json, for the next build. A
 * source that does not answer keeps the posts it had, so the site never waits for another one.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { readBlog, readDevTo } from "../src/lib/feeds.ts";
import type { Post } from "../src/lib/posts.ts";

const FILE = new URL("../src/data/posts.json", import.meta.url);

const SOURCES = [
  { name: "Blog", url: "https://blog.airscript.it/index.xml", read: readBlog },
  {
    name: "dev.to",
    url: "https://dev.to/api/articles?username=airscript&per_page=100",
    read: readDevTo,
  },
];

const saved = JSON.parse(readFileSync(FILE, "utf8")) as Post[];

const lists = SOURCES.map(async ({ name, url, read }) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });

    if (!response.ok) throw new Error(`it answered ${response.status}`);

    return read(await response.text());
  } catch (error) {
    console.warn(`Kept the saved posts of ${name}: ${(error as Error).message}.`);

    return saved.filter(({ source }) => source === name);
  }
});

const posts = (await Promise.all(lists)).flat().toSorted((one, other) => {
  return other.date.localeCompare(one.date);
});

writeFileSync(FILE, `${JSON.stringify(posts, null, 2)}\n`);
console.log(`Saved ${posts.length} posts.`);
