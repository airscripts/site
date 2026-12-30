import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";

const read = (path: string) => readFileSync(`dist/${path}`, "utf8");

const pages = readdirSync("dist", { recursive: true, encoding: "utf8" }).filter((path) => {
  return path.endsWith(".html");
});

test("keeps the addresses that the old site had", () => {
  expect(read("_redirects")).toContain("/about/ /story/ 301");
  expect(existsSync("dist/images/avatar.webp")).toBe(true);
  expect(existsSync("dist/images/logo-open-graph.png")).toBe(true);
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
