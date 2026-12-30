const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function isCryptoAvailable(): boolean {
  return typeof globalThis.crypto !== 'undefined' && Boolean(globalThis.crypto.subtle);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export interface IdentityKeys {
  keyPair: CryptoKeyPair;
  publicKeyJwk: JsonWebKey;
}

export async function generateIdentityKeyPair(): Promise<IdentityKeys> {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const exported = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const publicKeyJwk: JsonWebKey = {
    kty: exported.kty,
    crv: exported.crv,
    x: exported.x,
    y: exported.y,
    ext: true,
  };
  return { keyPair, publicKeyJwk };
}

export async function generateRoomKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // Host needs extractable=true to wrap for newly approved peers
    ['encrypt', 'decrypt']
  );
}

async function importPeerPublicKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true },
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
}

async function deriveWrappingKey(
  localPrivateKey: CryptoKey,
  remotePublicKeyJwk: JsonWebKey,
  roomCode: string
): Promise<CryptoKey> {
  const remotePub = await importPeerPublicKey(remotePublicKeyJwk);
  const sharedBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: remotePub },
    localPrivateKey,
    256
  );

  const hkdfBase = await crypto.subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: encoder.encode(`cipherdrop-e2ee-v1:${roomCode}`),
      info: encoder.encode('room-key-wrap'),
    },
    hkdfBase,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function wrapRoomKey(
  roomKey: CryptoKey,
  hostPrivateKey: CryptoKey,
  peerPublicKeyJwk: JsonWebKey,
  roomCode: string
): Promise<{ wrappedRoomKey: string; iv: string }> {
  const wrapKey = await deriveWrappingKey(hostPrivateKey, peerPublicKeyJwk, roomCode);
  const rawRoomKey = new Uint8Array(await crypto.subtle.exportKey('raw', roomKey));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = encoder.encode(`wrap:${roomCode}`);

  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: aad },
      wrapKey,
      rawRoomKey
    )
  );

  return {
    wrappedRoomKey: bytesToBase64(encrypted),
    iv: bytesToBase64(iv),
  };
}

export async function unwrapRoomKey(
  wrappedRoomKeyB64: string,
  ivB64: string,
  peerPrivateKey: CryptoKey,
  hostPublicKeyJwk: JsonWebKey,
  roomCode: string
): Promise<CryptoKey> {
  const wrapKey = await deriveWrappingKey(peerPrivateKey, hostPublicKeyJwk, roomCode);
  const iv = base64ToBytes(ivB64);
  const ciphertext = base64ToBytes(wrappedRoomKeyB64);
  const aad = encoder.encode(`wrap:${roomCode}`);

  const rawRoomKey = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: aad },
    wrapKey,
    toArrayBuffer(ciphertext)
  );

  return crypto.subtle.importKey(
    'raw',
    rawRoomKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Deterministic 6-hex verification fingerprint (e.g. "4A-F9-1C") computed
 * independently on both host and joiner so they can verify no MITM altered keys.
 */
export async function computeSafetyCode(
  hostPubJwk: JsonWebKey,
  peerPubJwk: JsonWebKey,
  roomCode: string
): Promise<string> {
  const material = `safety:${roomCode}:${hostPubJwk.x ?? ''}.${hostPubJwk.y ?? ''}:${peerPubJwk.x ?? ''}.${peerPubJwk.y ?? ''}`;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(material)));
  const hex = Array.from(digest.subarray(0, 3))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('-');
  return hex;
}

export interface EncryptedEnvelope {
  id: string;
  iv: string;
  ct: string;
  keyVersion: number;
}

export async function encryptJsonMessage(
  roomKey: CryptoKey,
  roomCode: string,
  msgId: string,
  keyVersion: number,
  data: unknown
): Promise<EncryptedEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = encoder.encode(JSON.stringify(data));
  const aad = encoder.encode(`msg:${roomCode}:${msgId}:${keyVersion}`);

  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, roomKey, plaintext)
  );

  return {
    id: msgId,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(ciphertext),
    keyVersion,
  };
}

export async function decryptJsonMessage<T>(
  roomKey: CryptoKey,
  roomCode: string,
  envelope: EncryptedEnvelope
): Promise<T> {
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ct);
  const keyVersion = envelope.keyVersion ?? 1;
  const aad = encoder.encode(`msg:${roomCode}:${envelope.id}:${keyVersion}`);

  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: aad },
    roomKey,
    toArrayBuffer(ciphertext)
  );

  return JSON.parse(decoder.decode(plainBuf)) as T;
}

export async function encryptFileChunk(
  roomKey: CryptoKey,
  roomCode: string,
  fileId: string,
  transferId: string,
  chunkIndex: number,
  keyVersion: number,
  plainBytes: Uint8Array
): Promise<{ iv: string; ciphertext: Uint8Array }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = encoder.encode(`chunk:${roomCode}:${fileId}:${transferId}:${chunkIndex}:${keyVersion}`);

  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: aad },
      roomKey,
      toArrayBuffer(plainBytes)
    )
  );

  return { iv: bytesToBase64(iv), ciphertext };
}

export async function decryptFileChunk(
  roomKey: CryptoKey,
  roomCode: string,
  fileId: string,
  transferId: string,
  chunkIndex: number,
  keyVersion: number,
  ivB64: string,
  ciphertext: Uint8Array
): Promise<Uint8Array> {
  const iv = base64ToBytes(ivB64);
  const aad = encoder.encode(`chunk:${roomCode}:${fileId}:${transferId}:${chunkIndex}:${keyVersion}`);

  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: aad },
    roomKey,
    toArrayBuffer(ciphertext)
  );

  return new Uint8Array(plainBuf);
}
