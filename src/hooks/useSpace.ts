'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  computeSafetyCode,
  decryptFileChunk,
  decryptJsonMessage,
  encryptFileChunk,
  encryptJsonMessage,
  generateIdentityKeyPair,
  generateRoomKey,
  IdentityKeys,
  isCryptoAvailable,
  unwrapRoomKey,
  wrapRoomKey,
} from '@/lib/crypto';
import { getOrCreateDeviceId, ROOM_CODE_REGEX, saveDeviceId } from '@/lib/device';
import {
  cleanupOpfsTempFiles,
  FileSystemWritableFileStream,
  openDiskSaveStream,
  openOpfsSaveStream,
  supportsDiskStreaming,
  supportsFileSystemAccess,
  triggerBlobDownload,
} from '@/lib/file-stream';
import {
  ACK_EVERY_CHUNKS,
  CHUNK_SIZE,
  decodeChunkFrame,
  DecryptedPayload,
  encodeChunkFrame,
  FeedItem,
  PeerInfo,
  PendingJoinRequest,
  STREAM_WINDOW_CHUNKS,
  TransferProgress,
} from '@/lib/protocol';

export type SpacePhase = 'idle' | 'connecting' | 'waiting' | 'active';

interface OutgoingTransferState {
  transferId: string;
  fileId: string;
  toPeerId: string;
  cancelled: boolean;
  ackedIndex: number;
  wakeAck: (() => void) | null;
}

