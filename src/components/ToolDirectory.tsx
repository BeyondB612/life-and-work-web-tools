import { tools } from '@/lib/tools';

export function ToolDirectory({ currentTool }: { currentTool?: string }) {
  return (
    <footer className="safe-bottom relative z-10 border-t border-slate-800 px-4 pt-5 sm:px-6">
      <nav aria-label="Tools" className="mx-auto max-w-4xl">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tools</h2>
        <ul className="mt-3 flex flex-wrap gap-3">
          {tools.map((tool) => (
            <li key={tool.slug}>
              <a
                href={tool.href}
                aria-current={tool.slug === currentTool ? 'page' : undefined}
                className="inline-flex rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-emerald-500/50 hover:text-white"
              >
                {tool.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
