import assert from 'node:assert/strict';
import test from 'node:test';

test('development and production builds use separate output directories', async () => {
  const original = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'development';
    const development = (await import('../next.config.ts?development')).default;
    process.env.NODE_ENV = 'production';
    const production = (await import('../next.config.ts?production')).default;

    assert.notEqual(development.distDir, production.distDir);
  } finally {
    if (original === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = original;
  }
});

test('legacy /text-transfter route permanently redirects to /temp-file-transfer/ and SEO headers are configured', async () => {
  const config = (await import('../next.config.ts?seo')).default;
  const redirects = await config.redirects();
  assert.ok(
    redirects.some(
      (rule) =>
        rule.source === '/text-transfter/' &&
        rule.destination === '/temp-file-transfer/' &&
        rule.permanent === true
    )
  );

  const headers = await config.headers();
  const globalHeaders = headers.find((entry) => entry.source === '/(.*)')?.headers ?? [];
  assert.ok(globalHeaders.some((h) => h.key === 'X-Content-Type-Options' && h.value === 'nosniff'));
  assert.ok(globalHeaders.some((h) => h.key === 'Referrer-Policy'));
});
