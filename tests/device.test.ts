import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEVICE_ID_STORAGE_KEY,
  generateDeviceId,
  getOrCreateDeviceId,
  saveDeviceId,
} from '../src/lib/device.ts';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

test('generateDeviceId produces a 10-character lowercase hex ID', () => {
  const id = generateDeviceId();
  assert.match(id, /^[0-9a-f]{10}$/);
});

test('getOrCreateDeviceId persists and reuses the same 10-character ID in storage', () => {
  const storage = createMemoryStorage();
  const first = getOrCreateDeviceId(storage);
  assert.match(first, /^[0-9a-f]{10}$/);
  assert.equal(storage.getItem(DEVICE_ID_STORAGE_KEY), first);

  const second = getOrCreateDeviceId(storage);
  assert.equal(second, first);
});

test('saveDeviceId updates stored value only when non-empty', () => {
  const storage = createMemoryStorage();
  const initial = getOrCreateDeviceId(storage);
  saveDeviceId('   ', storage);
  assert.equal(storage.getItem(DEVICE_ID_STORAGE_KEY), initial);

  saveDeviceId('My Laptop', storage);
  assert.equal(getOrCreateDeviceId(storage), 'My Laptop');
});
