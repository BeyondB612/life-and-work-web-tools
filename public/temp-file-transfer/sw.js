const CACHE_PREFIX = 'temp-file-transfer-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v4`;
const SHELL_URL = '/temp-file-transfer/';
const APP_SHELL_ASSETS = [
  '/temp-file-transfer/manifest.webmanifest',
  '/temp-file-transfer/icons/apple-touch-icon.png',
  '/temp-file-transfer/icons/icon-192.png',
  '/temp-file-transfer/icons/icon-512.png',
];
const HASHED_ASSET_RE = /(?:^|[-.])[0-9a-f]{12,}(?:[-.][a-z0-9]+)*\.[a-z0-9]+$/i;
const NEXT_STATIC_PATH_RE = /\/_next\/static\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]+/g;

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

function extractHashedNextAssets(html) {
  const assets = new Set();
  const matches = html.match(NEXT_STATIC_PATH_RE) || [];
  for (const rawPath of matches) {
    const cleaned = rawPath.replace(/[\\"')]+$/, '');
    try {
      const parsed = new URL(cleaned, self.location.origin);
      if (parsed.origin === self.location.origin && isHashedNextAsset(parsed.pathname)) {
        assets.add(parsed.pathname);
      }
    } catch {
      // Ignore malformed path fragments inside inline scripts
    }
  }
  return Array.from(assets);
}

async function cacheShellAtomically(cache, response) {
  const responseCopy = typeof response.clone === 'function' ? response.clone() : response;
  let allAssetsCached = true;

  if (typeof response.clone === 'function') {
    const textClone = response.clone();
    if (typeof textClone.text === 'function') {
      try {
        const html = await textClone.text();
        const assetPaths = extractHashedNextAssets(html);
        const results = await Promise.all(
          assetPaths.map(async (assetPath) => {
            const existing = await cache.match(assetPath);
            if (existing) return true;
            try {
              const assetResponse = await fetch(assetPath);
              if (assetResponse && assetResponse.ok) {
                await cache.put(assetPath, assetResponse);
                return true;
              }
              return false;
            } catch {
              return false;
            }
          })
        );
        allAssetsCached = results.every(Boolean);
      } catch {
        allAssetsCached = false;
      }
    }
  }

  // Only overwrite an existing cached shell once every referenced chunk is cached locally
  const hasExistingShell = Boolean(await cache.match(SHELL_URL));
  if (allAssetsCached || !hasExistingShell) {
    await cache.put(SHELL_URL, responseCopy);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(APP_SHELL_ASSETS).catch(() => {});
        try {
          const shellResponse = await fetch(SHELL_URL);
          if (shellResponse && shellResponse.ok) {
            await cacheShellAtomically(cache, shellResponse);
          }
        } catch {
          // Ignore offline install failures; runtime fetches will populate cache
        }
      })
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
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
  if (request.mode === 'navigate' && !url.pathname.startsWith(SHELL_URL)) return;

  // Stale-while-revalidate for File Transfer HTML navigations so cold PWA launches paint
  // immediately from local cache instead of blocking on a network round-trip.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = (await cache.match(request)) || (await cache.match(SHELL_URL));
        const networkUpdate = fetch(request).then(async (response) => {
          if (response && response.ok) {
            await cacheShellAtomically(cache, response);
          }
          return response;
        });

        if (cached) {
          const bgUpdate = networkUpdate.catch(() => {});
          if (typeof event.waitUntil === 'function') {
            event.waitUntil(bgUpdate);
          }
          return cached;
        }

        return networkUpdate.catch(() =>
          typeof Response !== 'undefined' ? Response.error() : undefined
        );
      })
    );
    return;
  }

  // Cache-first for immutable content-hashed production Next.js JS/CSS chunks
  if (isHashedNextAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;

        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const copy = typeof response.clone === 'function' ? response.clone() : response;
            cache.put(request, copy).catch(() => {});
          }
          return response;
        } catch {
          return typeof Response !== 'undefined' ? Response.error() : undefined;
        }
      })
    );
    return;
  }

  // Stale-while-revalidate for icons, splash screens, and manifest
  if (
    url.pathname.startsWith('/temp-file-transfer/icons/') ||
    url.pathname.startsWith('/temp-file-transfer/splash/') ||
    url.pathname === '/temp-file-transfer/manifest.webmanifest'
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetched = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = typeof response.clone === 'function' ? response.clone() : response;
              cache.put(request, copy).catch(() => {});
            }
            return response;
          })
          .catch(() => cached || (typeof Response !== 'undefined' ? Response.error() : undefined));

        if (cached) {
          if (typeof event.waitUntil === 'function') {
            event.waitUntil(fetched.catch(() => {}));
          }
          return cached;
        }
        return fetched;
      })
    );
  }
});
