'use client';

import {
  ClipboardEvent,
  DragEvent,
  FormEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Check,
  Copy,
  Download,
  File as FileIcon,
  HardDrive,
  Lock,
  LogOut,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  Upload,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { formatBytes, formatSpeed, formatTime } from '@/lib/device';
import {
  FeedItem,
  PeerInfo,
  PendingJoinRequest,
  TransferProgress,
} from '@/lib/protocol';
import dynamic from 'next/dynamic';
import { PendingRequests } from '@/components/PendingRequests';
import { PwaInstallButton } from '@/components/PwaRegistrar';

const ShareModal = dynamic(
  () => import('@/components/ShareModal').then((mod) => mod.ShareModal),
  { ssr: false }
);

interface SpaceViewProps {
  roomCode: string;
  peerId: string;
  isHost: boolean;
  peers: PeerInfo[];
  pendingRequests: PendingJoinRequest[];
  feed: FeedItem[];
  transfers: Record<string, TransferProgress>;
  fsAccessSupported: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onApprovePeer: (req: PendingJoinRequest) => void;
  onDenyPeer: (peerId: string) => void;
  onKickPeer: (peerId: string) => void;
  onSendText: (text: string) => Promise<void>;
  onOfferFiles: (files: FileList | File[]) => Promise<void>;
  onDownloadFile: (item: FeedItem, mode?: 'fs-stream' | 'blob') => Promise<void>;
  onCancelTransfer: (transferId: string) => void;
  onLeaveSpace: () => void;
}

export function SpaceView({
  roomCode,
  peerId,
  isHost,
  peers,
  pendingRequests,
  feed,
  transfers,
  fsAccessSupported,
  errorMessage,
  onDismissError,
  onApprovePeer,
  onDenyPeer,
  onKickPeer,
  onSendText,
  onOfferFiles,
  onDownloadFile,
  onCancelTransfer,
  onLeaveSpace,
}: SpaceViewProps) {
  const [draftText, setDraftText] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [showPeers, setShowPeers] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [prevPendingIds, setPrevPendingIds] = useState<string[]>(() =>
    pendingRequests.map((req) => req.id)
  );

  // Dismiss the QR modal when a new join request brings up the permission panel
  const currentPendingIds = pendingRequests.map((req) => req.id);
  if (
    currentPendingIds.length !== prevPendingIds.length ||
    currentPendingIds.some((id, index) => id !== prevPendingIds[index])
  ) {
    const prevIdSet = new Set(prevPendingIds);
    if (isHost && showShare && currentPendingIds.some((id) => !prevIdSet.has(id))) {
      setShowShare(false);
    }
    setPrevPendingIds(currentPendingIds);
  }

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [feed.length]);

  const transfersByFile = useMemo(() => {
    const map: Record<string, TransferProgress[]> = {};
    for (const tr of Object.values(transfers)) {
      if (!map[tr.fileId]) map[tr.fileId] = [];
      map[tr.fileId].push(tr);
    }
    return map;
  }, [transfers]);

  const peerNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of peers) map[p.id] = p.deviceName;
    return map;
  }, [peers]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItemId(id);
      setTimeout(() => setCopiedItemId(null), 1600);
    } catch {
      // ignore
    }
  };

  const submitDraft = async () => {
    const text = draftText.trim();
    if (!text) return;
    setDraftText('');
    await onSendText(text);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitDraft();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitDraft();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      void onOfferFiles(files);
    }
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    if (e.dataTransfer?.types?.includes('Files')) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      void onOfferFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="relative flex h-dvh flex-col bg-[#090d16]"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Drag-and-drop Overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-6 backdrop-blur-sm">
          <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-emerald-400 bg-emerald-500/10 px-10 py-12 text-center">
            <Upload className="mb-3 h-12 w-12 text-emerald-400" />
            <p className="text-lg font-semibold text-white">Drop files to share (E2E Encrypted)</p>
            <p className="mt-1 text-sm text-slate-400">
              Files stay on your device until a peer clicks Download.
            </p>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="safe-top z-20 shrink-0 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          {/* Left: Room Code + Share */}
          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25 sm:flex">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <div className="flex items-center overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900">
              <button
                type="button"
                onClick={() => setShowShare(true)}
                title="Show QR code & invite link"
                className="flex items-center gap-2 px-2.5 py-1.5 text-left transition hover:bg-slate-800 sm:px-3"
              >
                <QrCode className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="font-code text-sm font-bold tracking-[0.16em] text-white sm:text-base">
                  {roomCode}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCopyCode}
                title="Copy 6-character code"
                className="border-l border-slate-700/80 px-2.5 py-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <span className="hidden items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/20 md:inline-flex">
              <Lock className="h-3 w-3" />
              E2E Encrypted
            </span>
          </div>

          {/* Right: Peers, PWA Install, Leave */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:block">
              <PwaInstallButton />
            </div>

            <button
              type="button"
              onClick={() => setShowPeers(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 sm:px-3"
            >
              <Users className="h-3.5 w-3.5 text-cyan-400" />
              <span>{peers.length}</span>
              <span className="hidden sm:inline">
                {peers.length === 1 ? 'Device' : 'Devices'}
              </span>
            </button>

            <button
              type="button"
              onClick={onLeaveSpace}
              title={isHost ? 'Close space for everyone' : 'Leave space'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 sm:px-3"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isHost ? 'Close' : 'Leave'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Host Allow/Deny Join Request Banner */}
      {isHost && (
        <PendingRequests
          requests={pendingRequests}
          onApprove={onApprovePeer}
          onDeny={onDenyPeer}
        />
      )}

      {/* Inline Error Banner */}
      {errorMessage && (
        <div className="border-b border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 sm:px-6">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="font-semibold text-rose-300 underline hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Scrollable Transfer Feed */}
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-3">
          {feed.length === 0 ? (
            <div className="my-auto flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-white">
                {peers.length <= 1
                  ? 'Space ready — invite another device'
                  : 'Encrypted space connected'}
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
                {peers.length <= 1
                  ? `Share code ${roomCode} or scan the QR code from your phone or computer. When they request to join, Allow / Deny buttons will appear at the top.`
                  : 'Send encrypted text snippets, paste images, or drag & drop files of any size. Large files (500MB+) stream straight to disk on supported browsers.'}
              </p>
              {peers.length <= 1 && (
                <button
                  type="button"
                  onClick={() => setShowShare(true)}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25"
                >
                  <QrCode className="h-4 w-4" />
                  Show QR Code &amp; Invite Link
                </button>
              )}
            </div>
          ) : (
            feed.map((item) => {
              const itemTransfers =
                item.kind === 'file' && item.file ? transfersByFile[item.file.fileId] ?? [] : [];
              const activeDownload = itemTransfers.find(
                (t) => t.direction === 'download' && t.status === 'active'
              );
              const fileMeta = item.file;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col ${item.isSelf ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 px-1 text-[11px] text-slate-500">
                    <span className="font-medium text-slate-400">
                      {item.isSelf ? 'You' : item.senderName}
                    </span>
                    <span>{formatTime(item.sentAt)}</span>
                  </div>

                  {item.kind === 'text' && item.text !== undefined && (
                    <div
                      className={`group relative max-w-[90%] rounded-2xl border px-4 py-3 sm:max-w-[78%] ${
                        item.isSelf
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-slate-100'
                          : 'border-slate-800 bg-slate-900/90 text-slate-100'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {item.text}
                      </p>
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(item.id, item.text || '')}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-950/50 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-950 hover:text-white"
                        >
                          {copiedItemId === item.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {item.kind === 'file' && fileMeta && (
                    <div
                      className={`w-full max-w-[94%] rounded-2xl border p-3.5 sm:max-w-md ${
                        item.isSelf
                          ? 'border-cyan-500/25 bg-cyan-500/[0.08]'
                          : 'border-slate-800 bg-slate-900/90'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-cyan-300">
                          <FileIcon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-white" title={fileMeta.name}>
                            {fileMeta.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                            <span>{formatBytes(fileMeta.size)}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-emerald-400/90">
                              <Lock className="h-3 w-3" />
                              AES-256-GCM
                            </span>
                            {fsAccessSupported && !item.isSelf && (
                              <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
                                Disk Stream
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Receiver Download Buttons */}
                      {!item.isSelf && (
                        <div className="mt-3">
                          {fileMeta.senderUnavailable ? (
                            <div className="rounded-lg bg-slate-800/80 px-3 py-1.5 text-xs text-slate-400">
                              Sender left the space — file unavailable
                            </div>
                          ) : !activeDownload ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void onDownloadFile(item)}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
                              >
                                {fsAccessSupported ? (
                                  <>
                                    <HardDrive className="h-3.5 w-3.5" />
                                    Save to Disk
                                  </>
                                ) : (
                                  <>
                                    <Download className="h-3.5 w-3.5" />
                                    Download
                                  </>
                                )}
                              </button>
                            </div>
                          ) : null}

                          {!fsAccessSupported && fileMeta.size >= 250 * 1024 * 1024 && !activeDownload && (
                            <p className="mt-2 text-[11px] text-amber-300/80">
                              Tip: Direct disk streaming isn&apos;t supported on this browser; very
                              large files download via browser memory.
                            </p>
                          )}
                        </div>
                      )}

                      {/* Sender status hint */}
                      {item.isSelf && itemTransfers.length === 0 && (
                        <p className="mt-2.5 text-[11px] text-slate-400">
                          Ready — streams encrypted chunks on demand when peers click Download.
                        </p>
                      )}

                      {/* Active / Completed Transfer Progress Bars */}
                      {itemTransfers.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {itemTransfers.map((tr) => {
                            const pct =
                              tr.totalBytes > 0
                                ? Math.min(100, Math.round((tr.bytesTransferred / tr.totalBytes) * 100))
                                : tr.status === 'done'
                                  ? 100
                                  : 0;

                            return (
                              <div
                                key={tr.transferId}
                                className="rounded-xl border border-slate-800 bg-slate-950/75 p-2.5 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-medium text-slate-300">
                                    {tr.direction === 'upload'
                                      ? `Sending to ${peerNameById[tr.peerId] ?? 'Device'}`
                                      : tr.mode === 'fs-stream'
                                        ? 'Streaming to disk'
                                        : 'Downloading'}
                                  </span>
                                  <div className="flex shrink-0 items-center gap-2">
                                    {tr.status === 'active' && tr.bytesPerSecond > 0 && (
                                      <span className="font-code text-[11px] text-cyan-300">
                                        {formatSpeed(tr.bytesPerSecond)}
                                      </span>
                                    )}
                                    {tr.status === 'active' && (
                                      <button
                                        type="button"
                                        onClick={() => onCancelTransfer(tr.transferId)}
                                        className="rounded px-1.5 py-0.5 text-[11px] text-rose-300 hover:bg-rose-500/15"
                                      >
                                        Cancel
                                      </button>
                                    )}
                                    {tr.status === 'done' && (
                                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                                        <Check className="h-3.5 w-3.5" />
                                        {tr.direction === 'upload' ? 'Sent' : 'Saved'}
                                      </span>
                                    )}
                                    {(tr.status === 'error' || tr.status === 'cancelled') && (
                                      <span className="text-rose-400">
                                        {tr.error || 'Cancelled'}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                                  <div
                                    className={`h-full rounded-full transition-all duration-150 ${
                                      tr.status === 'done'
                                        ? 'bg-emerald-400'
                                        : tr.status === 'error' || tr.status === 'cancelled'
                                          ? 'bg-rose-500'
                                          : 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>

                                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                                  <span>
                                    {formatBytes(tr.bytesTransferred)} / {formatBytes(tr.totalBytes)}
                                  </span>
                                  <span className="font-code">{pct}%</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={feedEndRef} />
        </div>
      </main>

      {/* Bottom Sticky Composer */}
      <footer className="safe-bottom shrink-0 border-t border-slate-800/90 bg-slate-950/95 px-3 pt-2.5 backdrop-blur-md sm:px-6">
        <form
          onSubmit={handleFormSubmit}
          className="mx-auto flex max-w-4xl items-end gap-2"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                void onOfferFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Share files (E2E encrypted)"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900 text-slate-300 transition hover:border-cyan-500/50 hover:bg-slate-800 hover:text-cyan-300 active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </button>

          <textarea
            rows={1}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            onPaste={handlePaste}
            placeholder="Type text/links..."
            className="max-h-36 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-500/60"
          />

          <button
            type="submit"
            disabled={!draftText.trim()}
            title="Send encrypted text"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </footer>

      {/* Share / QR Modal */}
      {showShare && <ShareModal roomCode={roomCode} onClose={() => setShowShare(false)} />}

      {/* Connected Devices Modal */}
      {showPeers && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowPeers(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-cyan-400" />
                <h2 className="text-base font-semibold text-white">
                  Approved Devices ({peers.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPeers(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto">
              {peers.map((peer) => {
                const isSelf = peer.id === peerId;
                return (
                  <div
                    key={peer.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-white">
                          {peer.deviceName}
                        </span>
                        {peer.isHost && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                            Host
                          </span>
                        )}
                        {isSelf && (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                            You
                          </span>
                        )}
                      </div>
                    </div>

                    {isHost && !isSelf && (
                      <button
                        type="button"
                        onClick={() => onKickPeer(peer.id)}
                        title="Remove device and rotate room encryption key"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {isHost && (
              <p className="mt-3 text-[11px] text-slate-500">
                Removing a device immediately rotates the AES-256-GCM room key for remaining
                devices.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
