'use client';

import { useRef, useState } from 'react';
import { copyToClipboard } from '@/lib/clipboard';
import {
  escapeText,
  unescapeText,
  updateNewlineBreaks,
  type NewlineBreak,
  type TextSelection,
} from '@/lib/tools/escape-text';

const SAMPLE_ESCAPED = 'Line 1\\r\\nLine 2 with "quotes" and \\\\ backslash\\t(tab)';

export function EscapeTextTool() {
  const [text, setText] = useState('');
  const [breaks, setBreaks] = useState<NewlineBreak[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const selectionRef = useRef<TextSelection | null>(null);

  const captureSelection = (el: HTMLTextAreaElement) => {
    selectionRef.current = { start: el.selectionStart, end: el.selectionEnd };
  };

  const handleChange = (nextValue: string) => {
    if (!nextValue) {
      setBreaks([]);
    } else if (breaks.length > 0) {
      setBreaks((prev) => updateNewlineBreaks(text, nextValue, prev, selectionRef.current));
    }
    setText(nextValue);
  };

  const handleEscape = () => {
    const escaped = escapeText(text, breaks);
    setText(escaped);
    setBreaks([]);
    setStatus('Escaped one layer in place.');
  };

  const handleUnescape = () => {
    const result = unescapeText(text, breaks);
    setText(result.text);
    setBreaks(result.breaks);
    setStatus('Unescaped one layer in place.');
  };

  const handleCopy = async () => {
    if (!text) return;
    if (await copyToClipboard(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleEscape}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          Escape
        </button>
        <button
          type="button"
          onClick={handleUnescape}
          className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700"
        >
          Unescape
        </button>
        <button
          type="button"
          onClick={handleCopy}
          disabled={!text}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-200 ring-1 ring-slate-800 transition hover:text-white disabled:opacity-40"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={() => {
            setText(SAMPLE_ESCAPED);
            setBreaks([]);
            setStatus('Loaded sample escaped text — click Unescape or Escape.');
          }}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-300 ring-1 ring-slate-800 transition hover:text-white"
        >
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setText('');
            setBreaks([]);
            setStatus(null);
          }}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-slate-400 ring-1 ring-slate-800 transition hover:text-white"
        >
          Clear
        </button>
      </div>

      {status && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200"
        >
          {status}
        </div>
      )}

      <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="escape-input" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Text (Edited in place)
          </label>
          <span className="text-xs text-slate-500">{text.length} chars</span>
        </div>
        <textarea
          id="escape-input"
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          onSelect={(e) => captureSelection(e.currentTarget)}
          onKeyDown={(e) => captureSelection(e.currentTarget)}
          onMouseDown={(e) => captureSelection(e.currentTarget)}
          rows={14}
          spellCheck={false}
          placeholder="Paste raw or escaped text here, then click Escape or Unescape..."
          className="font-code w-full flex-1 resize-y rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
        />
      </div>
    </div>
  );
}
