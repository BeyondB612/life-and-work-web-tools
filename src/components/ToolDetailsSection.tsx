import Link from 'next/link';
import { toHtmlId } from '@/lib/site';
import type { ToolDefinition } from '@/lib/tools';

export function ToolBreadcrumb({
  tool,
  className = '',
}: {
  tool: ToolDefinition;
  className?: string;
}) {
  const categoryAnchor = `/#${toHtmlId('cat', tool.category)}`;

  return (
    <nav aria-label="Breadcrumb" className={`mb-3 text-xs text-slate-500 ${className}`.trim()}>
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/" className="transition hover:text-emerald-300">
            Home
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <Link href={categoryAnchor} className="transition hover:text-emerald-300">
            {tool.category}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="text-slate-300">
          {tool.name}
        </li>
      </ol>
    </nav>
  );
}

export function ToolDetailsSection({
  tool,
  className = '',
}: {
  tool: ToolDefinition;
  className?: string;
}) {
  if (tool.features.length === 0 && tool.faqs.length === 0) return null;

  return (
    <div className={`mt-8 space-y-5 ${className}`.trim()}>
      {tool.features.length > 0 && (
        <section
          aria-labelledby="tool-features-heading"
          className="w-full rounded-xl border border-slate-800/80 bg-slate-900/40 px-5 py-4"
        >
          <h2
            id="tool-features-heading"
            className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Key Features
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-400 marker:text-emerald-400">
            {tool.features.map((feat) => (
              <li key={feat.label}>
                <span className="font-medium text-slate-200">{feat.label}</span> — {feat.detail}
              </li>
            ))}
          </ul>
        </section>
      )}

      {tool.faqs.length > 0 && (
        <section
          aria-labelledby="tool-faq-heading"
          className="w-full rounded-xl border border-slate-800/80 bg-slate-900/40 px-5 py-4"
        >
          <h2
            id="tool-faq-heading"
            className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-slate-800/70">
            {tool.faqs.map((faq) => (
              <div key={faq.question} className="py-2.5 first:pt-0 last:pb-0">
                <h3 className="text-xs font-semibold text-slate-200 sm:text-sm">{faq.question}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
