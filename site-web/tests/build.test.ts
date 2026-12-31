import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { expect, test } from "vitest";

const read = (path: string) => readFileSync(`dist/${path}`, "utf8");

const pages = readdirSync("dist", { recursive: true, encoding: "utf8" }).filter((path) => {
  return path.endsWith(".html");
});

test("keeps the addresses that the old site had", () => {
  expect(read("_redirects")).toContain("/about/ /story/ 301");
  expect(existsSync("dist/images/avatar.webp")).toBe(true);
  expect(read("_redirects")).toContain("/images/logo-open-graph.png /images/share/home.png 301");
});

test("every page has a security policy that allows no other origin", () => {
  for (const page of pages) {
    const policy = read(page).match(/content-security-policy" content="([^"]+)"/)?.[1] ?? "";

    expect(policy, page).toContain("default-src 'self'");
    expect(policy, page).not.toMatch(/unsafe-inline|https?:/);
  }
});

test("every file that a page names is there", () => {
  for (const page of pages) {
    for (const [, path] of read(page).matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      const file = path?.endsWith("/") ? `${path}index.html` : path;

      expect(existsSync(`dist${file}`), `${page} names ${path}`).toBe(true);
    }
  }
});

test("every page has the motion it names, and none for those who asked for less", () => {
  for (const page of pages) {
    const html = read(page);
    const known = new Set([...html.matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name));

    const named = [...html.matchAll(/animation(?:-name)?:([^;}]+)/g)].flatMap(([, value]) =>
      [...value!.matchAll(/(?:^|[\s,])([a-z][\w-]*)(?![\w(.-])/g)].map(([, word]) => word!),
    );

    const words =
      /^(?:none|both|forwards|backwards|infinite|alternate|ease.*|linear|(?:step-)?(?:end|start)|s|ms|important)$/;
    const missing = named.filter((name) => !words.test(name) && !known.has(name));

    expect(missing, page).toEqual([]);
    expect(html, page).toMatch(/prefers-reduced-motion:\s*reduce/);
  }
});

test("a page stays small, so it is there at once on a slow phone", () => {
  for (const page of pages) {
    const size = gzipSync(read(page)).length;

    expect(size, page).toBeLessThan(16 * 1024);
  }
});

test("search engines and assistants find every page, and who this is", () => {
  expect(read("robots.txt")).toContain("Sitemap: https://www.airscript.it/sitemap-index.xml");

  for (const path of ["", "story/", "game/", "terminal/"]) {
    const address = `https://www.airscript.it/${path}`;

    expect(read("sitemap-0.xml")).toContain(`<loc>${address}</loc>`);
    expect(read("llms.txt")).toContain(`(${address})`);
    expect(read(`${path}index.html`)).toContain(`<link rel="canonical" href="${address}">`);
    expect(read(`${path}index.html`)).not.toContain('content="noindex"');
  }

  const facts = read("index.html").match(
    /<script type="application\/ld\+json">(.+?)<\/script>/,
  )?.[1];

  expect(JSON.parse(facts ?? "{}")).toMatchObject({
    "@graph": [
      {
        "@type": "ProfilePage",
        mainEntity: { "@type": "Person", alternateName: "Airscript" },
      },
      { "@type": "FAQPage" },
    ],
  });
});

test("every page has a title of its own and a picture for shared links", () => {
  const pages = {
    "index.html": ["Airscript: CTO and AI Engineer", "home"],
    "story/index.html": ["Airscript | Story", "story"],
    "terminal/index.html": ["Airscript | Terminal", "terminal"],
    "game/index.html": ["Airscript | Pyro Run", "game"],
  };

  for (const [page, [title, picture]] of Object.entries(pages)) {
    const html = read(page);
    const path = `images/share/${picture}.png`;

    expect(html).toContain(`<title>${title}</title>`);
    expect(html).toContain(`<meta property="og:image" content="https://www.airscript.it/${path}">`);

    // A PNG file holds its width and height at these two places.
    const file = readFileSync(new URL(`../dist/${path}`, import.meta.url));

    expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 630]);
  }
});
