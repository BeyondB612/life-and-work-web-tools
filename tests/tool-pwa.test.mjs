import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { fileTransferManifest } from '../src/lib/file-transfer-manifest.ts';
import { getSiteUrl, toAbsoluteUrl } from '../src/lib/site.ts';
import { tools } from '../src/lib/tools.ts';

test('File Transfter has a distinct, tool-scoped install identity', () => {
  const app = fileTransferManifest();
  assert.equal(app.name, 'File Transfter');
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
  }
});

test('Site URL reads NEXT_PUBLIC_SITE_URL without hardcoding external domains', () => {
  const prev = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    assert.equal(getSiteUrl(), 'http://localhost:3000');
    process.env.NEXT_PUBLIC_SITE_URL = 'https://tools.example.org/';
    assert.equal(getSiteUrl(), 'https://tools.example.org');
    assert.equal(toAbsoluteUrl('/base64/'), 'https://tools.example.org/base64/');
  } finally {
    if (prev === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prev;
  }
});
