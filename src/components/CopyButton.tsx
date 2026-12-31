'use client';

import { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';

export function CopyIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="12" height="13" rx="2" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

export function CheckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

interface CopyIconButtonProps {
  value: string;
  label: string;
  disabled?: boolean;
  onCopied?: () => void;
}

export function CopyIconButton({ value, label, disabled = false, onCopied }: CopyIconButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (disabled) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopied(false);
    const ok = await copyToClipboard(value);
    if (!ok) return;
    setCopied(true);
    onCopied?.();
    timerRef.current = setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      title={copied ? 'Copied' : 'Copy'}
      aria-label={`${copied ? 'Copied' : 'Copy'} ${label}`}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition active:scale-95 disabled:opacity-30 ${
        copied
          ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
      }`}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </button>
  );
}

interface CopyActionButtonProps {
  getValue: () => string;
  label: string;
  copiedLabel?: string;
  disabled?: boolean;
  className?: string;
  onCopied?: () => void;
}

export function CopyActionButton({
  getValue,
  label,
  copiedLabel = 'Copied!',
  disabled = false,
  className = '',
  onCopied,
}: CopyActionButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (disabled) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopied(false);
    const ok = await copyToClipboard(getValue());
    if (!ok) return;
    setCopied(true);
    onCopied?.();
    timerRef.current = setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition active:scale-[0.98] disabled:opacity-40 ${
        copied
          ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
          : 'bg-slate-800 text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 hover:text-white'
      } ${className}`}
    >
      {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
