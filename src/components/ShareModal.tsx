'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Link2, QrCode, X } from 'lucide-react';

interface ShareModalProps {
  roomCode: string;
  onClose: () => void;
}

export function ShareModal({ roomCode, onClose }: ShareModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/temp-file-transfer/?join=${encodeURIComponent(roomCode)}`
      : `/temp-file-transfer/?join=${encodeURIComponent(roomCode)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(inviteUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#090d16',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [inviteUrl]);

  const copyText = async (text: string, which: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-semibold text-white">Invite Devices</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Big Room Code */}
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-center">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            6-Character Code (Case-Sensitive)
          </div>
          <div className="font-code mt-1.5 select-all text-3xl font-bold tracking-[0.26em] text-emerald-300">
            {roomCode}
          </div>
        </div>

        {/* Local QR Code */}
        <div className="mt-4 flex justify-center">
          <div className="overflow-hidden rounded-2xl bg-white p-2.5 shadow-lg">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrDataUrl} alt={`QR code for space ${roomCode}`} className="h-48 w-48" />
            ) : (
              <div className="flex h-48 w-48 items-center justify-center text-xs text-slate-500">
                Generating QR...
              </div>
            )}
          </div>
        </div>

        <p className="mt-3 text-center text-xs text-slate-400">
          Scan with your phone or enter the code. Every device still requires your{' '}
          <span className="font-medium text-emerald-400">Allow</span> approval.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => copyText(roomCode, 'code')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700"
          >
            {copiedCode ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Code
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => copyText(inviteUrl, 'link')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" />
                Copy Link
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
