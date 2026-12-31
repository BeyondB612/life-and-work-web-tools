const CACHE_PREFIX = 'javascript-beautifier-shell-';
const CACHE_NAME = CACHE_PREFIX + 'v2';
const APP_SHELL = ['/javascript-beautifier/', '/javascript-beautifier/manifest.webmanifest', '/javascript-beautifier/icons/icon-192.png', '/javascript-beautifier/icons/icon-512.png'];
const HASHED_ASSET_RE = /(?:^|[-.])[0-9a-f]{12,}(?:[-.][a-z0-9]+)*\.[a-z0-9]+$/i;

function isHashedNextAsset(pathname) {
  if (
    !pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/_next/static/development/') ||
    pathname.startsWith('/_next/static/webpack/') ||
    pathname.includes('.hot-update.')
  ) {
    return false;
  }
  const fileName = pathname.slice(pathname.lastIndexOf('/') + 1);
  return HASHED_ASSET_RE.test(fileName);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate' && !url.pathname.startsWith('/javascript-beautifier/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.open(CACHE_NAME).then(async (cache) =>
          (await cache.match(request)) || cache.match('/javascript-beautifier/')
        ))
    );
    return;
  }

  if (
    isHashedNextAsset(url.pathname) ||
    url.pathname.startsWith('/javascript-beautifier/icons/') ||
    url.pathname === '/javascript-beautifier/manifest.webmanifest'
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetched = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => cached || Response.error());
        return cached || fetched;
      })
    );
  }
});