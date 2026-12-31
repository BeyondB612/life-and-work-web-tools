'use client';

import { useEffect, useState } from 'react';
import { CopyActionButton, CopyIconButton } from '@/components/CopyButton';
import { generateUUID } from '@/lib/tools/uuid-generator';

const COUNT_OPTIONS = [10, 30, 50, 100, 200] as const;

export function UuidGeneratorTool() {
  const [count, setCount] = useState<number>(10);
  const [uuids, setUuids] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const regenerate = (n = count) => {
    const next: string[] = [];
    for (let i = 0; i < n; i++) next.push(generateUUID());
    setUuids(next);
    setStatus(null);
  };

  useEffect(() => {
    regenerate(10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderTable = (title: string, transform: (u: string) => string, prefix: string) => {
    const dashed = uuids.map((u) => transform(u));
    const dashless = dashed.map((u) => u.replace(/-/g, ''));

    return (
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">{title}</h2>
          <span className="text-xs text-slate-500">{uuids.length} items</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-800/80 bg-slate-950/60 text-slate-400">
              <tr>
                <th className="px-4 py-2.5 font-medium">
                  <div className="flex items-center justify-between gap-2">
                    <span>With dashes</span>
                    <CopyActionButton
                      getValue={() => dashed.join('\n')}
                      label="Copy column"
                      copiedLabel="Copied!"
                      className="rounded-lg px-2.5 py-1"
                      onCopied={() => setStatus(`Copied ${dashed.length} UUIDs to clipboard.`)}
                    />
                  </div>
                </th>
                <th className="px-4 py-2.5 font-medium">
                  <div className="flex items-center justify-between gap-2">
                    <span>Without dashes</span>
                    <CopyActionButton
                      getValue={() => dashless.join('\n')}
                      label="Copy column"
                      copiedLabel="Copied!"
                      className="rounded-lg px-2.5 py-1"
                      onCopied={() => setStatus(`Copied ${dashless.length} UUIDs to clipboard.`)}
                    />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {dashed.map((val, idx) => {
                const plain = dashless[idx];
                const dKey = `${prefix}-d-${idx}`;
                return (
                  <tr key={dKey} className="hover:bg-slate-800/40">
                    <td className="px-4 py-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <code className="font-code text-xs text-emerald-200 sm:text-sm">{val}</code>
                        <CopyIconButton
                          value={val}
                          label={`UUID ${val}`}
                          onCopied={() => setStatus(null)}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <code className="font-code text-xs text-slate-200 sm:text-sm">{plain}</code>
                        <CopyIconButton
                          value={plain}
                          label={`UUID ${plain}`}
                          onCopied={() => setStatus(null)}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => regenerate(count)}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          Regenerate
        </button>

        <div className="flex items-center gap-2">
          <label htmlFor="uuid-count" className="text-xs text-slate-400">
            Count
          </label>
          <select
            id="uuid-count"
            value={count}
            onChange={(e) => {
              const nextCount = Number(e.target.value);
              setCount(nextCount);
              regenerate(nextCount);
            }}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200 focus:border-emerald-500/60 focus:outline-none"
          >
            {COUNT_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} UUIDs
              </option>
            ))}
          </select>
        </div>

        {status && (
          <span role="status" className="text-xs font-medium text-emerald-300">
            {status}
          </span>
        )}
      </div>

      {renderTable('Lowercase UUID v4', (u) => u.toLowerCase(), 'lo')}
      {renderTable('Uppercase UUID v4', (u) => u.toUpperCase(), 'up')}
    </div>
  );
}
