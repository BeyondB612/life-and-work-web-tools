import type { ReactNode } from 'react';
import { PwaInstallButton } from '@/components/PwaRegistrar';
import { ToolDirectory } from '@/components/ToolDirectory';
import { ToolIcon } from '@/components/ToolIcon';
import { buildToolJsonLd } from '@/lib/pwa';
import type { ToolDefinition } from '@/lib/tools';

interface ToolShellProps {
  tool: ToolDefinition;
  children: ReactNode;
}

export function ToolShell({ tool, children }: ToolShellProps) {
  const jsonLd = buildToolJsonLd(tool);

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#090d16]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Subtle radial glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.10),transparent_65%)]"
      />

      {/* Standalone tool top bar (no shared site-wide header) */}
      <header className="safe-top relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <ToolIcon tool={tool} size="sm" />
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-base font-semibold tracking-tight text-white">
              {tool.name}
            </span>
            <span className="hidden shrink-0 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/20 sm:inline">
              {tool.badge}
            </span>
          </div>
        </div>
        <PwaInstallButton appName={tool.shortName} />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-10 pt-2 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{tool.name}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{tool.description}</p>
        </div>

        <div className="flex-1">{children}</div>

        {/* Bullet-point Feature Highlights */}
        {tool.features.length > 0 && (
          <div className="mt-8 w-full rounded-xl border border-slate-800/80 bg-slate-900/40 px-5 py-4">
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-400 marker:text-emerald-400">
              {tool.features.map((feat) => (
                <li key={feat.label}>
                  <span className="font-medium text-slate-200">{feat.label}</span> — {feat.detail}
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      <ToolDirectory currentTool={tool.slug} />
    </div>
  );
}
