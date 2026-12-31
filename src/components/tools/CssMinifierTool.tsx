'use client';

import { useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import { beautifyCSS, minifyCSS } from '@/lib/tools/css-minifier';

const SAMPLE_CSS = `/* Card component */
.card {
  margin: 0px auto;
  padding: 16px 24px;
  border-radius: 12px;
  background-color: #0f172a;
}

.card > .title {
  font-size: 1.25rem;
  color: #f8fafc;
}`;

export function CssMinifierTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [stats, setStats] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleMinify = (text = input) => {
    const out = minifyCSS(text);
    setOutput(out);
    if (text.length > 0) {
      const saved = text.length - out.length;
      const pct = ((saved / text.length) * 100).toFixed(1);
      setStats(`Minified: ${text.length} → ${out.length} bytes (saved ${saved} bytes, ${pct}%).`);
    } else {
      setStats(null);
    }
  };

  const handleBeautify = () => {
    const out = beautifyCSS(input);
    setOutput(out);
    setStats(`Beautified: ${out.length} bytes.`);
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
          onClick={() => handleMinify()}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          Minify CSS
        </button>
        <button
          type="button"
          onClick={handleBeautify}
          className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700"
        >
          Beautify CSS
        </button>
        <button
          type="button"
          onClick={() => {
            setInput(SAMPLE_CSS);
            handleMinify(SAMPLE_CSS);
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
            setStats(null);
          }}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-400 ring-1 ring-slate-800 transition hover:text-white"
        >
          Clear
        </button>
      </div>

      {stats && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200"
        >
          {stats}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="css-input" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              CSS Input
            </label>
            <span className="text-xs text-slate-500">{input.length} chars</span>
          </div>
          <textarea
            id="css-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste CSS to minify or beautify..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="css-output" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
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
            id="css-output"
            value={output}
            readOnly
            rows={12}
            spellCheck={false}
            placeholder="Processed CSS appears here..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-emerald-100 placeholder:text-slate-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
