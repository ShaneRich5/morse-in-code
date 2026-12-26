// The first visit stores the whole site, so that every page opens offline.
// `build-service-worker.mjs` fills in the two lines below.
const VERSION = '{{version}}';
/** Each file in this release, with the SHA-256 of its contents. */
const FILES = { '{{files}}': '' };

// Every project on this github.io address shares one set of caches.
const PREFIX = 'morse-in-code-';
const CACHE = PREFIX + VERSION;

const AT_ONCE = 6;
/** How long to wait for the network before opening the stored page instead. */
const PATIENCE = 3000;

// Next names these by their contents, so any copy with the right name is right.
const isNamedByContents = (path) => path.includes('_next/static/');

/**
 * Right after a deploy, GitHub's servers can still hand out the last release's
 * pages. Storing one would leave this phone with a page whose scripts are gone,
 * so ask past their cache, and refuse anything that isn't the file we expect.
 */
const download = (url, sha) =>
  fetch(`${url}?v=${encodeURIComponent(sha.slice(0, 12))}`, {
    cache: 'no-store',
    integrity: `sha256-${sha}`,
  });

const store = async () => {
  const cache = await caches.open(CACHE);
  const waiting = Object.entries(FILES);
  const work = async () => {
    for (let next = waiting.pop(); next; next = waiting.pop()) {
      const [file, sha] = next;
      const url = new URL(file, self.registration.scope).href;
      // Already here if an earlier try was cut off part-way.
      if (await cache.match(url)) continue;
      const kept = isNamedByContents(file) && (await caches.match(url));
      const response =
        kept || (await download(url, sha).catch(() => download(url, sha)));
      if (!response.ok) throw new Error(`${response.status} for ${url}`);
      await cache.put(url, response);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  await self.skipWaiting();
};

/**
 * Reloads any open page that never came to life, which is how a phone stuck on
 * a bad copy gets out of it. A working page answers, and is left alone.
 */
const revive = async () => {
  const pages = await self.clients.matchAll({ type: 'window' });
  await Promise.all(
    pages.map(async (page) => {
      const alive = await new Promise((resolve) => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = () => resolve(true);
        setTimeout(() => resolve(false), PATIENCE);
        page.postMessage('alive?', [port2]);
      });
      if (!alive) await page.navigate(page.url).catch(() => {});
    }),
  );
};

const takeOver = async () => {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
      .map((name) => caches.delete(name)),
  );
  await self.clients.claim();
  // Not awaited: a page can't reload until this worker has finished starting,
  // so waiting for one here would leave both stuck.
  void revive();
};

const fromStore = async (request) => {
  const url = new URL(request.url);
  // Next adds ?_rsc= when it loads a page's data ahead of a click.
  url.search = '';
  const cache = await caches.open(CACHE);
  const stored = await cache.match(url.href);
  // Next checks a page exists with HEAD before moving to it.
  return stored && request.method === 'HEAD'
    ? new Response(null, { status: 200, headers: stored.headers })
    : stored;
};

/** Asks for a page by release, so GitHub's cache can't answer with an older one. */
const fromNetwork = (request) => {
  const url = new URL(request.url);
  if (url.searchParams.has('fresh')) return fetch(request);
  url.search = `?v=${VERSION}`;
  return fetch(url.href, { method: request.method });
};

const answer = async (request) => {
  const stored = await fromStore(request);
  if (!stored) return fetch(request);
  if (isNamedByContents(request.url)) return stored;
  // Pages come from the network when it's there, so a new release shows up
  // straight away and a bad copy can't hold anyone back.
  return Promise.race([
    fromNetwork(request).then(
      (response) => (response.ok ? response : stored),
      () => stored,
    ),
    new Promise((resolve) => setTimeout(() => resolve(stored), PATIENCE)),
  ]);
};

self.addEventListener('install', (event) => event.waitUntil(store()));
self.addEventListener('activate', (event) => event.waitUntil(takeOver()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  if (!request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request));
});
