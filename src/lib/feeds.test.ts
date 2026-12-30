import { expect, test } from "vitest";
import { readBlog, readDevTo } from "./feeds";

const item = (title: string, link = "https://blog.airscript.it/a/") =>
  `<rss><channel><title>Feed</title><item><title>${title}</title><link>${link}</link><pubDate>Fri, 01 May 2026 00:00:00 +0000</pubDate></item></channel></rss>`;

test("reads the posts of the blog, with its special characters", () => {
  expect(readBlog(item("Bits &amp; Bytes: It&#39;s Fine"))).toEqual([
    {
      title: "Bits & Bytes: It's Fine",
      date: "2026-05-01",
      source: "Blog",
      url: "https://blog.airscript.it/a/",
    },
  ]);
});

test("reads the articles of dev.to", () => {
  const article = {
    title: "One",
    url: "https://dev.to/airscript/one",
    published_at: "2026-12-30T12:02:00Z",
  };

  expect(readDevTo(JSON.stringify([article]))).toEqual([
    { title: "One", date: "2026-12-30", source: "dev.to", url: article.url },
  ]);
});

test("refuses what does not belong on the page", () => {
  expect(() => readBlog(item("Elsewhere", "https://example.com/"))).toThrow("is not at");
  expect(() => readBlog(item("Trick", "javascript:alert(1)"))).toThrow("is not at");
  expect(() => readBlog(item(" "))).toThrow("no title");
  expect(() => readBlog("<html>Down for maintenance</html>")).toThrow("no posts");
  expect(() => readDevTo("[]")).toThrow("no articles");
  expect(() => readDevTo('{"error":"slow down"}')).toThrow("no articles");
});
