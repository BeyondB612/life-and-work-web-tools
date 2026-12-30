import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import http from 'node:http';
import test from 'node:test';
import WebSocket, { WebSocketServer } from 'ws';
import { RoomManager } from '../server/room-manager.mjs';
import {
  decryptFileChunk,
  decryptJsonMessage,
  encryptFileChunk,
  encryptJsonMessage,
  generateIdentityKeyPair,
  generateRoomKey,
  unwrapRoomKey,
  wrapRoomKey,
} from '../src/lib/crypto.ts';
import { decodeChunkFrame, encodeChunkFrame } from '../src/lib/protocol.ts';

function connectClient(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const jsonQueue = [];
    const binQueue = [];
    const jsonWaiters = [];
    const binWaiters = [];

    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
        const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
        if (binWaiters.length > 0) binWaiters.shift()(ab);
        else binQueue.push(ab);
      } else {
        const parsed = JSON.parse(data.toString('utf8'));
        if (jsonWaiters.length > 0) jsonWaiters.shift()(parsed);
        else jsonQueue.push(parsed);
      }
    });

    ws.once('open', () => {
      resolve({
        ws,
        sendJson: (obj) => ws.send(JSON.stringify(obj)),
        sendBinary: (u8) => ws.send(u8, { binary: true }),
        nextJson: () =>
          jsonQueue.length > 0
            ? Promise.resolve(jsonQueue.shift())
            : new Promise((res) => jsonWaiters.push(res)),
        nextBinary: () =>
          binQueue.length > 0
            ? Promise.resolve(binQueue.shift())
            : new Promise((res) => binWaiters.push(res)),
        close: () => ws.close(),
      });
    });
    ws.once('error', reject);
  });
}

test('end-to-end encrypted WebSocket session: create, allow, text & multi-chunk binary file', async () => {
  const server = http.createServer();
  const wss = new WebSocketServer({ server, path: '/api/ws' });
  const mgr = new RoomManager();
  wss.on('connection', (ws) => mgr.handleConnection(ws));

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const wsUrl = `ws://127.0.0.1:${port}/api/ws`;

  const host = await connectClient(wsUrl);
  const joiner = await connectClient(wsUrl);

  try {
    const hostId = await generateIdentityKeyPair();
    const joinerId = await generateIdentityKeyPair();
    const hostRoomKey = await generateRoomKey();

    // Host creates space
    host.sendJson({
      type: 'create-room',
      deviceName: 'Desktop',
      publicKeyJwk: hostId.publicKeyJwk,
    });
    const created = await host.nextJson();
    assert.equal(created.type, 'room-created');
    const code = created.code;

    // Joiner requests join
    joiner.sendJson({
      type: 'join-room',
      code,
      deviceName: 'Mobile',
      publicKeyJwk: joinerId.publicKeyJwk,
    });
    const pending = await joiner.nextJson();
    assert.equal(pending.type, 'join-pending');
    const req = await host.nextJson();
    assert.equal(req.type, 'join-request');

    // Host wraps room key and clicks Allow
    const { wrappedRoomKey, iv } = await wrapRoomKey(
      hostRoomKey,
      hostId.keyPair.privateKey,
      req.peer.publicKeyJwk,
      code
    );
    host.sendJson({
      type: 'approve-peer',
      targetPeerId: req.peer.id,
      wrappedRoomKey,
      iv,
      keyVersion: 1,
    });

    const approved = await joiner.nextJson();
    assert.equal(approved.type, 'join-approved');
    const joinedNotif = await host.nextJson();
    assert.equal(joinedNotif.type, 'peer-joined');

    const joinerRoomKey = await unwrapRoomKey(
      approved.wrappedRoomKey,
      approved.iv,
      joinerId.keyPair.privateKey,
      approved.hostPublicKeyJwk,
      code
    );

    // Encrypted text transfer
    const textEnv = await encryptJsonMessage(hostRoomKey, code, 'txt-1', 1, {
      kind: 'text',
      text: 'Hello from encrypted space!',
      sentAt: Date.now(),
    });
    host.sendJson({ type: 'relay', payload: textEnv });
    const relayed = await joiner.nextJson();
    const decText = await decryptJsonMessage(joinerRoomKey, code, relayed.payload);
    assert.equal(decText.text, 'Hello from encrypted space!');

    // Encrypted multi-chunk binary file transfer
    const fileBytes = new Uint8Array(randomBytes(90 * 1024));
    const chunkSize = 32 * 1024;
    const totalChunks = Math.ceil(fileBytes.length / chunkSize);

    joiner.sendJson({
      type: 'file-request',
      toPeerId: created.peerId,
      transferId: 'tx-42',
      fileId: 'file-42',
    });
    const fileReq = await host.nextJson();
    assert.equal(fileReq.type, 'file-request');
    assert.equal(fileReq.fileId, 'file-42');

    const receivedChunks = [];
    for (let i = 0; i < totalChunks; i++) {
      const slice = fileBytes.subarray(i * chunkSize, Math.min((i + 1) * chunkSize, fileBytes.length));
      const enc = await encryptFileChunk(hostRoomKey, code, 'file-42', 'tx-42', i, 1, slice);
      const frame = encodeChunkFrame(
        { t: 'chunk', to: approved.peerId, tid: 'tx-42', fid: 'file-42', i, iv: enc.iv, kv: 1 },
        enc.ciphertext
      );
      host.sendBinary(frame);

      const ab = await joiner.nextBinary();
      const decoded = decodeChunkFrame(ab);
      assert.ok(decoded);
      assert.equal(decoded.header.from, created.peerId);
      const plain = await decryptFileChunk(
        joinerRoomKey,
        code,
        'file-42',
        'tx-42',
        decoded.header.i,
        decoded.header.kv,
        decoded.header.iv,
        decoded.ciphertext
      );
      receivedChunks.push(plain);
    }

    const reassembled = Buffer.concat(receivedChunks.map((c) => Buffer.from(c)));
    assert.deepEqual(new Uint8Array(reassembled), fileBytes);
  } finally {
    host.close();
    joiner.close();
    wss.close();
    server.close();
  }
});
