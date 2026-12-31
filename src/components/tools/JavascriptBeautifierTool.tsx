'use client';

import { useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import { beautifyJS } from '@/lib/tools/javascript-beautifier';

const SAMPLE_JS =
  'function greet(items){const out=[];for(let i=0;i<items.length;i++){if(items[i]!==null){out.push(`Hi ${items[i]}!`);}}return out;}';

export function JavascriptBeautifierTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);

  const handleBeautify = (text = input) => {
    setOutput(text.trim() ? beautifyJS(text) : '');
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
          onClick={() => handleBeautify()}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          Beautify JS
        </button>
        <button
          type="button"
          onClick={() => {
            setInput(SAMPLE_JS);
            handleBeautify(SAMPLE_JS);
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
          }}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-400 ring-1 ring-slate-800 transition hover:text-white"
        >
          Clear
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="js-input" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              JavaScript Input
            </label>
            <span className="text-xs text-slate-500">{input.length} chars</span>
          </div>
          <textarea
            id="js-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste minified or unformatted JavaScript..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="js-output" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Beautified JavaScript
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
            id="js-output"
            value={output}
            readOnly
            rows={12}
            spellCheck={false}
            placeholder="Formatted JavaScript appears here..."
            className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm text-emerald-100 placeholder:text-slate-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
