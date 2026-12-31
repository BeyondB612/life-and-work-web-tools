import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { fileTransferManifest } from '../src/lib/file-transfer-manifest.ts';
import {
  FILE_TRANSFER_APPLE_STARTUP_IMAGES,
  FILE_TRANSFER_APPLE_TOUCH_ICON_URL,
  FILE_TRANSFER_SPLASH_SPECS,
  withFileTransferIosPwaMetadata,
} from '../src/lib/file-transfer-splash.ts';
import { getSiteUrl, safeJsonLd, toAbsoluteUrl, toHtmlId } from '../src/lib/site.ts';
import { TOOL_CATEGORIES, tools } from '../src/lib/tools.ts';

test('File Transfer has a distinct, tool-scoped install identity', () => {
  const app = fileTransferManifest();
  assert.equal(app.name, 'File Transfer');
  assert.equal(app.id, '/temp-file-transfer/');
  assert.equal(app.start_url, '/temp-file-transfer/');
  assert.equal(app.scope, '/temp-file-transfer/');
  assert.ok(app.icons.every((icon) => icon.src.startsWith('/temp-file-transfer/')));
});

test('All 11 tools have unique slugs, icons, and isolated scoped service workers', async () => {
  assert.equal(tools.length, 11);
  const slugs = new Set(tools.map((t) => t.slug));
  assert.equal(slugs.size, 11);

  for (const tool of tools) {
    assert.equal(tool.href, `/${tool.slug}/`);

    // Verify all 4 icon files exist on disk
    for (const iconFile of ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
      await access(new URL(`../public/${tool.slug}/icons/${iconFile}`, import.meta.url));
    }

    // Verify scoped SW executes cleanly, only deletes its own cache prefix, and ignores other tools
    const listeners = {};
    const deleted = [];
    const context = {
      self: {
        location: { origin: 'https://example.com' },
        addEventListener: (name, handler) => {
          listeners[name] = handler;
        },
        clients: { claim() {} },
      },
      caches: {
        keys: async () => [
          `${tool.slug}-shell-v0`,
          `${tool.slug}-shell-v1`,
          `${tool.slug}-shell-v2`,
          'other-tool-shell-v1',
        ],
        delete: async (key) => {
          deleted.push(key);
        },
      },
      URL,
    };
    const swCode = await readFile(new URL(`../public/${tool.slug}/sw.js`, import.meta.url), 'utf8');
    vm.runInNewContext(swCode, context);

    let activation;
    listeners.activate({
      waitUntil: (promise) => {
        activation = promise;
      },
    });
    await activation;
    assert.ok(!deleted.includes('other-tool-shell-v1'), `${tool.slug} SW must not delete other tool caches`);
    assert.ok(deleted.includes(`${tool.slug}-shell-v0`), `${tool.slug} SW should clean old caches for its own prefix`);

    let intercepted = false;
    listeners.fetch({
      request: { method: 'GET', mode: 'navigate', url: 'https://example.com/another-unrelated-tool/' },
      respondWith: () => {
        intercepted = true;
      },
    });
    assert.equal(intercepted, false, `${tool.slug} SW must not intercept navigations outside its scope`);

    // Unhashed Next.js dev chunks must never be served from SW cache
    for (const devUrl of [
      `https://example.com/_next/static/chunks/app/${tool.slug}/layout.js`,
      'https://example.com/_next/static/chunks/webpack.js?v=123',
      'https://example.com/_next/static/css/app/layout.css',
      'https://example.com/_next/static/development/_buildManifest.js',
      'https://example.com/_next/static/webpack/1234567890abcdef.webpack.hot-update.js',
    ]) {
      let interceptedDev = false;
      listeners.fetch({
        request: { method: 'GET', mode: 'no-cors', url: devUrl },
        respondWith: () => {
          interceptedDev = true;
        },
      });
      assert.equal(interceptedDev, false, `${tool.slug} SW must not intercept dev asset ${devUrl}`);
    }

    // Content-hashed production Next.js assets remain cached for offline PWA support
    context.caches.open = async () => ({
      match: async () => ({ ok: true }),
      put: async () => {},
    });
    context.fetch = async () => ({ ok: true, clone: () => ({}) });
    for (const prodUrl of [
      `https://example.com/_next/static/chunks/app/${tool.slug}/layout-83c6a63e32eb3870.js`,
      'https://example.com/_next/static/css/27fc157d2697c283.css',
    ]) {
      let interceptedProd = false;
      listeners.fetch({
        request: { method: 'GET', mode: 'no-cors', url: prodUrl },
        respondWith: (promise) => {
          interceptedProd = true;
          void promise;
        },
      });
      assert.equal(interceptedProd, true, `${tool.slug} SW should cache hashed prod asset ${prodUrl}`);
    }
  }
});

