import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, test } from "vitest";

import { IS_OFFLINE } from "../offline/switch";

const read = (path: string) => readFileSync(`dist/${path}`, "utf8");

const pages = readdirSync("dist", { recursive: true, encoding: "utf8" }).filter((path) => {
  return path.endsWith(".html");
});

test("keeps the addresses that the old site had", () => {
  expect(existsSync("dist/about/index.html")).toBe(true);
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

test("the manifest names pictures that are there, in the size it says", () => {
  const { icons, screenshots } = JSON.parse(read("images/site.webmanifest")) as Record<
    "icons" | "screenshots",
    { src: string; sizes: string; type: string }[]
  >;

  for (const { src, sizes, type } of [...icons, ...screenshots]) {
    const file = readFileSync(`dist${src}`);

    // A PNG file holds its width and height at these two places.
    if (type === "image/png") {
      expect(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`, src).toBe(sizes);
    }
  }
});

test("the installed app is never taken for the one of the links", () => {
  const { name, short_name: short } = JSON.parse(read("images/site.webmanifest"));

  expect([name, short]).toEqual(["Airscript Site", "Airscript Site"]);
});

test("the footer names the version of the site", () => {
  const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

  expect(read("index.html")).toContain(`/releases/tag/v${version}"`);
});

test("links that leave the site open in a new tab, and say so", () => {
  for (const page of pages) {
    const links = [...read(page).matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag);

    for (const link of links) {
      const leaves = /href="https?:/.test(link);

      expect(/target="_blank"/.test(link), `${page} has ${link}`).toBe(leaves);

      if (leaves) {
        expect(link, page).toMatch(/rel="[^"]*\bnoopener\b/);
        expect(link, page).toContain('aria-describedby="away"');
        expect(read(page), page).toContain('id="away"');
      }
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

test("a shared link shows a title, a text, and a picture of the size it promises", () => {
  for (const page of pages) {
    const html = read(page);

    const tag = (name: string) => {
      return html.match(new RegExp(`<meta property="og:${name}" content="([^"]+)"`))?.[1] ?? "";
    };

    expect(html, page).toContain('prefix="og: https://ogp.me/ns#"');

    for (const name of ["title", "type", "description", "site_name", "locale", "image:alt"]) {
      expect(tag(name), `${page} og:${name}`).not.toBe("");
    }

    expect(tag("url"), page).toMatch(/^https:\/\/www\.airscript\.it\//);
    expect(tag("image"), page).toMatch(/^https:\/\/www\.airscript\.it\//);

    const picture = readFileSync(`dist${new URL(tag("image")).pathname}`);

    expect(tag("image:type"), page).toBe("image/png");
    expect(picture.subarray(1, 4).toString(), page).toBe("PNG");
    expect(String(picture.readUInt32BE(16)), page).toBe(tag("image:width"));
    expect(String(picture.readUInt32BE(20)), page).toBe(tag("image:height"));
  }
});

test("search engines and assistants find every page, and who this is", () => {
  expect(read("robots.txt")).toContain("Sitemap: https://www.airscript.it/sitemap-index.xml");

  for (const path of ["", "about/", "story/", "game/", "terminal/"]) {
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
    "about/index.html": ["Airscript | About", "about"],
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

describe.runIf(IS_OFFLINE)("what is saved in a browser", () => {
  const fileOf = (path: string) => `${path.slice(1)}${path.endsWith("/") ? "index.html" : ""}`;

  const savedFiles = () =>
    JSON.parse(read("sw.js").match(/^const FILES = (.+);$/m)![1]!) as string[];

  test("holds every page", () => {
    const built = pages.filter((page) => page !== "404.html").sort();
    const saved = savedFiles().filter((path) => path.endsWith("/"));

    expect(saved.map(fileOf).sort()).toEqual(built);
  });

  test("holds everything that these pages load", () => {
    const saved = savedFiles();

    for (const page of saved.filter((path) => path.endsWith("/"))) {
      const html = read(fileOf(page));

      const loaded = [
        ...html.matchAll(/\/_astro\/[\w./-]+/g),
        ...html.matchAll(/(?<=src="|url\(["']?)\/[^"')]+/g),
      ];

      for (const [file] of loaded) expect(saved, page).toContain(file);
    }
  });

  test("stays small", () => {
    const sizes = savedFiles().map((path) => gzipSync(readFileSync(`dist/${fileOf(path)}`)).length);

    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(400 * 1024);
  });
});
