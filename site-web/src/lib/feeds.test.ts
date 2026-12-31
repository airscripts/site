import { expect, test } from "vitest";
import { readPosts, SOURCES } from "./feeds";

const [blog, devTo] = SOURCES as [(typeof SOURCES)[0], (typeof SOURCES)[0]];
const URL = "https://blog.airscript.it/posts/a/";

const item = (title: string, link = URL) =>
  `<item><title>${title}</title><link>${link}</link><pubDate>Fri, 01 May 2026 00:00:00 +0000</pubDate></item>`;

const feed = (...items: string[]) =>
  `<rss><channel><title>Feed</title>${items.join("")}</channel></rss>`;

const titles = (text: string) => readPosts(blog, text).map(({ title }) => title);

test("reads the posts of the blog, with its special characters", () => {
  expect(readPosts(blog, feed(item("Bits &amp; Bytes: It&#39;s Fine")))).toEqual([
    { title: "Bits & Bytes: It's Fine", date: "2026-05-01", source: "Blog", url: URL },
  ]);

  expect(titles(feed(item("<![CDATA[Bits & Bytes]]>")))).toEqual(["Bits & Bytes"]);
});

test("reads the articles of dev.to, also those of an organization", () => {
  const articles = ["airscript", "krabblab"].map((name) => ({
    title: name,
    url: `https://dev.to/${name}/one`,
    published_at: "2026-12-30T12:02:00Z",
  }));

  expect(readPosts(devTo, JSON.stringify(articles))).toEqual(
    articles.map(({ title, url }) => ({ title, date: "2026-12-30", source: "dev.to", url })),
  );
});

test("leaves out what is no post and keeps the others", () => {
  const text = feed(
    item("About", "https://blog.airscript.it/about/"),
    item("Elsewhere", "https://example.com/"),
    item("Trick", "javascript:alert(1)"),
    item(" "),
    item("A Post"),
  );

  expect(titles(text)).toEqual(["A Post"]);
});

test("refuses an answer without any post", () => {
  expect(() => readPosts(blog, "<html>Down for maintenance</html>")).toThrow("no posts");
  expect(() => readPosts(devTo, "[]")).toThrow("no posts");
  expect(() => readPosts(devTo, '{"error":"slow down"}')).toThrow("not a list");
});

test("a broken feed takes no time", () => {
  const started = performance.now();

  expect(() => readPosts(blog, "<item><title>".repeat(150_000))).toThrow("no posts");
  expect(performance.now() - started).toBeLessThan(2_000);
});
