import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { fileTransferManifest } from '../src/lib/file-transfer-manifest.ts';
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
