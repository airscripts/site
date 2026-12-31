import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/** Set this to false and release, and every browser forgets what it has saved. */
const IS_OFFLINE = true;

const PAGES = ["", "story/", "terminal/", "game/", "offline/"];

/** What the pages need beside the files with a hash in their name. */
const FILES = [
  "theme.js",
  "posts.json",
  "images/portrait.png",
  "images/favicon.svg",
  "images/favicon-96x96.png",
  "images/site.webmanifest",
];

const FOLDERS = ["_astro/", "cursors/"];

const read = (name: string) =>
  readFileSync(new URL(`../offline/${name}.js`, import.meta.url), "utf8");

/** The addresses of everything in DIST that works without a connection. */
function filesOf(dist: string): string[] {
  const inFolders = readdirSync(dist, { recursive: true, encoding: "utf8", withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ parentPath, name }) => `${parentPath}/${name}`.slice(dist.length).replace(/^\/+/, ""))
    .filter((path) => FOLDERS.some((folder) => path.startsWith(folder)))
    .sort();

  return [...PAGES, ...FILES, ...inFolders].map((path) => `/${path}`);
}

/** The worker for what was built in DIST. Its version changes with any of the files. */
function workerFor(dist: string): string {
  const worker = read("worker");
  const files = filesOf(dist);
  const hash = createHash("sha256").update(worker);

  for (const path of files) {
    hash
      .update(path)
      .update(readFileSync(`${dist}${path}${path.endsWith("/") ? "index.html" : ""}`));
  }

  const version = hash.digest("hex").slice(0, 12);

  return `const VERSION = ${JSON.stringify(version)};\nconst FILES = ${JSON.stringify(files)};\n\n${worker}`;
}

/** Writes the worker that lets the site work without a connection, once everything else is built. */
export const offline = (): AstroIntegration => ({
  name: "offline",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const dist = fileURLToPath(dir).replace(/\/$/, "");

      writeFileSync(`${dist}/sw.js`, IS_OFFLINE ? workerFor(dist) : read("retire"));
    },
  },
});
