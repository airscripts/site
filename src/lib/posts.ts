import saved from "../data/posts.json";

export interface Post {
  title: string;
  /** The day it came out, such as 2026-12-30. */
  date: string;
  source: string;
  url: string;
}

/** Newest first, whatever the order they were saved in. */
export function newest(posts: readonly Post[]): Post[] {
  return posts.toSorted((one, other) => other.date.localeCompare(one.date));
}

/** Where posts come from, in the order of their newest post. */
export function sources(posts: readonly Post[]): string[] {
  return [...new Set(newest(posts).map((post) => post.source))];
}

export const posts = newest(saved);
