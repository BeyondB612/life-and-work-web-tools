export const CHUNK_SIZE = 256 * 1024; // 256 KiB per encrypted frame
export const STREAM_WINDOW_CHUNKS = 12; // ~3 MiB max in flight per transfer
export const ACK_EVERY_CHUNKS = 4; // Send ACK every 4 chunks
export const LARGE_FILE_STREAM_THRESHOLD = 50 * 1024 * 1024; // 50 MiB auto-prefer File System Access

export interface PeerInfo {
  id: string;
  deviceName: string;
  isHost: boolean;
  publicKeyJwk: JsonWebKey;
  joinedAt: number;
}

export interface PendingJoinRequest {
  id: string;
  deviceName: string;
  publicKeyJwk: JsonWebKey;
  requestedAt: number;
  safetyCode: string;
}

export type DecryptedPayload =
  | {
      kind: 'text';
      text: string;
      sentAt: number;
    }
  | {
      kind: 'file-offer';
      fileId: string;
      name: string;
      size: number;
      mimeType: string;
      chunkSize: number;
      totalChunks: number;
      sentAt: number;
    };

export interface TransferProgress {
  transferId: string;
  fileId: string;
  peerId: string;
  direction: 'download' | 'upload';
  status: 'active' | 'done' | 'cancelled' | 'error';
  mode: 'fs-stream' | 'blob';
  bytesTransferred: number;
  totalBytes: number;
  bytesPerSecond: number;
  error?: string;
}

export interface FeedItem {
  id: string;
  kind: 'text' | 'file';
  senderId: string;
  senderName: string;
  isSelf: boolean;
  sentAt: number;
  text?: string;
  file?: {
    fileId: string;
    name: string;
    size: number;
    mimeType: string;
    chunkSize: number;
    totalChunks: number;
    senderUnavailable?: boolean;
  };
}

export interface ChunkFrameHeader {
  t: 'chunk';
  from?: string;
  to: string;
  tid: string;
  fid: string;
  i: number;
  iv: string;
  kv: number;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function encodeChunkFrame(header: ChunkFrameHeader, ciphertext: Uint8Array): Uint8Array {
  const headerBytes = textEncoder.encode(JSON.stringify(header));
  const frame = new Uint8Array(4 + headerBytes.length + ciphertext.length);
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  view.setUint32(0, headerBytes.length, false);
  frame.set(headerBytes, 4);
  frame.set(ciphertext, 4 + headerBytes.length);
  return frame;
}

export function decodeChunkFrame(
  buffer: ArrayBuffer
): { header: ChunkFrameHeader; ciphertext: Uint8Array } | null {
  if (buffer.byteLength < 8) return null;
  const view = new DataView(buffer);
  const headerLen = view.getUint32(0, false);
  if (headerLen === 0 || 4 + headerLen >= buffer.byteLength) return null;

  try {
    const headerBytes = new Uint8Array(buffer, 4, headerLen);
    const header = JSON.parse(textDecoder.decode(headerBytes)) as ChunkFrameHeader;
    if (header.t !== 'chunk') return null;
    const ciphertext = new Uint8Array(buffer, 4 + headerLen);
    return { header, ciphertext };
  } catch {
    return null;
  }
}
