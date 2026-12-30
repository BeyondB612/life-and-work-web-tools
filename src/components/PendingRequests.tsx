'use client';

import { Check, ShieldAlert, UserPlus, X } from 'lucide-react';
import { PendingJoinRequest } from '@/lib/protocol';

interface PendingRequestsProps {
  requests: PendingJoinRequest[];
  onApprove: (request: PendingJoinRequest) => void;
  onDeny: (peerId: string) => void;
}

export function PendingRequests({ requests, onApprove, onDeny }: PendingRequestsProps) {
  if (requests.length === 0) return null;

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/[0.07] px-4 py-3 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
          <UserPlus className="h-4 w-4" />
          <span>
            {requests.length === 1
              ? '1 Device Requesting to Join'
              : `${requests.length} Devices Requesting to Join`}
          </span>
        </div>

        {requests.map((req) => (
          <div
            key={req.id}
            className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-slate-900/95 p-3.5 shadow-lg sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{req.deviceName}</div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldAlert className="h-3.5 w-3.5 text-emerald-400" />
                <span>Safety Code:</span>
                <span className="font-code rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">
                  {req.safetyCode}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onDeny(req.id)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 active:scale-[0.98] sm:flex-initial"
              >
                <X className="h-4 w-4" />
                Deny
              </button>
              <button
                type="button"
                onClick={() => onApprove(req)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98] sm:flex-initial"
              >
                <Check className="h-4 w-4" />
                Allow
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