interface IncomingTransferState {
  transferId: string;
  fileId: string;
  fromPeerId: string;
  fileName: string;
  mimeType: string;
  totalBytes: number;
  totalChunks: number;
  mode: 'fs-stream' | 'blob';
  writable: FileSystemWritableFileStream | null;
  chunks: Uint8Array[];
  expectedIndex: number;
  bytesReceived: number;
  startedAt: number;
  lastUiUpdate: number;
  cancelled: boolean;
  completed: boolean;
  writeChain: Promise<void>;
}

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/api/ws`;
}

export function useSpace() {
  const [phase, setPhase] = useState<SpacePhase>('idle');
  const [deviceName, setDeviceName] = useState<string>('My Device');
  const [roomCode, setRoomCode] = useState<string>('');
  const [peerId, setPeerId] = useState<string>('');
  const [isHost, setIsHost] = useState<boolean>(false);
  const [peers, setPeers] = useState<PeerInfo[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingJoinRequest[]>([]);
  const [waitingHostName, setWaitingHostName] = useState<string>('');
  const [waitingSafetyCode, setWaitingSafetyCode] = useState<string>('');
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [transfers, setTransfers] = useState<Record<string, TransferProgress>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [cryptoSupported, setCryptoSupported] = useState<boolean>(true);
  const [fsAccessSupported, setFsAccessSupported] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const identityRef = useRef<IdentityKeys | null>(null);
  const roomKeysRef = useRef<Map<number, CryptoKey>>(new Map());
  const activeKeyVersionRef = useRef<number>(1);
  const hostPubJwkRef = useRef<JsonWebKey | null>(null);
  const roomCodeRef = useRef<string>('');
  const peerIdRef = useRef<string>('');
  const isHostRef = useRef<boolean>(false);
  const peersRef = useRef<PeerInfo[]>([]);
  const localFilesRef = useRef<Map<string, File>>(new Map());
  const outgoingTransfersRef = useRef<Map<string, OutgoingTransferState>>(new Map());
  const incomingTransfersRef = useRef<Map<string, IncomingTransferState>>(new Map());

  useEffect(() => {
    setDeviceName(getOrCreateDeviceId());
    setCryptoSupported(isCryptoAvailable());
    setFsAccessSupported(supportsDiskStreaming());

    const runCleanup = () => {
      void cleanupOpfsTempFiles();
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(runCleanup, { timeout: 2000 });
      return () => {
        win.cancelIdleCallback?.(idleId);
      };
    }
    const timer = window.setTimeout(runCleanup, 1500);
    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  const updateDeviceName = useCallback((name: string) => {
    setDeviceName(name);
    saveDeviceId(name);
  }, []);

  useEffect(() => {
    peersRef.current = peers;
  }, [peers]);

  const updateTransferState = useCallback((progress: TransferProgress) => {
    setTransfers((prev) => ({
      ...prev,
      [progress.transferId]: progress,
    }));
  }, []);

  const cleanupAllTransfers = useCallback(() => {
    for (const out of outgoingTransfersRef.current.values()) {
      out.cancelled = true;
      out.wakeAck?.();
    }
    outgoingTransfersRef.current.clear();

    for (const inc of incomingTransfersRef.current.values()) {
      inc.cancelled = true;
      if (inc.writable && !inc.completed) {
        inc.writable.abort?.().catch(() => {});
      }
    }
    incomingTransfersRef.current.clear();
    localFilesRef.current.clear();
  }, []);

  const resetSession = useCallback(
    (notice?: string | null, err?: string | null) => {
      cleanupAllTransfers();
      if (wsRef.current) {
        try {
          wsRef.current.onclose = null;
          wsRef.current.onerror = null;
          wsRef.current.onmessage = null;
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
      roomKeysRef.current.clear();
      activeKeyVersionRef.current = 1;
      hostPubJwkRef.current = null;
      roomCodeRef.current = '';
      peerIdRef.current = '';
      isHostRef.current = false;

      setPhase('idle');
      setRoomCode('');
      setPeerId('');
      setIsHost(false);
      setPeers([]);
      setPendingRequests([]);
      setWaitingHostName('');
      setWaitingSafetyCode('');
      setFeed([]);
      setTransfers({});
      if (notice !== undefined) setStatusNotice(notice);
      if (err !== undefined) setErrorMessage(err);
    },
    [cleanupAllTransfers]
  );

  useEffect(() => {
    return () => {
      cleanupAllTransfers();
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [cleanupAllTransfers]);

  const sendJson = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const handleIncomingBinaryChunk = useCallback(
    (arrayBuffer: ArrayBuffer) => {
      const decoded = decodeChunkFrame(arrayBuffer);
      if (!decoded) return;
      const { header, ciphertext } = decoded;

      const dl = incomingTransfersRef.current.get(header.tid);
      if (!dl || dl.cancelled || dl.completed) return;
      if (header.from !== dl.fromPeerId || header.fid !== dl.fileId) return;

      const roomKey = roomKeysRef.current.get(header.kv);
      if (!roomKey) return;
      const code = roomCodeRef.current;

      // Serialize decrypt + write per transfer so disk/blob byte order is strictly guaranteed
      dl.writeChain = dl.writeChain.then(async () => {
        if (dl.cancelled || dl.completed) return;
        if (header.i !== dl.expectedIndex) {
          throw new Error(`Unexpected chunk index ${header.i}, expected ${dl.expectedIndex}`);
        }

        const plain = await decryptFileChunk(
          roomKey,
          code,
          dl.fileId,
          dl.transferId,
          header.i,
          header.kv,
          header.iv,
          ciphertext
        );

        if (dl.cancelled) return;

        if (dl.mode === 'fs-stream' && dl.writable) {
          await dl.writable.write(
            plain.buffer.slice(plain.byteOffset, plain.byteOffset + plain.byteLength) as ArrayBuffer
          );
        } else {
          dl.chunks.push(plain);
        }

        dl.expectedIndex += 1;
        dl.bytesReceived += plain.byteLength;

        const isLast = dl.expectedIndex >= dl.totalChunks;
        if (header.i % ACK_EVERY_CHUNKS === 0 || isLast) {
          sendJson({
            type: 'file-ack',
            toPeerId: dl.fromPeerId,
            transferId: dl.transferId,
            ackedIndex: header.i,
          });
        }

        const now = performance.now();
        if (isLast || now - dl.lastUiUpdate >= 100) {
          dl.lastUiUpdate = now;
          const elapsedSec = Math.max(0.05, (now - dl.startedAt) / 1000);
          updateTransferState({
            transferId: dl.transferId,
            fileId: dl.fileId,
            peerId: dl.fromPeerId,
            direction: 'download',
            status: isLast ? 'done' : 'active',
            mode: dl.mode,
            bytesTransferred: dl.bytesReceived,
            totalBytes: dl.totalBytes,
            bytesPerSecond: dl.bytesReceived / elapsedSec,
          });
        }

        if (isLast) {
          dl.completed = true;
          if (dl.mode === 'fs-stream' && dl.writable) {
            await dl.writable.close();
          } else {
            triggerBlobDownload(dl.chunks as BlobPart[], dl.fileName, dl.mimeType);
            dl.chunks = [];
          }
          incomingTransfersRef.current.delete(dl.transferId);
        }
      }).catch((err: unknown) => {
        if (dl.cancelled) return;
        dl.cancelled = true;
        if (dl.writable) {
          dl.writable.abort?.().catch(() => {});
        }
        dl.chunks = [];
        incomingTransfersRef.current.delete(dl.transferId);
        sendJson({
          type: 'file-cancel',
          toPeerId: dl.fromPeerId,
          transferId: dl.transferId,
          reason: 'Decryption or write error',
        });
        updateTransferState({
          transferId: dl.transferId,
          fileId: dl.fileId,
          peerId: dl.fromPeerId,
          direction: 'download',
          status: 'error',
          mode: dl.mode,
          bytesTransferred: dl.bytesReceived,
          totalBytes: dl.totalBytes,
          bytesPerSecond: 0,
          error: err instanceof Error ? err.message : 'Download failed',
        });
      });
    },
    [sendJson, updateTransferState]
  );

  const startSendingFile = useCallback(
    async (transferId: string, fileId: string, toPeerId: string) => {
      const file = localFilesRef.current.get(fileId);
      if (!file) {
        sendJson({
          type: 'file-cancel',
          toPeerId,
          transferId,
          reason: 'File is no longer available on sender.',
        });
        return;
      }

      const keyVersion = activeKeyVersionRef.current;
      const roomKey = roomKeysRef.current.get(keyVersion);
      const code = roomCodeRef.current;
      if (!roomKey || !code) return;

      const totalChunks = file.size === 0 ? 0 : Math.ceil(file.size / CHUNK_SIZE);
      const state: OutgoingTransferState = {
        transferId,
        fileId,
        toPeerId,
        cancelled: false,
        ackedIndex: -1,
        wakeAck: null,
      };
      outgoingTransfersRef.current.set(transferId, state);

      const startedAt = performance.now();
      let lastUiUpdate = 0;
      let bytesSent = 0;

      updateTransferState({
        transferId,
        fileId,
        peerId: toPeerId,
        direction: 'upload',
        status: 'active',
        mode: 'fs-stream',
        bytesTransferred: 0,
        totalBytes: file.size,
        bytesPerSecond: 0,
      });

      try {
        for (let i = 0; i < totalChunks; i++) {
          if (state.cancelled) break;
          const ws = wsRef.current;
          if (!ws || ws.readyState !== WebSocket.OPEN) {
            state.cancelled = true;
            break;
          }

          // Windowed flow control: wait until receiver acknowledges earlier chunks
          while (!state.cancelled && i - state.ackedIndex > STREAM_WINDOW_CHUNKS) {
            await new Promise<void>((resolve) => {
              state.wakeAck = resolve;
            });
            state.wakeAck = null;
          }
          if (state.cancelled) break;

          // WebSocket send buffer backpressure
          while (!state.cancelled && ws.readyState === WebSocket.OPEN && ws.bufferedAmount > 4 * 1024 * 1024) {
            await new Promise((r) => setTimeout(r, 25));
          }
          if (state.cancelled || ws.readyState !== WebSocket.OPEN) break;

          const start = i * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, file.size);
          const plainBytes = new Uint8Array(await file.slice(start, end).arrayBuffer());

          const { iv, ciphertext } = await encryptFileChunk(
            roomKey,
            code,
            fileId,
            transferId,
            i,
            keyVersion,
            plainBytes
          );

          if (state.cancelled || ws.readyState !== WebSocket.OPEN) break;

          const frame = encodeChunkFrame(
            {
              t: 'chunk',
              to: toPeerId,
              tid: transferId,
              fid: fileId,
              i,
              iv,
              kv: keyVersion,
            },
            ciphertext
          );

          ws.send(frame);
          bytesSent += plainBytes.byteLength;

          const now = performance.now();
          if (i === totalChunks - 1 || now - lastUiUpdate >= 100) {
            lastUiUpdate = now;
            const elapsedSec = Math.max(0.05, (now - startedAt) / 1000);
            updateTransferState({
              transferId,
              fileId,
              peerId: toPeerId,
              direction: 'upload',
              status: 'active',
              mode: 'fs-stream',
              bytesTransferred: bytesSent,
              totalBytes: file.size,
              bytesPerSecond: bytesSent / elapsedSec,
            });
          }
        }

        if (!state.cancelled) {
          sendJson({ type: 'file-complete', toPeerId, transferId });
          const elapsedSec = Math.max(0.05, (performance.now() - startedAt) / 1000);
          updateTransferState({
            transferId,
            fileId,
            peerId: toPeerId,
            direction: 'upload',
            status: 'done',
            mode: 'fs-stream',
            bytesTransferred: file.size,
            totalBytes: file.size,
            bytesPerSecond: file.size / elapsedSec,
          });
        }
      } catch (err: unknown) {
        sendJson({
          type: 'file-cancel',
          toPeerId,
          transferId,
          reason: 'Sender failed to read or encrypt file',
        });
        updateTransferState({
          transferId,
          fileId,
          peerId: toPeerId,
          direction: 'upload',
          status: 'error',
          mode: 'fs-stream',
          bytesTransferred: bytesSent,
          totalBytes: file.size,
          bytesPerSecond: 0,
          error: err instanceof Error ? err.message : 'Upload failed',
        });
      } finally {
        outgoingTransfersRef.current.delete(transferId);
      }
    },
    [sendJson, updateTransferState]
  );

  const handleServerMessage = useCallback(
    async (msg: Record<string, unknown>) => {
      const type = msg.type as string;

      switch (type) {
        case 'room-created': {
          const code = msg.code as string;
          const id = msg.peerId as string;
          const list = msg.peers as PeerInfo[];
          roomCodeRef.current = code;
          peerIdRef.current = id;
          isHostRef.current = true;
          hostPubJwkRef.current = identityRef.current?.publicKeyJwk ?? null;
          setRoomCode(code);
          setPeerId(id);
          setIsHost(true);
          setPeers(list);
          setPhase('active');
          setErrorMessage(null);
          break;
        }

        case 'join-pending': {
          const code = msg.code as string;
          const id = msg.peerId as string;
          const hostName = msg.hostDeviceName as string;
          const hostPub = msg.hostPublicKeyJwk as JsonWebKey;
          roomCodeRef.current = code;
          peerIdRef.current = id;
          hostPubJwkRef.current = hostPub;
          setRoomCode(code);
          setPeerId(id);
          setWaitingHostName(hostName);
          if (identityRef.current) {
            const safety = await computeSafetyCode(hostPub, identityRef.current.publicKeyJwk, code);
            setWaitingSafetyCode(safety);
          }
          setPhase('waiting');
          setErrorMessage(null);
          break;
        }

        case 'join-request': {
          const peer = msg.peer as {
            id: string;
            deviceName: string;
            publicKeyJwk: JsonWebKey;
            requestedAt: number;
          };
          if (!identityRef.current) return;
          const safetyCode = await computeSafetyCode(
            identityRef.current.publicKeyJwk,
            peer.publicKeyJwk,
            roomCodeRef.current
          );
          setPendingRequests((prev) => [
            ...prev.filter((p) => p.id !== peer.id),
            { ...peer, safetyCode },
          ]);
          break;
        }

        case 'join-request-cancelled': {
          const cancelledId = msg.peerId as string;
          setPendingRequests((prev) => prev.filter((p) => p.id !== cancelledId));
          break;
        }

        case 'join-approved': {
          const code = msg.code as string;
          const id = msg.peerId as string;
          const hostPub = msg.hostPublicKeyJwk as JsonWebKey;
          const wrapped = msg.wrappedRoomKey as string;
          const iv = msg.iv as string;
          const keyVersion = (msg.keyVersion as number) ?? 1;
          const list = msg.peers as PeerInfo[];

          if (!identityRef.current) return;
          try {
            const key = await unwrapRoomKey(
              wrapped,
              iv,
              identityRef.current.keyPair.privateKey,
              hostPub,
              code
            );
            roomKeysRef.current.set(keyVersion, key);
            activeKeyVersionRef.current = keyVersion;
            roomCodeRef.current = code;
            peerIdRef.current = id;
            isHostRef.current = false;
            hostPubJwkRef.current = hostPub;
            setRoomCode(code);
            setPeerId(id);
            setIsHost(false);
            setPeers(list);
            setPhase('active');
            setErrorMessage(null);
          } catch {
            resetSession(null, 'Failed to verify and unwrap end-to-end room encryption key.');
          }
          break;
        }

        case 'join-denied': {
          resetSession(null, (msg.message as string) || 'Your join request was denied by the host.');
          break;
        }

        case 'kicked': {
          resetSession(null, (msg.message as string) || 'You were removed from the space.');
          break;
        }

        case 'room-closed': {
          resetSession((msg.reason as string) || 'The host closed the space.', null);
          break;
        }

        case 'room-rekey': {
          const wrapped = msg.wrappedRoomKey as string;
          const iv = msg.iv as string;
          const keyVersion = (msg.keyVersion as number) ?? 1;
          if (!identityRef.current || !hostPubJwkRef.current) return;
          try {
            const key = await unwrapRoomKey(
              wrapped,
              iv,
              identityRef.current.keyPair.privateKey,
              hostPubJwkRef.current,
              roomCodeRef.current
            );
            roomKeysRef.current.set(keyVersion, key);
            activeKeyVersionRef.current = keyVersion;
          } catch {
            setErrorMessage('Failed to apply rotated encryption key.');
          }
          break;
        }

        case 'peer-joined': {
          const peer = msg.peer as PeerInfo;
          setPeers((prev) => [...prev.filter((p) => p.id !== peer.id), peer]);
          break;
        }

        case 'peer-left': {
          const leftId = msg.peerId as string;
          setPeers((prev) => prev.filter((p) => p.id !== leftId));
          setFeed((prev) =>
            prev.map((item) =>
              item.kind === 'file' && item.senderId === leftId && item.file
                ? { ...item, file: { ...item.file, senderUnavailable: true } }
                : item
            )
          );
          // Cancel active transfers with the disconnected peer
          for (const out of outgoingTransfersRef.current.values()) {
            if (out.toPeerId === leftId) {
              out.cancelled = true;
              out.wakeAck?.();
              updateTransferState({
                transferId: out.transferId,
                fileId: out.fileId,
                peerId: leftId,
                direction: 'upload',
                status: 'cancelled',
                mode: 'fs-stream',
                bytesTransferred: 0,
                totalBytes: 0,
                bytesPerSecond: 0,
                error: 'Peer disconnected',
              });
            }
          }
          for (const inc of incomingTransfersRef.current.values()) {
            if (inc.fromPeerId === leftId && !inc.completed) {
              inc.cancelled = true;
              inc.writable?.abort?.().catch(() => {});
              inc.chunks = [];
              incomingTransfersRef.current.delete(inc.transferId);
              updateTransferState({
                transferId: inc.transferId,
                fileId: inc.fileId,
                peerId: leftId,
                direction: 'download',
                status: 'error',
                mode: inc.mode,
                bytesTransferred: inc.bytesReceived,
                totalBytes: inc.totalBytes,
                bytesPerSecond: 0,
                error: 'Sender disconnected before transfer finished',
              });
            }
          }
          break;
        }

        case 'relay': {
          const fromPeerId = msg.fromPeerId as string;
          const envelope = msg.payload as {
            id: string;
            iv: string;
            ct: string;
            keyVersion: number;
          };
          const roomKey = roomKeysRef.current.get(envelope.keyVersion ?? 1);
          if (!roomKey) return;

          try {
            const decrypted = await decryptJsonMessage<DecryptedPayload>(
              roomKey,
              roomCodeRef.current,
              envelope
            );
            const sender = peersRef.current.find((p) => p.id === fromPeerId);
            const senderName = sender?.deviceName ?? 'Device';

            if (decrypted.kind === 'text') {
              setFeed((prev) => [
                ...prev,
                {
                  id: envelope.id,
                  kind: 'text',
                  senderId: fromPeerId,
                  senderName,
                  isSelf: false,
                  sentAt: decrypted.sentAt,
                  text: decrypted.text,
                },
              ]);
            } else if (decrypted.kind === 'file-offer') {
              setFeed((prev) => [
                ...prev,
                {
                  id: envelope.id,
                  kind: 'file',
                  senderId: fromPeerId,
                  senderName,
                  isSelf: false,
                  sentAt: decrypted.sentAt,
                  file: {
                    fileId: decrypted.fileId,
                    name: decrypted.name,
                    size: decrypted.size,
                    mimeType: decrypted.mimeType,
                    chunkSize: decrypted.chunkSize,
                    totalChunks: decrypted.totalChunks,
                  },
                },
              ]);
            }
          } catch {
            // Silently drop undecryptable/tampered envelopes
          }
          break;
        }

        case 'file-request': {
          const transferId = msg.transferId as string;
          const fileId = msg.fileId as string;
          const fromPeerId = msg.fromPeerId as string;
          void startSendingFile(transferId, fileId, fromPeerId);
          break;
        }

        case 'file-ack': {
          const transferId = msg.transferId as string;
          const ackedIndex = msg.ackedIndex as number;
          const out = outgoingTransfersRef.current.get(transferId);
          if (out) {
            out.ackedIndex = Math.max(out.ackedIndex, ackedIndex);
            out.wakeAck?.();
          }
          break;
        }

        case 'file-complete': {
          // Handle 0-byte empty files cleanly
          const transferId = msg.transferId as string;
          const dl = incomingTransfersRef.current.get(transferId);
          if (dl && dl.totalChunks === 0 && !dl.completed && !dl.cancelled) {
            dl.completed = true;
            if (dl.mode === 'fs-stream' && dl.writable) {
              await dl.writable.close();
            } else {
              triggerBlobDownload([], dl.fileName, dl.mimeType);
            }
            incomingTransfersRef.current.delete(transferId);
            updateTransferState({
              transferId: dl.transferId,
              fileId: dl.fileId,
              peerId: dl.fromPeerId,
              direction: 'download',
              status: 'done',
              mode: dl.mode,
              bytesTransferred: 0,
              totalBytes: 0,
              bytesPerSecond: 0,
            });
          }
          break;
        }

        case 'file-cancel': {
          const transferId = msg.transferId as string;
          const reason = (msg.reason as string) || 'Cancelled by peer';

          const out = outgoingTransfersRef.current.get(transferId);
          if (out) {
            out.cancelled = true;
            out.wakeAck?.();
            outgoingTransfersRef.current.delete(transferId);
            updateTransferState({
              transferId,
              fileId: out.fileId,
              peerId: out.toPeerId,
              direction: 'upload',
              status: 'cancelled',
              mode: 'fs-stream',
              bytesTransferred: 0,
              totalBytes: 0,
              bytesPerSecond: 0,
              error: reason,
            });
          }

          const dl = incomingTransfersRef.current.get(transferId);
          if (dl && !dl.completed) {
            dl.cancelled = true;
            dl.writable?.abort?.().catch(() => {});
            dl.chunks = [];
            incomingTransfersRef.current.delete(transferId);
            updateTransferState({
              transferId,
              fileId: dl.fileId,
              peerId: dl.fromPeerId,
              direction: 'download',
              status: 'cancelled',
              mode: dl.mode,
              bytesTransferred: dl.bytesReceived,
              totalBytes: dl.totalBytes,
              bytesPerSecond: 0,
              error: reason,
            });
          }
          break;
        }

        case 'error': {
          const errMsg = (msg.message as string) || 'Connection error';
          if (phase === 'connecting' || !roomCodeRef.current) {
            resetSession(null, errMsg);
          } else {
            setErrorMessage(errMsg);
          }
          break;
        }
      }
    },
    [phase, resetSession, startSendingFile, updateTransferState]
  );

  const openSocket = useCallback(
    (onOpen: (ws: WebSocket) => void) => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
      const ws = new WebSocket(getWsUrl());
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => onOpen(ws);
      ws.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          handleIncomingBinaryChunk(event.data);
          return;
        }
        try {
          const parsed = JSON.parse(String(event.data)) as Record<string, unknown>;
          void handleServerMessage(parsed);
        } catch {
          // ignore malformed server frame
        }
      };
      ws.onerror = () => {
        setErrorMessage('Could not connect to transfer server.');
      };
      ws.onclose = () => {
        if (wsRef.current === ws) {
          resetSession(null, 'Connection to the server was closed.');
        }
      };
    },
    [handleIncomingBinaryChunk, handleServerMessage, resetSession]
  );

  const createSpace = useCallback(
    async (customDeviceName?: string) => {
      if (!isCryptoAvailable()) {
        setErrorMessage('Web Crypto API requires HTTPS (or localhost) to encrypt transfers.');
        return;
      }
      setErrorMessage(null);
      setStatusNotice(null);
      setPhase('connecting');

      const name = (customDeviceName ?? deviceName).trim() || 'My Device';
      setDeviceName(name);

      try {
        const identity = await generateIdentityKeyPair();
        const roomKey = await generateRoomKey();
        identityRef.current = identity;
        roomKeysRef.current.clear();
        roomKeysRef.current.set(1, roomKey);
        activeKeyVersionRef.current = 1;

        openSocket((ws) => {
          ws.send(
            JSON.stringify({
              type: 'create-room',
              deviceName: name,
              publicKeyJwk: identity.publicKeyJwk,
            })
          );
        });
      } catch {
        resetSession(null, 'Failed to initialize end-to-end encryption keys.');
      }
    },
    [deviceName, openSocket, resetSession]
  );

  const joinSpace = useCallback(
    async (codeInput: string, customDeviceName?: string) => {
      if (!isCryptoAvailable()) {
        setErrorMessage('Web Crypto API requires HTTPS (or localhost) to encrypt transfers.');
        return;
      }
      const trimmed = codeInput.trim();
      if (!ROOM_CODE_REGEX.test(trimmed)) {
        setErrorMessage('Room code must be 6 characters using 0-9, A-Z, or a-z.');
        return;
      }
      setErrorMessage(null);
      setStatusNotice(null);
      setPhase('connecting');

      const name = (customDeviceName ?? deviceName).trim() || 'My Device';
      setDeviceName(name);

      try {
        const identity = await generateIdentityKeyPair();
        identityRef.current = identity;
        roomKeysRef.current.clear();

        openSocket((ws) => {
          ws.send(
            JSON.stringify({
              type: 'join-room',
              code: trimmed,
              deviceName: name,
              publicKeyJwk: identity.publicKeyJwk,
            })
          );
        });
      } catch {
        resetSession(null, 'Failed to initialize end-to-end encryption keys.');
      }
    },
    [deviceName, openSocket, resetSession]
  );

  const approvePeer = useCallback(
    async (request: PendingJoinRequest) => {
      const identity = identityRef.current;
      const kv = activeKeyVersionRef.current;
      const roomKey = roomKeysRef.current.get(kv);
      const code = roomCodeRef.current;
      if (!identity || !roomKey || !code) return;

      try {
        const { wrappedRoomKey, iv } = await wrapRoomKey(
          roomKey,
          identity.keyPair.privateKey,
          request.publicKeyJwk,
          code
        );
        sendJson({
          type: 'approve-peer',
          targetPeerId: request.id,
          wrappedRoomKey,
          iv,
          keyVersion: kv,
        });
        setPendingRequests((prev) => prev.filter((p) => p.id !== request.id));
      } catch {
        setErrorMessage('Failed to encrypt room key for joining device.');
      }
    },
    [sendJson]
  );

  const denyPeer = useCallback(
    (targetPeerId: string) => {
      sendJson({ type: 'deny-peer', targetPeerId });
      setPendingRequests((prev) => prev.filter((p) => p.id !== targetPeerId));
    },
    [sendJson]
  );

  const kickPeer = useCallback(
    async (targetPeerId: string) => {
      sendJson({ type: 'kick-peer', targetPeerId });

      // Rotate room key so removed device cannot decrypt any future transfers
      const identity = identityRef.current;
      const code = roomCodeRef.current;
      if (!identity || !code) return;

      try {
        const nextVersion = activeKeyVersionRef.current + 1;
        const newKey = await generateRoomKey();
        roomKeysRef.current.set(nextVersion, newKey);
        activeKeyVersionRef.current = nextVersion;

        const remaining = peersRef.current.filter(
          (p) => p.id !== targetPeerId && p.id !== peerIdRef.current
        );
        for (const peer of remaining) {
          const { wrappedRoomKey, iv } = await wrapRoomKey(
            newKey,
            identity.keyPair.privateKey,
            peer.publicKeyJwk,
            code
          );
          sendJson({
            type: 'rekey-peer',
            targetPeerId: peer.id,
            wrappedRoomKey,
            iv,
            keyVersion: nextVersion,
          });
        }
      } catch {
        // Non-fatal if rotation fails
      }
    },
    [sendJson]
  );

  const sendText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const kv = activeKeyVersionRef.current;
      const roomKey = roomKeysRef.current.get(kv);
      const code = roomCodeRef.current;
      if (!roomKey || !code) return;

      const msgId = crypto.randomUUID();
      const sentAt = Date.now();
      const payload: DecryptedPayload = { kind: 'text', text: trimmed, sentAt };

      const envelope = await encryptJsonMessage(roomKey, code, msgId, kv, payload);
      sendJson({ type: 'relay', payload: envelope });

      setFeed((prev) => [
        ...prev,
        {
          id: msgId,
          kind: 'text',
          senderId: peerIdRef.current,
          senderName: deviceName,
          isSelf: true,
          sentAt,
          text: trimmed,
        },
      ]);
    },
    [deviceName, sendJson]
  );

  const offerFiles = useCallback(
    async (files: FileList | File[]) => {
      const kv = activeKeyVersionRef.current;
      const roomKey = roomKeysRef.current.get(kv);
      const code = roomCodeRef.current;
      if (!roomKey || !code) return;

      const list = Array.from(files);
      for (const file of list) {
        const msgId = crypto.randomUUID();
        const fileId = crypto.randomUUID();
        const sentAt = Date.now();
        const totalChunks = file.size === 0 ? 0 : Math.ceil(file.size / CHUNK_SIZE);

        localFilesRef.current.set(fileId, file);

        const payload: DecryptedPayload = {
          kind: 'file-offer',
          fileId,
          name: file.name,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          chunkSize: CHUNK_SIZE,
          totalChunks,
          sentAt,
        };

        const envelope = await encryptJsonMessage(roomKey, code, msgId, kv, payload);
        sendJson({ type: 'relay', payload: envelope });

        setFeed((prev) => [
          ...prev,
          {
            id: msgId,
            kind: 'file',
            senderId: peerIdRef.current,
            senderName: deviceName,
            isSelf: true,
            sentAt,
            file: {
              fileId,
              name: file.name,
              size: file.size,
              mimeType: file.type || 'application/octet-stream',
              chunkSize: CHUNK_SIZE,
              totalChunks,
            },
          },
        ]);
      }
    },
    [deviceName, sendJson]
  );

  const downloadFile = useCallback(
    async (item: FeedItem, requestedMode?: 'fs-stream' | 'blob') => {
      if (item.kind !== 'file' || !item.file) return;
      const file = item.file;
      if (file.senderUnavailable) return;

      const transferId = crypto.randomUUID();
      let writable: FileSystemWritableFileStream | null = null;

      // Always prefer direct-to-disk streaming unless blob mode is explicitly requested.
      // Call showSaveFilePicker before any other await to preserve the user gesture.
      if (requestedMode !== 'blob') {
        if (supportsFileSystemAccess()) {
          try {
            const result = await openDiskSaveStream(file.name);
            if (result.status === 'cancelled') {
              return;
            }
            if (result.status === 'opened') {
              writable = result.stream;
            }
          } catch {
            setErrorMessage('Could not open file save dialog on disk.');
            return;
          }
        }

        if (!writable) {
          writable = await openOpfsSaveStream(transferId, file.name, file.mimeType);
        }
      }

      const mode: 'fs-stream' | 'blob' = writable ? 'fs-stream' : 'blob';

      const dl: IncomingTransferState = {
        transferId,
        fileId: file.fileId,
        fromPeerId: item.senderId,
        fileName: file.name,
        mimeType: file.mimeType,
        totalBytes: file.size,
        totalChunks: file.totalChunks,
        mode,
        writable,
        chunks: [],
        expectedIndex: 0,
        bytesReceived: 0,
        startedAt: performance.now(),
        lastUiUpdate: 0,
        cancelled: false,
        completed: false,
        writeChain: Promise.resolve(),
      };

      incomingTransfersRef.current.set(transferId, dl);
      updateTransferState({
        transferId,
        fileId: file.fileId,
        peerId: item.senderId,
        direction: 'download',
        status: 'active',
        mode,
        bytesTransferred: 0,
        totalBytes: file.size,
        bytesPerSecond: 0,
      });

      sendJson({
        type: 'file-request',
        toPeerId: item.senderId,
        transferId,
        fileId: file.fileId,
      });
    },
    [sendJson, updateTransferState]
  );

  const cancelTransfer = useCallback(
    (transferId: string) => {
      const dl = incomingTransfersRef.current.get(transferId);
      if (dl) {
        dl.cancelled = true;
        dl.writable?.abort?.().catch(() => {});
        dl.chunks = [];
        incomingTransfersRef.current.delete(transferId);
        sendJson({
          type: 'file-cancel',
          toPeerId: dl.fromPeerId,
          transferId,
          reason: 'Cancelled by receiver',
        });
        updateTransferState({
          transferId,
          fileId: dl.fileId,
          peerId: dl.fromPeerId,
          direction: 'download',
          status: 'cancelled',
          mode: dl.mode,
          bytesTransferred: dl.bytesReceived,
          totalBytes: dl.totalBytes,
          bytesPerSecond: 0,
          error: 'Cancelled',
        });
        return;
      }

      const out = outgoingTransfersRef.current.get(transferId);
      if (out) {
        out.cancelled = true;
        out.wakeAck?.();
        outgoingTransfersRef.current.delete(transferId);
        sendJson({
          type: 'file-cancel',
          toPeerId: out.toPeerId,
          transferId,
          reason: 'Cancelled by sender',
        });
        updateTransferState({
          transferId,
          fileId: out.fileId,
          peerId: out.toPeerId,
          direction: 'upload',
          status: 'cancelled',
          mode: 'fs-stream',
          bytesTransferred: 0,
          totalBytes: 0,
          bytesPerSecond: 0,
          error: 'Cancelled',
        });
      }
    },
    [sendJson, updateTransferState]
  );

  const leaveSpace = useCallback(() => {
    sendJson({ type: 'leave-room' });
    resetSession(null, null);
  }, [resetSession, sendJson]);

  return {
    phase,
    deviceName,
    setDeviceName: updateDeviceName,
    roomCode,
    peerId,
    isHost,
    peers,
    pendingRequests,
    waitingHostName,
    waitingSafetyCode,
    feed,
    transfers,
    errorMessage,
    setErrorMessage,
    statusNotice,
    setStatusNotice,
    cryptoSupported,
    fsAccessSupported,
    createSpace,
    joinSpace,
    approvePeer,
    denyPeer,
    kickPeer,
    sendText,
    offerFiles,
    downloadFile,
    cancelTransfer,
    leaveSpace,
  };
}
