import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { fileTransferManifest } from '../src/lib/file-transfer-manifest.ts';

test('File Transfter has a distinct, tool-scoped install identity', () => {
  const app = fileTransferManifest();
  assert.equal(app.name, 'File Transfter');
  assert.equal(app.id, '/temp-file-transfer/');
  assert.equal(app.start_url, '/temp-file-transfer/');
  assert.equal(app.scope, '/temp-file-transfer/');
  assert.ok(app.icons.every((icon) => icon.src.startsWith('/temp-file-transfer/')));
});

test('File Transfter worker preserves other tools and does not intercept their navigations', async () => {
  const listeners = {};
  const deleted = [];
  const context = {
    self: {
      location: { origin: 'https://example.com' },
      addEventListener: (name, handler) => { listeners[name] = handler; },
      clients: { claim() {} },
    },
    caches: {
      keys: async () => ['temp-file-transfer-shell-v1', 'temp-file-transfer-shell-v2', 'other-tool-shell-v1'],
      delete: async (key) => { deleted.push(key); },
    },
    URL,
  };
  vm.runInNewContext(await readFile(new URL('../public/temp-file-transfer/sw.js', import.meta.url), 'utf8'), context);

  let activation;
  listeners.activate({ waitUntil: (promise) => { activation = promise; } });
  await activation;
  assert.deepEqual(deleted, ['temp-file-transfer-shell-v1']);

  let intercepted = false;
  listeners.fetch({
    request: { method: 'GET', mode: 'navigate', url: 'https://example.com/another-tool/' },
    respondWith: () => { intercepted = true; },
  });
  assert.equal(intercepted, false);
});
