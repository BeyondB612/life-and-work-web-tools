'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Laptop,
  Plus,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ROOM_CODE_REGEX } from '@/lib/device';
import { PwaInstallButton } from '@/components/PwaRegistrar';
import { ToolDirectory } from '@/components/ToolDirectory';

interface LandingViewProps {
  deviceName: string;
  onDeviceNameChange: (name: string) => void;
  initialJoinCode: string;
  connecting: boolean;
  cryptoSupported: boolean;
  errorMessage: string | null;
  statusNotice: string | null;
  onDismissAlerts: () => void;
  onCreateSpace: (name: string) => void;
  onJoinSpace: (code: string, name: string) => void;
}

export function LandingView({
  deviceName,
  onDeviceNameChange,
  initialJoinCode,
  connecting,
  cryptoSupported,
  errorMessage,
  statusNotice,
  onDismissAlerts,
  onCreateSpace,
  onJoinSpace,
}: LandingViewProps) {
  const [joinCode, setJoinCode] = useState(initialJoinCode);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(initialJoinCode);
    }
  }, [initialJoinCode]);

  const handleCodeInput = (raw: string) => {
    // Allow only 0-9A-Za-z, preserve exact case, max 6 chars
    const cleaned = raw.replace(/[^0-9A-Za-z]/g, '').slice(0, 6);
    setJoinCode(cleaned);
    if (errorMessage) onDismissAlerts();
  };

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ROOM_CODE_REGEX.test(joinCode) || connecting) return;
    onJoinSpace(joinCode, deviceName);
  };

  const isCodeReady = ROOM_CODE_REGEX.test(joinCode);

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#090d16]">
      {/* Subtle radial glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_65%)]"
      />

      {/* Top Navigation */}
      <header className="safe-top relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400/20 to-cyan-500/20 ring-1 ring-emerald-400/30">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-white">File Transfter</span>
            <span className="ml-2 hidden rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/20 sm:inline">
              E2EE
            </span>
          </div>
        </div>
        <PwaInstallButton />
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 pb-10 pt-2 sm:px-6">
        <div className="mx-auto mb-7 max-w-xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Encrypted text &amp; file transfer
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400 sm:text-base">
            Create an ephemeral space, share the 6-character code, approve devices with one tap, and
            stream encrypted text or large files directly across mobile and desktop.
          </p>
        </div>

        {/* Non-HTTPS Web Crypto Warning */}
        {!cryptoSupported && (
          <div className="mx-auto mb-5 flex w-full max-w-2xl items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold">HTTPS Required for End-to-End Encryption</p>
              <p className="mt-0.5 text-xs text-amber-200/80">
                Browsers disable the Web Crypto API on insecure HTTP origins (other than localhost).
                Serve File Transfter behind HTTPS via your reverse proxy to enable encryption and PWA
                install.
              </p>
            </div>
          </div>
        )}

        {/* Alerts */}
        {errorMessage && (
          <div className="mx-auto mb-5 flex w-full max-w-2xl items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onDismissAlerts}
              className="text-xs font-medium text-rose-300 underline hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {statusNotice && (
          <div className="mx-auto mb-5 flex w-full max-w-2xl items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-sm text-slate-200">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={onDismissAlerts}
              className="text-xs font-medium text-slate-400 underline hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Device Name Bar */}
        <div className="mx-auto mb-5 w-full max-w-2xl">
          <label className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 focus-within:border-emerald-500/50">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <Laptop className="hidden h-4 w-4 sm:inline" />
              <Smartphone className="h-4 w-4 sm:hidden" />
              This device:
            </span>
            <input
              type="text"
              value={deviceName}
              maxLength={48}
              onChange={(e) => onDeviceNameChange(e.target.value)}
              placeholder="e.g. Danny's iPhone"
              className="min-w-0 flex-1 bg-transparent text-sm font-medium text-white outline-none placeholder:text-slate-500"
            />
          </label>
        </div>

        {/* Create & Join Cards */}
        <div className="mx-auto grid w-full max-w-2xl gap-4 sm:grid-cols-2">
          {/* Create Space */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
            <div>
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                  <Plus className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-semibold text-white">Create a Space</h2>
              </div>
              <p className="mt-3 text-sm text-slate-400">
                Generate a fresh 6-character code and room key. You control who enters with Allow /
                Deny approval.
              </p>
            </div>
            <button
              type="button"
              disabled={connecting || !cryptoSupported}
              onClick={() => onCreateSpace(deviceName)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/15 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{connecting ? 'Creating...' : 'Create Space'}</span>
            </button>
          </div>

          {/* Join Space */}
          <form
            onSubmit={handleJoinSubmit}
            className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl"
          >
            <div>
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
                  <ArrowRight className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-semibold text-white">Join a Space</h2>
              </div>
              <p className="mt-3 text-sm text-slate-400">
                Enter the 6-character code (case-sensitive).
              </p>

              <div className="mt-4">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => handleCodeInput(e.target.value)}
                  placeholder="Ab3Xy9"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  maxLength={6}
                  aria-label="6-character room code"
                  className="font-code w-full rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-3 text-center text-2xl font-bold tracking-[0.28em] text-white outline-none transition placeholder:tracking-[0.2em] placeholder:text-slate-600 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!isCodeReady || connecting || !cryptoSupported}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>{connecting ? 'Requesting...' : 'Request to Join'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Feature Highlights */}
        <div className="mx-auto mt-8 w-full max-w-2xl rounded-xl border border-slate-800/80 bg-slate-900/40 px-5 py-4">
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-400 marker:text-emerald-400">
            <li>
              <span className="font-medium text-slate-200">Fully encrypted on the client</span>{' '}
              (AES-256-GCM + ECDH P-256) with no server storage.
            </li>
            <li>
              <span className="font-medium text-slate-200">Host Allow / Deny gate</span> — every
              joining device must be explicitly approved by the host.
            </li>
            <li>
              <span className="font-medium text-slate-200">Large file secure transfer</span> —
              streams encrypted chunks directly to disk on desktop and mobile.
            </li>
          </ul>
        </div>
      </main>
      <ToolDirectory currentTool="temp-file-transfer" />
    </div>
  );
}
