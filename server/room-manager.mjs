import crypto from 'node:crypto';

export const ROOM_CODE_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_REGEX = /^[0-9A-Za-z]{6}$/;

export const MAX_PENDING_PER_ROOM = 20;
export const MAX_PEERS_PER_ROOM = 32;
export const MAX_DEVICE_NAME_LEN = 48;
export const MAX_HEADER_BYTES = 4096;
export const MAX_BINARY_FRAME_BYTES = 2 * 1024 * 1024;

const WS_OPEN = 1;

/**
 * Cryptographically unbiased 6-character code from [0-9A-Za-z].
 */
export function generateRoomCode(existingCodes = new Set()) {
  const alphabetLen = ROOM_CODE_ALPHABET.length; // 62
  const maxValidByte = 256 - (256 % alphabetLen); // 248

  for (let attempt = 0; attempt < 32; attempt++) {
    let code = '';
    while (code.length < ROOM_CODE_LENGTH) {
      const bytes = crypto.randomBytes(16);
      for (let i = 0; i < bytes.length && code.length < ROOM_CODE_LENGTH; i++) {
        if (bytes[i] < maxValidByte) {
          code += ROOM_CODE_ALPHABET[bytes[i] % alphabetLen];
        }
      }
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  throw new Error('Failed to generate unique room code');
}

function sanitizeDeviceName(name) {
  if (typeof name !== 'string') return 'Unknown Device';
  const cleaned = name.replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_DEVICE_NAME_LEN);
  return cleaned || 'Unknown Device';
}

function isValidPublicKeyJwk(jwk) {
  return (
    Boolean(jwk) &&
    typeof jwk === 'object' &&
    jwk.kty === 'EC' &&
    jwk.crv === 'P-256' &&
    typeof jwk.x === 'string' &&
    typeof jwk.y === 'string' &&
    jwk.x.length > 0 &&
    jwk.y.length > 0
  );
}

function safeSendJson(ws, payload) {
  if (ws && ws.readyState === WS_OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Ignore send errors on closing sockets
    }
  }
}

function safeSendBinary(ws, buffer) {
  if (ws && ws.readyState === WS_OPEN) {
    try {
      ws.send(buffer, { binary: true });
    } catch {
      // Ignore send errors on closing sockets
    }
  }
}

export class RoomManager {
  constructor() {
    /** @type {Map<string, any>} */
    this.rooms = new Map();
    /** @type {Map<any, { peerId: string, roomCode: string, role: 'host' | 'peer' | 'pending' }>} */
    this.socketState = new Map();
  }

  getRoom(code) {
    return this.rooms.get(code) ?? null;
  }

  getStats() {
    let approvedPeers = 0;
    let pendingPeers = 0;
    for (const room of this.rooms.values()) {
      approvedPeers += room.peers.size;
      pendingPeers += room.pending.size;
    }
    return {
      rooms: this.rooms.size,
      approvedPeers,
      pendingPeers,
    };
  }

  handleConnection(ws) {
    ws.on('message', (data, isBinary) => {
      this.handleMessage(ws, data, Boolean(isBinary));
    });
    ws.on('close', () => {
      this.handleClose(ws);
    });
  }

  handleMessage(ws, rawData, isBinary) {
    if (isBinary) {
      this.handleBinaryFrame(ws, rawData);
      return;
    }

    let msg;
    try {
      const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
      msg = JSON.parse(text);
    } catch {
      safeSendJson(ws, { type: 'error', code: 'INVALID_JSON', message: 'Malformed JSON payload.' });
      return;
    }

    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
      safeSendJson(ws, { type: 'error', code: 'INVALID_MESSAGE', message: 'Missing message type.' });
      return;
    }

