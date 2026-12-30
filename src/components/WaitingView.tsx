'use client';

import { Loader2, Shield, X } from 'lucide-react';

interface WaitingViewProps {
  roomCode: string;
  hostDeviceName: string;
  safetyCode: string;
  onCancel: () => void;
}

export function WaitingView({
  roomCode,
  hostDeviceName,
  safetyCode,
  onCancel,
}: WaitingViewProps) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#090d16] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 ring-1 ring-cyan-500/30">
          <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
        </div>

        <h1 className="text-xl font-semibold text-white">Waiting for Host Approval</h1>
        <p className="mt-2 text-sm text-slate-400">
          Ask <span className="font-medium text-slate-200">{hostDeviceName}</span> to click{' '}
          <span className="font-semibold text-emerald-400">Allow</span> on their screen.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Space Code
            </div>
            <div className="font-code mt-1 text-lg font-bold tracking-[0.18em] text-white">
              {roomCode}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium uppercase tracking-wider text-emerald-400/80">
              <Shield className="h-3 w-3" />
              Safety Code
            </div>
            <div className="font-code mt-1 text-lg font-bold tracking-wider text-emerald-300">
              {safetyCode || '...'}
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Confirm the Safety Code matches on the host&apos;s approval prompt to verify end-to-end
          key exchange.
        </p>

        <button
          type="button"
          onClick={onCancel}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
          Cancel Request
        </button>
      </div>
    </div>
  );
}
