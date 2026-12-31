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

  // Ensure metadata tags are rendered directly in <head> for iOS Safari & normal browsers
  assert.ok(config.htmlLimitedBots instanceof RegExp);
  assert.equal(
    config.htmlLimitedBots.test(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1'
    ),
    true
  );

  const splashHeaders =
    headers.find((entry) => entry.source === '/temp-file-transfer/splash/:path*')?.headers ?? [];
  assert.ok(
    splashHeaders.some(
      (h) => h.key === 'Cache-Control' && h.value.includes('immutable') && h.value.includes('max-age=31536000')
    )
  );
});
