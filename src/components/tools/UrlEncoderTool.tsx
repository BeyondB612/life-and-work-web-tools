'use client';

import { useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import { urlDecode, urlEncode } from '@/lib/tools/url-encoder';

const SAMPLE_URL = 'https://example.com/search?q=hello world&lang=中文&tag=a+b#section';

export function UrlEncoderTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleEncode = (text = input) => {
    const out = urlEncode(text);
    setOutput(out);
    setStatus({ kind: 'ok', text: `Encoded ${text.length} chars → ${out.length} chars.` });
  };

  const handleDecode = () => {
    const res = urlDecode(input);
    if (!res.ok) {
      setStatus({ kind: 'err', text: `Malformed percent encoding: ${res.error}` });
      return;
    }
    setOutput(res.output);
    setStatus({ kind: 'ok', text: `Decoded ${input.length} chars → ${res.output.length} chars.` });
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
          onClick={() => handleEncode()}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          URL Encode
        </button>
        <button
          type="button"
          onClick={handleDecode}
          className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700"
        >
          URL Decode
        </button>
        <button
          type="button"
          onClick={handleSwap}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-300 ring-1 ring-slate-800 transition hover:text-white"
        >
          Swap ⇄
        </button>
        <button
          type="button"
          onClick={() => {
            setInput(SAMPLE_URL);
            handleEncode(SAMPLE_URL);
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
            <label htmlFor="url-input" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Input
            </label>
            <span className="text-xs text-slate-500">{input.length} chars</span>
          </div>
          <textarea
            id="url-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            spellCheck={false}
            placeholder="Paste URL, query parameter, or percent-encoded text..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="url-output" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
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
            id="url-output"
            value={output}
            readOnly
            rows={10}
            spellCheck={false}
            placeholder="Encoded or decoded output appears here..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-emerald-100 placeholder:text-slate-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
