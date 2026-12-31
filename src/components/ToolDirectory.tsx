import Link from 'next/link';
import { tools } from '@/lib/tools';

export function ToolDirectory({ currentTool }: { currentTool?: string }) {
  return (
    <footer className="safe-bottom relative z-10 border-t border-slate-800/80 px-4 py-6 sm:px-6">
      <nav aria-label="Tools" className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tools</h2>
          {currentTool && (
            <Link
              href="/"
              className="text-xs text-slate-400 transition hover:text-emerald-300"
            >
              All tools →
            </Link>
          )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {tools.map((tool) => {
            const isCurrent = tool.slug === currentTool;
            return (
              <li key={tool.slug}>
                <a
                  href={tool.href}
                  title={tool.title}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                    isCurrent
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                      : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-emerald-500/40 hover:text-white'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: tool.accentHex }}
                    aria-hidden
                  />
                  {tool.name}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </footer>
  );
}
