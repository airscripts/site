/**
 * Saves the latest posts of the blog and of dev.to in src/data/posts.json, for the next build. For
 * a source that does not answer it takes the posts that are online, and without those the saved
 * ones, so the site never waits for another one and never loses a post.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { readPosts, SOURCES } from "../src/lib/feeds.ts";
import type { Post } from "../src/lib/posts.ts";

const FILE = new URL("../src/data/posts.json", import.meta.url);
const ONLINE = "https://www.airscript.it/posts.json";

async function get(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });

  if (!response.ok) throw new Error(`it answered ${response.status}`);

  return response.text();
}

async function getOnline(): Promise<Post[]> {
  try {
    return JSON.parse(await get(ONLINE)) as Post[];
  } catch {
    return [];
  }
}

const saved = JSON.parse(readFileSync(FILE, "utf8")) as Post[];

const lists = SOURCES.map(async (source) => {
  try {
    return readPosts(source, await get(source.url));
  } catch (error) {
    console.warn(`Kept the known posts of ${source.name}: ${(error as Error).message}.`);

    const isOwn = (post: Post) => post.source === source.name;
    const online = (await getOnline()).filter(isOwn);

    return online.length > 0 ? online : saved.filter(isOwn);
  }
});

const posts = (await Promise.all(lists)).flat().toSorted((one, other) => {
  return other.date.localeCompare(one.date);
});

writeFileSync(FILE, `${JSON.stringify(posts, null, 2)}\n`);
console.log(`Saved ${posts.length} posts.`);
