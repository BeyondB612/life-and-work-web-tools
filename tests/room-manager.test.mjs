import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateRoomCode,
  ROOM_CODE_REGEX,
  RoomManager,
} from '../server/room-manager.mjs';

function makeFakeSocket() {
  const sentJson = [];
  const sentBinary = [];
  return {
    readyState: 1,
    sentJson,
    sentBinary,
    send(data, opts) {
      if (opts?.binary || Buffer.isBuffer(data)) {
        sentBinary.push(Buffer.from(data));
      } else {
        sentJson.push(JSON.parse(String(data)));
      }
    },
    on() {},
  };
}

const FAKE_JWK = { kty: 'EC', crv: 'P-256', x: 'abc123', y: 'def456' };

test('generateRoomCode produces valid 6-character 0-9A-Za-z codes', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const code = generateRoomCode(seen);
    assert.match(code, ROOM_CODE_REGEX);
    assert.equal(code.length, 6);
    assert.ok(!seen.has(code));
    seen.add(code);
  }
});

test('room approval lifecycle: Allow, Deny, case-sensitive lookup, unauthorized block, host close', () => {
  const mgr = new RoomManager();
  const hostWs = makeFakeSocket();
  const deniedWs = makeFakeSocket();
  const allowedWs = makeFakeSocket();

  // 1. Host creates room
  mgr.handleMessage(
    hostWs,
    JSON.stringify({ type: 'create-room', deviceName: 'Host PC', publicKeyJwk: FAKE_JWK }),
    false
  );
  const created = hostWs.sentJson.at(-1);
  assert.equal(created.type, 'room-created');
  const code = created.code;
  assert.match(code, ROOM_CODE_REGEX);

  // 2. Case-sensitive check: flipping case of any letter should fail if code contains a letter
  const flipped = code
    .split('')
    .map((ch) =>
      ch >= 'a' && ch <= 'z'
        ? ch.toUpperCase()
        : ch >= 'A' && ch <= 'Z'
          ? ch.toLowerCase()
          : ch
    )
    .join('');
  if (flipped !== code) {
    mgr.handleMessage(
      deniedWs,
      JSON.stringify({ type: 'join-room', code: flipped, deviceName: 'Wrong Case', publicKeyJwk: FAKE_JWK }),
      false
    );
    assert.equal(deniedWs.sentJson.at(-1).code, 'ROOM_NOT_FOUND');
  }

  // 3. Peer 1 requests join -> pending -> cannot relay before approval
  mgr.handleMessage(
    deniedWs,
    JSON.stringify({ type: 'join-room', code, deviceName: 'Stranger Phone', publicKeyJwk: FAKE_JWK }),
    false
  );
  assert.equal(deniedWs.sentJson.at(-1).type, 'join-pending');
  const joinReq1 = hostWs.sentJson.at(-1);
  assert.equal(joinReq1.type, 'join-request');
  assert.equal(joinReq1.peer.deviceName, 'Stranger Phone');

  // Pending peer tries to send encrypted relay -> rejected
  mgr.handleMessage(
    deniedWs,
    JSON.stringify({ type: 'relay', payload: { id: 'x', iv: 'a', ct: 'b' } }),
    false
  );
  assert.equal(deniedWs.sentJson.at(-1).code, 'UNAUTHORIZED');

  // Host denies Peer 1
  mgr.handleMessage(
    hostWs,
    JSON.stringify({ type: 'deny-peer', targetPeerId: joinReq1.peer.id }),
    false
  );
  assert.equal(deniedWs.sentJson.at(-1).type, 'join-denied');

  // 4. Peer 2 requests join -> Host approves
  mgr.handleMessage(
    allowedWs,
    JSON.stringify({ type: 'join-room', code, deviceName: 'My Phone', publicKeyJwk: FAKE_JWK }),
    false
  );
  const joinReq2 = hostWs.sentJson.at(-1);
  assert.equal(joinReq2.type, 'join-request');

  mgr.handleMessage(
    hostWs,
    JSON.stringify({
      type: 'approve-peer',
      targetPeerId: joinReq2.peer.id,
      wrappedRoomKey: 'wrapped-key-b64',
      iv: 'iv-b64',
      keyVersion: 1,
    }),
    false
  );

  const approvedMsg = allowedWs.sentJson.at(-1);
  assert.equal(approvedMsg.type, 'join-approved');
  assert.equal(approvedMsg.wrappedRoomKey, 'wrapped-key-b64');

  // 5. Approved peer sends relay -> host receives it with authenticated fromPeerId
  mgr.handleMessage(
    allowedWs,
    JSON.stringify({ type: 'relay', payload: { id: 'm1', iv: 'iv1', ct: 'ct1', keyVersion: 1 } }),
    false
  );
  const relayed = hostWs.sentJson.at(-1);
  assert.equal(relayed.type, 'relay');
  assert.equal(relayed.fromPeerId, joinReq2.peer.id);
  assert.equal(relayed.payload.ct, 'ct1');

  // 6. Binary chunk frame enforces server-side sender peerId (prevents spoofing)
  const spoofedHeader = Buffer.from(
    JSON.stringify({
      t: 'chunk',
      from: 'spoofed-id',
      to: created.peerId,
      tid: 't1',
      fid: 'f1',
      i: 0,
      iv: 'iv0',
      kv: 1,
    }),
    'utf8'
  );
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(spoofedHeader.length, 0);
  const ciphertext = Buffer.from([1, 2, 3, 4, 5, 6]);
  mgr.handleMessage(allowedWs, Buffer.concat([lenBuf, spoofedHeader, ciphertext]), true);

  assert.equal(hostWs.sentBinary.length, 1);
  const receivedBin = hostWs.sentBinary[0];
  const rHeaderLen = receivedBin.readUInt32BE(0);
  const rHeader = JSON.parse(receivedBin.subarray(4, 4 + rHeaderLen).toString('utf8'));
  assert.equal(rHeader.from, joinReq2.peer.id);
  assert.deepEqual(receivedBin.subarray(4 + rHeaderLen), ciphertext);

  // 7. Host disconnects -> room closes and peer is notified
  mgr.handleClose(hostWs);
  assert.equal(allowedWs.sentJson.at(-1).type, 'room-closed');
  assert.equal(mgr.getRoom(code), null);
});