    switch (msg.type) {
      case 'ping':
        safeSendJson(ws, { type: 'pong', ts: Date.now() });
        break;
      case 'create-room':
        this.onCreateRoom(ws, msg);
        break;
      case 'join-room':
        this.onJoinRoom(ws, msg);
        break;
      case 'approve-peer':
        this.onApprovePeer(ws, msg);
        break;
      case 'deny-peer':
        this.onDenyPeer(ws, msg);
        break;
      case 'kick-peer':
        this.onKickPeer(ws, msg);
        break;
      case 'rekey-peer':
        this.onRekeyPeer(ws, msg);
        break;
      case 'relay':
        this.onRelay(ws, msg);
        break;
      case 'file-request':
      case 'file-ack':
      case 'file-cancel':
      case 'file-complete':
        this.onFileControl(ws, msg);
        break;
      case 'leave-room':
        this.handleClose(ws);
        break;
      default:
        safeSendJson(ws, {
          type: 'error',
          code: 'UNKNOWN_TYPE',
          message: `Unsupported message type: ${msg.type}`,
        });
    }
  }

  serializePeers(room) {
    const list = [];
    for (const peer of room.peers.values()) {
      list.push({
        id: peer.id,
        deviceName: peer.deviceName,
        isHost: peer.id === room.hostId,
        publicKeyJwk: peer.publicKeyJwk,
        joinedAt: peer.joinedAt,
      });
    }
    return list;
  }

  onCreateRoom(ws, msg) {
    if (!isValidPublicKeyJwk(msg.publicKeyJwk)) {
      safeSendJson(ws, {
        type: 'error',
        code: 'INVALID_KEY',
        message: 'A valid ECDH P-256 public key is required.',
      });
      return;
    }

    // Leave any existing room first
    this.handleClose(ws);

    const code = generateRoomCode(this.rooms);
    const peerId = crypto.randomUUID();
    const deviceName = sanitizeDeviceName(msg.deviceName);
    const now = Date.now();

    const hostPeer = {
      id: peerId,
      ws,
      deviceName,
      publicKeyJwk: msg.publicKeyJwk,
      joinedAt: now,
    };

    const room = {
      code,
      hostId: peerId,
      hostPublicKeyJwk: msg.publicKeyJwk,
      createdAt: now,
      peers: new Map([[peerId, hostPeer]]),
      pending: new Map(),
    };

    this.rooms.set(code, room);
    this.socketState.set(ws, { peerId, roomCode: code, role: 'host' });

    safeSendJson(ws, {
      type: 'room-created',
      code,
      peerId,
      peers: this.serializePeers(room),
    });
  }

  onJoinRoom(ws, msg) {
    const code = typeof msg.code === 'string' ? msg.code.trim() : '';
    if (!ROOM_CODE_REGEX.test(code)) {
      safeSendJson(ws, {
        type: 'error',
        code: 'INVALID_CODE',
        message: 'Room code must be exactly 6 characters (0-9, A-Z, a-z).',
      });
      return;
    }

    if (!isValidPublicKeyJwk(msg.publicKeyJwk)) {
      safeSendJson(ws, {
        type: 'error',
        code: 'INVALID_KEY',
        message: 'A valid ECDH P-256 public key is required.',
      });
      return;
    }

    const room = this.rooms.get(code);
    if (!room) {
      safeSendJson(ws, {
        type: 'error',
        code: 'ROOM_NOT_FOUND',
        message: 'Space not found. Check the 6-character code (case-sensitive).',
      });
      return;
    }

    if (room.peers.size >= MAX_PEERS_PER_ROOM) {
      safeSendJson(ws, {
        type: 'error',
        code: 'ROOM_FULL',
        message: 'This space has reached its maximum device capacity.',
      });
      return;
    }

    if (room.pending.size >= MAX_PENDING_PER_ROOM) {
      safeSendJson(ws, {
        type: 'error',
        code: 'TOO_MANY_PENDING',
        message: 'Too many pending join requests in this space. Try again shortly.',
      });
      return;
    }

    this.handleClose(ws);

    const peerId = crypto.randomUUID();
    const deviceName = sanitizeDeviceName(msg.deviceName);
    const requestedAt = Date.now();

    const pendingPeer = {
      id: peerId,
      ws,
      deviceName,
      publicKeyJwk: msg.publicKeyJwk,
      requestedAt,
    };

    room.pending.set(peerId, pendingPeer);
    this.socketState.set(ws, { peerId, roomCode: code, role: 'pending' });

    const hostPeer = room.peers.get(room.hostId);

    safeSendJson(ws, {
      type: 'join-pending',
      code,
      peerId,
      hostDeviceName: hostPeer?.deviceName ?? 'Host',
      hostPublicKeyJwk: room.hostPublicKeyJwk,
    });

    if (hostPeer) {
      safeSendJson(hostPeer.ws, {
        type: 'join-request',
        peer: {
          id: peerId,
          deviceName,
          publicKeyJwk: msg.publicKeyJwk,
          requestedAt,
        },
      });
    }
  }

  onApprovePeer(ws, msg) {
    const state = this.socketState.get(ws);
    if (!state || state.role !== 'host') {
      safeSendJson(ws, { type: 'error', code: 'FORBIDDEN', message: 'Only the host can approve requests.' });
      return;
    }

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    const targetPeerId = msg.targetPeerId;
    const pendingPeer = room.pending.get(targetPeerId);
    if (!pendingPeer) {
      safeSendJson(ws, {
        type: 'error',
        code: 'REQUEST_NOT_FOUND',
        message: 'Join request is no longer pending.',
      });
      return;
    }

    if (typeof msg.wrappedRoomKey !== 'string' || typeof msg.iv !== 'string') {
      safeSendJson(ws, {
        type: 'error',
        code: 'MISSING_KEY',
        message: 'Encrypted room key payload is required to approve a peer.',
      });
      return;
    }

    room.pending.delete(targetPeerId);

    const approvedPeer = {
      id: pendingPeer.id,
      ws: pendingPeer.ws,
      deviceName: pendingPeer.deviceName,
      publicKeyJwk: pendingPeer.publicKeyJwk,
      joinedAt: Date.now(),
    };

    room.peers.set(approvedPeer.id, approvedPeer);
    this.socketState.set(approvedPeer.ws, {
      peerId: approvedPeer.id,
      roomCode: room.code,
      role: 'peer',
    });

    const peersList = this.serializePeers(room);

    safeSendJson(approvedPeer.ws, {
      type: 'join-approved',
      code: room.code,
      peerId: approvedPeer.id,
      hostId: room.hostId,
      hostPublicKeyJwk: room.hostPublicKeyJwk,
      wrappedRoomKey: msg.wrappedRoomKey,
      iv: msg.iv,
      keyVersion: typeof msg.keyVersion === 'number' ? msg.keyVersion : 1,
      peers: peersList,
    });

    const joinedInfo = {
      id: approvedPeer.id,
      deviceName: approvedPeer.deviceName,
      isHost: false,
      publicKeyJwk: approvedPeer.publicKeyJwk,
      joinedAt: approvedPeer.joinedAt,
    };

    for (const peer of room.peers.values()) {
      if (peer.id !== approvedPeer.id) {
        safeSendJson(peer.ws, {
          type: 'peer-joined',
          peer: joinedInfo,
        });
      }
    }
  }

  onDenyPeer(ws, msg) {
    const state = this.socketState.get(ws);
    if (!state || state.role !== 'host') {
      safeSendJson(ws, { type: 'error', code: 'FORBIDDEN', message: 'Only the host can deny requests.' });
      return;
    }

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    const targetPeerId = msg.targetPeerId;
    const pendingPeer = room.pending.get(targetPeerId);
    if (!pendingPeer) return;

    room.pending.delete(targetPeerId);
    this.socketState.delete(pendingPeer.ws);

    safeSendJson(pendingPeer.ws, {
      type: 'join-denied',
      code: room.code,
      message: 'The host declined your join request.',
    });
  }

  onKickPeer(ws, msg) {
    const state = this.socketState.get(ws);
    if (!state || state.role !== 'host') {
      safeSendJson(ws, { type: 'error', code: 'FORBIDDEN', message: 'Only the host can remove devices.' });
      return;
    }

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    const targetPeerId = msg.targetPeerId;
    if (!targetPeerId || targetPeerId === room.hostId) return;

    const targetPeer = room.peers.get(targetPeerId);
    if (!targetPeer) return;

    room.peers.delete(targetPeerId);
    this.socketState.delete(targetPeer.ws);

    safeSendJson(targetPeer.ws, {
      type: 'kicked',
      code: room.code,
      message: 'You were removed from the space by the host.',
    });

    for (const peer of room.peers.values()) {
      safeSendJson(peer.ws, {
        type: 'peer-left',
        peerId: targetPeerId,
        reason: 'kicked',
      });
    }
  }

  onRekeyPeer(ws, msg) {
    const state = this.socketState.get(ws);
    if (!state || state.role !== 'host') return;

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    const target = room.peers.get(msg.targetPeerId);
    if (!target || target.id === room.hostId) return;

    if (typeof msg.wrappedRoomKey !== 'string' || typeof msg.iv !== 'string') return;

    safeSendJson(target.ws, {
      type: 'room-rekey',
      wrappedRoomKey: msg.wrappedRoomKey,
      iv: msg.iv,
      keyVersion: typeof msg.keyVersion === 'number' ? msg.keyVersion : 1,
    });
  }

  onRelay(ws, msg) {
    const state = this.socketState.get(ws);
    if (!state || (state.role !== 'host' && state.role !== 'peer')) {
      safeSendJson(ws, { type: 'error', code: 'UNAUTHORIZED', message: 'Not approved in any space.' });
      return;
    }

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    const payload = msg.payload;
    if (
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.id !== 'string' ||
      typeof payload.iv !== 'string' ||
      typeof payload.ct !== 'string'
    ) {
      safeSendJson(ws, { type: 'error', code: 'INVALID_PAYLOAD', message: 'Malformed encrypted payload.' });
      return;
    }

    const outbound = {
      type: 'relay',
      fromPeerId: state.peerId,
      payload: {
        id: payload.id,
        iv: payload.iv,
        ct: payload.ct,
        keyVersion: typeof payload.keyVersion === 'number' ? payload.keyVersion : 1,
      },
    };

    if (typeof msg.toPeerId === 'string') {
      const target = room.peers.get(msg.toPeerId);
      if (target && target.id !== state.peerId) {
        safeSendJson(target.ws, outbound);
      }
      return;
    }

    for (const peer of room.peers.values()) {
      if (peer.id !== state.peerId) {
        safeSendJson(peer.ws, outbound);
      }
    }
  }

  onFileControl(ws, msg) {
    const state = this.socketState.get(ws);
    if (!state || (state.role !== 'host' && state.role !== 'peer')) {
      safeSendJson(ws, { type: 'error', code: 'UNAUTHORIZED', message: 'Not approved in any space.' });
      return;
    }

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    if (typeof msg.toPeerId !== 'string' || typeof msg.transferId !== 'string') return;
    const target = room.peers.get(msg.toPeerId);
    if (!target || target.id === state.peerId) return;

    const forward = {
      type: msg.type,
      fromPeerId: state.peerId,
      transferId: msg.transferId,
    };

    if (msg.type === 'file-request' && typeof msg.fileId === 'string') {
      forward.fileId = msg.fileId;
    } else if (msg.type === 'file-ack' && typeof msg.ackedIndex === 'number') {
      forward.ackedIndex = msg.ackedIndex;
    } else if (msg.type === 'file-cancel' && typeof msg.reason === 'string') {
      forward.reason = msg.reason.slice(0, 120);
    }

    safeSendJson(target.ws, forward);
  }

  handleBinaryFrame(ws, rawData) {
    const state = this.socketState.get(ws);
    if (!state || (state.role !== 'host' && state.role !== 'peer')) {
      return;
    }

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    const buf = Buffer.isBuffer(rawData) ? rawData : Buffer.from(rawData);
    if (buf.length < 4 || buf.length > MAX_BINARY_FRAME_BYTES) return;

    const headerLen = buf.readUInt32BE(0);
    if (headerLen === 0 || headerLen > MAX_HEADER_BYTES || 4 + headerLen >= buf.length) {
      return;
    }

    let header;
    try {
      header = JSON.parse(buf.subarray(4, 4 + headerLen).toString('utf8'));
    } catch {
      return;
    }

    if (
      !header ||
      header.t !== 'chunk' ||
      typeof header.to !== 'string' ||
      typeof header.tid !== 'string' ||
      typeof header.fid !== 'string' ||
      typeof header.i !== 'number' ||
      typeof header.iv !== 'string'
    ) {
      return;
    }

    const target = room.peers.get(header.to);
    if (!target || target.id === state.peerId) return;

    // Enforce authenticated sender peerId in forwarded header
    const safeHeader = {
      t: 'chunk',
      from: state.peerId,
      to: header.to,
      tid: header.tid,
      fid: header.fid,
      i: header.i,
      iv: header.iv,
      kv: typeof header.kv === 'number' ? header.kv : 1,
    };

    const safeHeaderBuf = Buffer.from(JSON.stringify(safeHeader), 'utf8');
    const lenBuf = Buffer.allocUnsafe(4);
    lenBuf.writeUInt32BE(safeHeaderBuf.length, 0);
    const ciphertext = buf.subarray(4 + headerLen);

    safeSendBinary(target.ws, Buffer.concat([lenBuf, safeHeaderBuf, ciphertext]));
  }

  handleClose(ws) {
    const state = this.socketState.get(ws);
    if (!state) return;
    this.socketState.delete(ws);

    const room = this.rooms.get(state.roomCode);
    if (!room) return;

    if (state.role === 'pending') {
      room.pending.delete(state.peerId);
      const host = room.peers.get(room.hostId);
      if (host) {
        safeSendJson(host.ws, {
          type: 'join-request-cancelled',
          peerId: state.peerId,
        });
      }
      return;
    }

    if (state.role === 'host') {
      // Host closed the space -> notify all peers and pending joiners, delete room
      for (const peer of room.peers.values()) {
        if (peer.id !== state.peerId) {
          this.socketState.delete(peer.ws);
          safeSendJson(peer.ws, {
            type: 'room-closed',
            code: room.code,
            reason: 'The host closed this space.',
          });
        }
      }
      for (const pending of room.pending.values()) {
        this.socketState.delete(pending.ws);
        safeSendJson(pending.ws, {
          type: 'room-closed',
          code: room.code,
          reason: 'The host closed this space.',
        });
      }
      this.rooms.delete(room.code);
      return;
    }

    if (state.role === 'peer') {
      room.peers.delete(state.peerId);
      for (const peer of room.peers.values()) {
        safeSendJson(peer.ws, {
          type: 'peer-left',
          peerId: state.peerId,
          reason: 'disconnected',
        });
      }
    }
  }
}
