'use client';

import { useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import { b64Decode, b64Encode } from '@/lib/tools/base64';

const SAMPLE_TEXT = 'Hello, World! 🚀 UTF-8 & Base64 ready.';

export function Base64Tool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [urlSafe, setUrlSafe] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleEncode = () => {
    try {
      const encoded = b64Encode(input, urlSafe);
      setOutput(encoded);
      setStatus({ kind: 'ok', text: `Encoded ${input.length} chars → ${encoded.length} Base64 chars.` });
    } catch (e) {
      setStatus({ kind: 'err', text: e instanceof Error ? e.message : 'Failed to encode input.' });
    }
  };

  const handleDecode = () => {
    try {
      const decoded = b64Decode(input);
      setOutput(decoded);
      setStatus({ kind: 'ok', text: `Decoded ${input.trim().length} chars → ${decoded.length} UTF-8 chars.` });
    } catch (e) {
      setStatus({
        kind: 'err',
        text: e instanceof Error ? `Invalid Base64 input: ${e.message}` : 'Invalid Base64 input.',
      });
    }
  };

  const handleSwap = () => {
    setInput(output);
    setOutput(input);
    setStatus(null);
  };

  const handleCopy = async () => {
    if (!output) return;
    if (await copyToClipboard(output)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleEncode}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          Encode → Base64
        </button>
        <button
          type="button"
          onClick={handleDecode}
          className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700"
        >
          Decode → Text
        </button>
        <button
          type="button"
          onClick={handleSwap}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-300 ring-1 ring-slate-800 transition hover:border-slate-700 hover:text-white"
        >
          Swap ⇄
        </button>
        <button
          type="button"
          onClick={() => {
            setInput(SAMPLE_TEXT);
            setOutput(b64Encode(SAMPLE_TEXT, urlSafe));
            setStatus({ kind: 'ok', text: 'Loaded sample text and encoded.' });
          }}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-300 ring-1 ring-slate-800 transition hover:text-white"
        >
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setInput('');
            setOutput('');
            setStatus(null);
          }}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-400 ring-1 ring-slate-800 transition hover:text-white"
        >
          Clear
        </button>

        <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={urlSafe}
            onChange={(e) => setUrlSafe(e.target.checked)}
            className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-emerald-500"
          />
          URL-safe (-, _, no =)
        </label>
      </div>

      {status && (
        <div
          role={status.kind === 'err' ? 'alert' : 'status'}
          className={`rounded-xl border px-3.5 py-2.5 text-xs ${
            status.kind === 'err'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="b64-input" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Input
            </label>
            <span className="text-xs text-slate-500">{input.length} chars</span>
          </div>
          <textarea
            id="b64-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            spellCheck={false}
            placeholder="Paste plain text or Base64 (standard, URL-safe, or %-escaped)..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="b64-output" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Output
            </label>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!output}
              className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <textarea
            id="b64-output"
            value={output}
            readOnly
            rows={10}
            spellCheck={false}
            placeholder="Result appears here..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-emerald-100 placeholder:text-slate-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
