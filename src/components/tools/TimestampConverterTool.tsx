'use client';

import { useEffect, useState } from 'react';
import { CopyActionButton, CopyIconButton } from '@/components/CopyButton';
import {
  convertTime,
  TIME_LABELS,
  type ConvertTimeResult,
  type TimeFormatId,
} from '@/lib/tools/timestamp-converter';

export function TimestampConverterTool() {
  const [input, setInput] = useState('');
  const [activeTime, setActiveTime] = useState('');
  const [format, setFormat] = useState<TimeFormatId>('auto');
  const [result, setResult] = useState<ConvertTimeResult | null>(null);

  const runConvert = (val: string, fmt: TimeFormatId) => {
    const trimmed = val.trim();
    if (!trimmed) {
      setResult(null);
      return;
    }
    setActiveTime(trimmed);
    setResult(convertTime(trimmed, fmt));
  };

  useEffect(() => {
    const queryTime = new URLSearchParams(window.location.search).get('time')?.trim();
    if (queryTime) {
      setInput(queryTime);
      setActiveTime(queryTime);
      setResult(convertTime(queryTime, 'auto'));
    } else {
      const nowSec = String(Math.floor(Date.now() / 1000));
      setActiveTime(nowSec);
      setResult(convertTime(nowSec, 'auto'));
    }
  }, []);

  const handleUseNow = () => {
    const nowMs = String(Date.now());
    setInput(nowMs);
    setActiveTime(nowMs);
    setFormat('auto');
    setResult(convertTime(nowMs, 'auto'));
  };

  const getShareUrl = () => {
    const value = input.trim() || activeTime;
    const url = new URL(window.location.pathname, window.location.origin);
    if (value) url.searchParams.set('time', value);
    return url.toString();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label htmlFor="ts-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Timestamp or Date
            </label>
            <input
              id="ts-input"
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                runConvert(e.target.value, format);
              }}
              placeholder="type any time string here"
              spellCheck={false}
              className="font-code w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="sm:w-64">
            <label htmlFor="ts-format" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Input Format
            </label>
            <select
              id="ts-format"
              value={format}
              onChange={(e) => {
                const nextFmt = e.target.value as TimeFormatId;
                setFormat(nextFmt);
                runConvert(input, nextFmt);
              }}
              className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2.5 text-sm text-slate-200 focus:border-emerald-500/60 focus:outline-none"
            >
              <option value="auto">Auto-detect</option>
              {(Object.keys(TIME_LABELS) as Array<Exclude<TimeFormatId, 'auto'>>).map((key) => (
                <option key={key} value={key}>
                  {TIME_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleUseNow}
            className="rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Use Current Time
          </button>
          <CopyActionButton
            getValue={getShareUrl}
            label="Copy Link"
            copiedLabel="Link Copied!"
          />
        </div>
      </div>

      {result && !result.ok && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {result.error}
        </div>
      )}

      {result && result.ok && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-200">
              Detected: <strong>{result.formatLabel}</strong>
            </span>
            {result.assumedUTC && (
              <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300">
                No timezone specified — assumed UTC
              </span>
            )}
            {result.ambiguous && (
              <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-200">
                Numeric range overlaps multiple tick formats — matched closest to now
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Format</th>
                    <th className="px-4 py-2.5 font-medium">Value</th>
                    <th className="w-16 px-4 py-2.5 text-right font-medium">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {result.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 align-top font-medium text-slate-300">
                        {row.format}
                      </td>
                      <td className="px-4 py-2.5 align-top">
                        <code className="font-code break-all text-emerald-200">{row.value}</code>
                        {row.note && (
                          <div className="mt-0.5 text-[11px] text-slate-500">{row.note}</div>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right align-top">
                        <CopyIconButton
                          value={row.value}
                          label={row.format}
                          disabled={row.value === 'Not representable'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