test('Site URL resolves env vars and validated proxy headers without hardcoding domains', () => {
  const prevPublic = process.env.NEXT_PUBLIC_SITE_URL;
  const prevSite = process.env.SITE_URL;
  const makeHeaders = (entries) => ({
    get(name) {
      return entries[name.toLowerCase()] ?? null;
    },
  });

  try {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.SITE_URL;
    assert.equal(getSiteUrl(), 'http://localhost:3000');

    // Auto-detects reverse-proxy headers when env vars are unset
    assert.equal(
      getSiteUrl(
        makeHeaders({
          'x-forwarded-host': 'tools.example.org, internal-proxy',
          'x-forwarded-proto': 'https, http',
        })
      ),
      'https://tools.example.org'
    );
    assert.equal(
      getSiteUrl(makeHeaders({ host: 'localhost:3000' })),
      'http://localhost:3000'
    );
    // Rejects unsafe/malformed host headers
    assert.equal(
      getSiteUrl(makeHeaders({ host: 'evil.example/path?x=1' })),
      'http://localhost:3000'
    );
    assert.equal(
      getSiteUrl(makeHeaders({ host: 'user@evil.example' })),
      'http://localhost:3000'
    );

    // NEXT_PUBLIC_SITE_URL overrides headers
    process.env.NEXT_PUBLIC_SITE_URL = 'https://tools.example.org/';
    assert.equal(
      getSiteUrl(makeHeaders({ host: 'other.example.net' })),
      'https://tools.example.org'
    );
    assert.equal(toAbsoluteUrl('/base64/'), 'https://tools.example.org/base64/');

    // SITE_URL takes precedence over NEXT_PUBLIC_SITE_URL
    process.env.SITE_URL = 'https://canonical.example.com/subpath';
    assert.equal(getSiteUrl(), 'https://canonical.example.com');
    assert.equal(
      toAbsoluteUrl('/base64/', 'https://override.example.net'),
      'https://override.example.net/base64/'
    );
  } finally {
    if (prevPublic === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevPublic;
    if (prevSite === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = prevSite;
  }
});

test('SEO metadata constraints, HTML IDs, and JSON-LD escaping are valid across all tools', () => {
  for (const category of TOOL_CATEGORIES) {
    const id = toHtmlId('cat', category);
    assert.match(id, /^cat-[a-z0-9-]+$/);
  }

  assert.equal(safeJsonLd({ text: '</script><img src=x>' }), '{"text":"\\u003c/script>\\u003cimg src=x>"}');

  for (const tool of tools) {
    assert.ok(tool.title.length >= 30 && tool.title.length <= 60, `${tool.slug} title length ${tool.title.length} out of SEO range`);
    assert.ok(
      tool.description.length >= 120 && tool.description.length <= 160,
      `${tool.slug} description length ${tool.description.length} out of SEO range`
    );
    assert.ok(tool.faqs.length >= 2, `${tool.slug} should include helpful FAQs`);
    assert.ok(!/transfter/i.test(`${tool.name} ${tool.title} ${tool.description}`), `${tool.slug} contains Transfter typo`);
  }
});

test('File Transfer iOS PWA metadata and splash screen PNGs match exact device pixel sizes', async () => {
  const metadata = withFileTransferIosPwaMetadata({ title: 'File Transfer' }, 'File Transfer');
  assert.equal(metadata.other?.['apple-mobile-web-app-capable'], 'yes');
  assert.equal(metadata.appleWebApp?.capable, true);
  assert.equal(metadata.appleWebApp?.statusBarStyle, 'black-translucent');
  assert.equal(metadata.appleWebApp?.title, 'File Transfer');
  assert.equal(metadata.appleWebApp?.startupImage?.length, FILE_TRANSFER_SPLASH_SPECS.length);
  assert.equal(FILE_TRANSFER_APPLE_STARTUP_IMAGES.length, FILE_TRANSFER_SPLASH_SPECS.length);
  assert.equal(metadata.icons?.apple?.[0]?.url, FILE_TRANSFER_APPLE_TOUCH_ICON_URL);

  // Verify opaque 180x180 apple-touch-icon.png
  const touchIconBuf = await readFile(
    new URL('../public/temp-file-transfer/icons/apple-touch-icon.png', import.meta.url)
  );
  assert.equal(touchIconBuf.readUInt32BE(16), 180);
  assert.equal(touchIconBuf.readUInt32BE(20), 180);
  assert.equal(touchIconBuf[25], 2, 'apple-touch-icon.png should be opaque RGB (colorType 2)');

  const seenFiles = new Set();
  for (const spec of FILE_TRANSFER_SPLASH_SPECS) {
    assert.ok(!seenFiles.has(spec.fileName), `Duplicate splash filename ${spec.fileName}`);
    seenFiles.add(spec.fileName);
    assert.match(
      spec.media,
      new RegExp(
        `device-width: ${spec.width}px.*device-height: ${spec.height}px.*-webkit-device-pixel-ratio: ${spec.dpr}.*orientation: ${spec.orientation}`
      )
    );

    const pngBuf = await readFile(
      new URL(`../public/temp-file-transfer/splash/${spec.fileName}`, import.meta.url)
    );
    assert.equal(pngBuf.readUInt32BE(16), spec.pixelWidth, `${spec.fileName} width mismatch`);
    assert.equal(pngBuf.readUInt32BE(20), spec.pixelHeight, `${spec.fileName} height mismatch`);
    assert.equal(pngBuf[25], 2, `${spec.fileName} should be opaque RGB (colorType 2)`);
  }
});

test('File Transfer SW serves cached shell immediately, caches hashed chunks cache-first, and updates atomically', async () => {
  const listeners = {};
  const store = new Map();
  const makeResponse = (body, ok = true) => ({
    ok,
    body,
    clone: () => makeResponse(body, ok),
    text: async () => body,
  });

  const cachedShell = makeResponse('<html>old-shell</html>');
  const cachedChunk = makeResponse('console.log("cached")');
  store.set('/temp-file-transfer/', cachedShell);
  store.set('/_next/static/chunks/app/temp-file-transfer/page-1234567890abcdef.js', cachedChunk);

  const keyFor = (req) => {
    const raw = typeof req === 'string' ? req : req.url;
    return raw.startsWith('http') ? new URL(raw).pathname + new URL(raw).search : raw;
  };

  let fetchCalls = [];
  let resolveSlowNav;
  const slowNavPromise = new Promise((resolve) => {
    resolveSlowNav = resolve;
  });

  const context = {
    self: {
      location: { origin: 'https://example.com' },
      addEventListener: (name, handler) => {
        listeners[name] = handler;
      },
      skipWaiting() {},
      clients: { claim() {} },
    },
    caches: {
      open: async () => ({
        match: async (req) => store.get(keyFor(req)),
        put: async (req, res) => {
          store.set(keyFor(req), res);
        },
        addAll: async () => {},
      }),
    },
    fetch: (req) => {
      const k = keyFor(req);
      fetchCalls.push(k);
      if (k.startsWith('/temp-file-transfer/')) return slowNavPromise;
      if (k === '/_next/static/chunks/new-abcdef1234567890.js') {
        return Promise.resolve(makeResponse('console.log("new")'));
      }
      if (k === '/_next/static/chunks/broken-abcdef1234567890.js') {
        return Promise.resolve(makeResponse('', false));
      }
      return Promise.resolve(makeResponse('ok'));
    },
    URL,
  };

  const swCode = await readFile(
    new URL('../public/temp-file-transfer/sw.js', import.meta.url),
    'utf8'
  );
  vm.runInNewContext(swCode, context);

  // 1. Navigation with ?join= query returns cached shell immediately without waiting for network
  let navResponsePromise;
  let bgWaitPromise;
  listeners.fetch({
    request: {
      method: 'GET',
      mode: 'navigate',
      url: 'https://example.com/temp-file-transfer/?join=AbC123',
    },
    respondWith: (p) => {
      navResponsePromise = p;
    },
    waitUntil: (p) => {
      bgWaitPromise = p;
    },
  });

  const immediateRes = await navResponsePromise;
  assert.equal(immediateRes.body, '<html>old-shell</html>');

  // Complete background nav with fresh HTML referencing a new hashed chunk -> atomic update succeeds
  resolveSlowNav(
    makeResponse(
      '<html><script src="/_next/static/chunks/new-abcdef1234567890.js"></script></html>'
    )
  );
  await bgWaitPromise;
  assert.equal(store.get('/temp-file-transfer/').body.includes('new-abcdef1234567890.js'), true);
  assert.equal(store.has('/_next/static/chunks/new-abcdef1234567890.js'), true);

  // 2. Cache-first for already-cached hashed asset does not trigger redundant network fetch
  fetchCalls = [];
  let chunkPromise;
  listeners.fetch({
    request: {
      method: 'GET',
      mode: 'no-cors',
      url: 'https://example.com/_next/static/chunks/app/temp-file-transfer/page-1234567890abcdef.js',
    },
    respondWith: (p) => {
      chunkPromise = p;
    },
  });
  const chunkRes = await chunkPromise;
  assert.equal(chunkRes, cachedChunk);
  assert.equal(fetchCalls.length, 0);

  // 3. Atomic protection: if a referenced chunk fails to fetch, existing shell is preserved
  const shellBeforeFailure = store.get('/temp-file-transfer/');
  context.fetch = (req) => {
    const k = keyFor(req);
    if (k.startsWith('/temp-file-transfer/')) {
      return Promise.resolve(
        makeResponse(
          '<html><script src="/_next/static/chunks/broken-abcdef1234567890.js"></script></html>'
        )
      );
    }
    return Promise.resolve(makeResponse('', false));
  };
  let bgFailPromise;
  listeners.fetch({
    request: {
      method: 'GET',
      mode: 'navigate',
      url: 'https://example.com/temp-file-transfer/',
    },
    respondWith: () => {},
    waitUntil: (p) => {
      bgFailPromise = p;
    },
  });
  await bgFailPromise;
  assert.equal(store.get('/temp-file-transfer/'), shellBeforeFailure);
});
