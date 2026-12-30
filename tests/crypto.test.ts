import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeSafetyCode,
  decryptFileChunk,
  decryptJsonMessage,
  encryptFileChunk,
  encryptJsonMessage,
  generateIdentityKeyPair,
  generateRoomKey,
  unwrapRoomKey,
  wrapRoomKey,
} from '../src/lib/crypto.ts';

test('ECDH + HKDF room key wrap/unwrap and matching safety code', async () => {
  const roomCode = 'aZ09Bx';
  const host = await generateIdentityKeyPair();
  const joiner = await generateIdentityKeyPair();
  const hostRoomKey = await generateRoomKey();

  const hostSafety = await computeSafetyCode(host.publicKeyJwk, joiner.publicKeyJwk, roomCode);
  const joinerSafety = await computeSafetyCode(host.publicKeyJwk, joiner.publicKeyJwk, roomCode);
  assert.match(hostSafety, /^[0-9A-F]{2}-[0-9A-F]{2}-[0-9A-F]{2}$/);
  assert.equal(hostSafety, joinerSafety);

  const wrapped = await wrapRoomKey(
    hostRoomKey,
    host.keyPair.privateKey,
    joiner.publicKeyJwk,
    roomCode
  );

  const peerRoomKey = await unwrapRoomKey(
    wrapped.wrappedRoomKey,
    wrapped.iv,
    joiner.keyPair.privateKey,
    host.publicKeyJwk,
    roomCode
  );

  // Wrong room code must fail unwrapping (AAD / HKDF salt mismatch)
  await assert.rejects(() =>
    unwrapRoomKey(
      wrapped.wrappedRoomKey,
      wrapped.iv,
      joiner.keyPair.privateKey,
      host.publicKeyJwk,
      'WRONG1'
    )
  );

  // Encrypt text payload on host, decrypt on approved peer
  const msg = { kind: 'text', text: 'Secret hello 🔒', sentAt: 1700000000000 };
  const envelope = await encryptJsonMessage(hostRoomKey, roomCode, 'msg-1', 1, msg);
  assert.ok(!envelope.ct.includes('Secret'));

  const decrypted = await decryptJsonMessage<typeof msg>(peerRoomKey, roomCode, envelope);
  assert.deepEqual(decrypted, msg);

  // Tampering with envelope ID must fail AAD authentication
  await assert.rejects(() =>
    decryptJsonMessage(peerRoomKey, roomCode, { ...envelope, id: 'msg-2' })
  );
});

test('AES-256-GCM file chunk encryption detects reordering or tampering', async () => {
  const roomCode = 'Xy78Kq';
  const roomKey = await generateRoomKey();
  const payload = crypto.getRandomValues(new Uint8Array(64 * 1024));

  const { iv, ciphertext } = await encryptFileChunk(
    roomKey,
    roomCode,
    'file-1',
    'tx-1',
    3,
    1,
    payload
  );

  const decrypted = await decryptFileChunk(
    roomKey,
    roomCode,
    'file-1',
    'tx-1',
    3,
    1,
    iv,
    ciphertext
  );
  assert.deepEqual(decrypted, payload);

  // Wrong chunk index must fail AAD check
  await assert.rejects(() =>
    decryptFileChunk(roomKey, roomCode, 'file-1', 'tx-1', 4, 1, iv, ciphertext)
  );

  // Single flipped bit in ciphertext must fail GCM tag verification
  const tampered = new Uint8Array(ciphertext);
  tampered[0] ^= 0xff;
  await assert.rejects(() =>
    decryptFileChunk(roomKey, roomCode, 'file-1', 'tx-1', 3, 1, iv, tampered)
  );
});
