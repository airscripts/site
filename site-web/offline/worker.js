// Runs in the browser beside the pages, and answers for them when there is no connection. The build
// puts two values before it: VERSION, and FILES, the addresses that work without a connection.
/* global VERSION, FILES */

const PREFIX = "airscript-";
const CACHE = PREFIX + VERSION;

/** How long a page or a file may take before the saved one is shown, in milliseconds. */
const PAGE_WAIT = 3000;
const FILE_WAIT = 1000;

self.addEventListener("install", (event) => {
  event.waitUntil(save());
});

// It takes over only when no page of the last version is open, so none of them loses its files.
self.addEventListener("activate", (event) => {
  event.waitUntil(clearOld());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);

  if (request.method !== "GET" || origin !== self.location.origin) return;

  if (request.mode === "navigate") event.respondWith(answerPage(request, pathname));
  else if (isFixed(pathname)) event.respondWith(answerFixed(request, pathname));
  else if (FILES.includes(pathname)) event.respondWith(answerFile(request, pathname));
});

/** All files or none, so that pages never meet the files of another version. */
async function save() {
  await dropWaiting();

  const cache = await caches.open(CACHE);

  try {
    await cache.addAll(
      // A file with a hash in its name never changes. Anything else is asked for anew.
      FILES.map((path) => (isFixed(path) ? path : new Request(path, { cache: "no-cache" }))),
    );

    await checkPages(cache);
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}

/** A release that arrives while this one is saved would leave pages whose files are missing. */
async function checkPages(cache) {
  for (const path of FILES.filter((path) => path.endsWith("/"))) {
    const page = await cache.match(path);
    const named = (await page.text()).match(/\/_astro\/[\w./-]+/g) ?? [];

    if (!named.every((file) => FILES.includes(file)))
      throw new Error(`${path} is of another version`);
  }
}

const isFixed = (path) => path.startsWith("/_astro/");

async function savedNames() {
  return (await caches.keys()).filter((name) => name.startsWith(PREFIX));
}

/** Versions that never took over, while a page stayed open for days. The oldest one is in use. */
async function dropWaiting() {
  const [, ...waiting] = await savedNames();

  await Promise.all(waiting.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
}

async function clearOld() {
  const old = (await savedNames()).filter((name) => name !== CACHE);

  await Promise.all(old.map((name) => caches.delete(name)));
}

/** What is saved for PATH. A browser whose storage is broken has nothing, and still gets the site. */
async function savedAt(path) {
  try {
    const cache = await caches.open(CACHE);

    return await cache.match(path);
  } catch {
    return undefined;
  }
}

/** Pages are asked for first, so that a new version always wins. */
async function answerPage(request, pathname) {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const saved = await savedAt(path);

  try {
    return await freshOr(request, saved, PAGE_WAIT);
  } catch {
    return (await savedAt("/offline/")) ?? Response.error();
  }
}

async function answerFile(request, pathname) {
  return freshOr(request, await savedAt(pathname), FILE_WAIT);
}

async function answerFixed(request, pathname) {
  return (await savedAt(pathname)) ?? fetch(request);
}

/** The answer of the network, or SAVED when that fails or takes longer than WAIT. */
async function freshOr(request, saved, wait) {
  const fresh = fetch(request);

  if (!saved) return fresh;

  const late = new Promise((done) => setTimeout(done, wait));

  try {
    const answer = await Promise.race([fresh, late]);

    return answer && answer.status < 500 ? answer : saved;
  } catch {
    return saved;
  } finally {
    // Nobody waits for it any more, so its failure is no error.
    fresh.catch(() => {});
  }
}
