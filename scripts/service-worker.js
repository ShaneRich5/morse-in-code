// The first visit stores the whole site, and every page opens from that copy
// from then on. `build-service-worker.mjs` fills in the two lines below.
const VERSION = '{{version}}';
const FILES = ['{{files}}'];

// Every project on this github.io address shares one set of caches.
const PREFIX = 'morse-in-code-';
const CACHE = PREFIX + VERSION;

const store = async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(
    FILES.map(async (file) => {
      const url = new URL(file, self.registration.scope).href;
      // Next names these by their contents, so an old copy is still right.
      const kept =
        file.startsWith('_next/static/') && (await caches.match(url));
      const response = kept || (await fetch(url, { cache: 'no-cache' }));
      if (!response.ok) throw new Error(`${response.status} for ${url}`);
      await cache.put(url, response);
    }),
  );
  await self.skipWaiting();
};

const tidy = async () => {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
      .map((name) => caches.delete(name)),
  );
  await self.clients.claim();
};

const answer = async (request, url) => {
  // Next adds ?_rsc= when it loads a page's data ahead of a click.
  url.search = '';
  const cache = await caches.open(CACHE);
  const stored = await cache.match(url.href);
  if (!stored) return fetch(request);
  // Next checks a page exists with HEAD before moving to it.
  return request.method === 'HEAD'
    ? new Response(null, { status: 200, headers: stored.headers })
    : stored;
};

self.addEventListener('install', (event) => event.waitUntil(store()));
self.addEventListener('activate', (event) => event.waitUntil(tidy()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  if (!url.href.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request, url));
});
