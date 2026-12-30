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
