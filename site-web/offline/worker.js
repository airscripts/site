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
  else if (pathname.startsWith("/_astro/")) event.respondWith(answerFixed(request, pathname));
  else if (FILES.includes(pathname)) event.respondWith(answerFile(request, pathname));
});

/** All files or none, so that pages never meet the files of another version. */
async function save() {
  const cache = await caches.open(CACHE);

  await cache.addAll(
    // A file with a hash in its name never changes. Anything else is asked for anew.
    FILES.map((path) =>
      path.startsWith("/_astro/") ? path : new Request(path, { cache: "no-cache" }),
    ),
  );
}

async function clearOld() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);

  await Promise.all(old.map((name) => caches.delete(name)));
}

async function savedAt(path) {
  const cache = await caches.open(CACHE);

  return cache.match(path);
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
