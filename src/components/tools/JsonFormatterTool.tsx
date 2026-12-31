'use client';

import { useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import { formatJSON, minifyJSON } from '@/lib/tools/json-formatter';

const SAMPLE_JSON =
  '{"name":"Web Tools","version":2,"offline":true,"features":["format","minify","validate"],"meta":{"latencyMs":0,"privacy":"client-only"}}';

export function JsonFormatterTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const resolveIndent = () => (indent === 'tab' ? '\t' : Number(indent));

  const handleFormat = (text = input) => {
    const res = formatJSON(text, resolveIndent());
    if (!res.ok) {
      const loc = res.line !== null && res.col !== null ? ` (line ${res.line}, col ${res.col})` : '';
      setStatus({ kind: 'err', text: `${res.error}${loc}` });
      return;
    }
    setOutput(res.output);
    setStatus({ kind: 'ok', text: `Valid JSON — formatted (${res.output.length} chars).` });
  };

  const handleMinify = () => {
    const res = minifyJSON(input);
    if (!res.ok) {
      const loc = res.line !== null && res.col !== null ? ` (line ${res.line}, col ${res.col})` : '';
      setStatus({ kind: 'err', text: `${res.error}${loc}` });
      return;
    }
    setOutput(res.output);
    const saved = Math.max(0, input.length - res.output.length);
    setStatus({ kind: 'ok', text: `Valid JSON — minified (${res.output.length} chars, saved ${saved}).` });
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
          onClick={() => handleFormat()}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          Format &amp; Validate
        </button>
        <button
          type="button"
          onClick={handleMinify}
          className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700"
        >
          Minify
        </button>
        <button
          type="button"
          onClick={() => {
            setInput(SAMPLE_JSON);
            handleFormat(SAMPLE_JSON);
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

        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="json-indent" className="text-xs text-slate-400">
            Indent
          </label>
          <select
            id="json-indent"
            value={indent}
            onChange={(e) => setIndent(e.target.value as '2' | '4' | 'tab')}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tab</option>
          </select>
        </div>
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
            <label htmlFor="json-input" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              JSON Input
            </label>
            <span className="text-xs text-slate-500">{input.length} chars</span>
          </div>
          <textarea
            id="json-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            placeholder='{"paste": "your JSON here"}'
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="json-output" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Formatted Output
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
            id="json-output"
            value={output}
            readOnly
            rows={12}
            spellCheck={false}
            placeholder="Formatted JSON appears here..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-emerald-100 placeholder:text-slate-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
