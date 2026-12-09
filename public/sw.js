const VERSION = '2026-12-09-1';
const SHELL = `apicenter-shell-${VERSION}`;
const MEDIA = `apicenter-media-${VERSION}`;

const CACHEABLE = /\.(?:js|css|woff2?|ttf|png|jpe?g|webp|avif|svg|ico)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(['/']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const stale = keys.filter((key) => !key.endsWith(VERSION));
      await Promise.all(stale.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    cache.put(request, response.clone());
  }
  return response;
}

async function shellNavigation(request, url) {
  const cache = await caches.open(SHELL);
  try {
    const response = await fetch(request);
    if (response.ok && url.pathname === '/' && !url.search) {
      cache.put('/', response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (url.pathname === '/' && !url.search) {
      const shell = await cache.match('/');
      if (shell) return shell;
    }
    throw new Error('offline');
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    if (url.search) return;
    event.respondWith(shellNavigation(request, url));
    return;
  }

  if (url.pathname.startsWith('/assets/pdf/')) {
    if (!CACHEABLE.test(url.pathname)) return;
    event.respondWith(cacheFirst(request, MEDIA));
    return;
  }

  if (url.pathname.startsWith('/assets/') && CACHEABLE.test(url.pathname)) {
    event.respondWith(cacheFirst(request, SHELL));
  }
});
