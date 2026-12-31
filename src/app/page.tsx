import { Hammer } from 'lucide-react';
import { redirect } from 'next/navigation';
import { ToolIcon } from '@/components/ToolIcon';
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  safeJsonLd,
  toAbsoluteUrl,
  toHtmlId,
} from '@/lib/site';
import { getRequestSiteUrl } from '@/lib/site-server';
import { getToolsByCategory, tools } from '@/lib/tools';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ join?: string | string[] }>;
}) {
  const { join } = await searchParams;
  if (typeof join === 'string') {
    redirect(`/temp-file-transfer/?join=${encodeURIComponent(join)}`);
  }

  const siteUrl = await getRequestSiteUrl();
  const homeUrl = toAbsoluteUrl('/', siteUrl);
  const groups = getToolsByCategory();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${homeUrl}#website`,
        name: SITE_NAME,
        url: homeUrl,
        description: SITE_DESCRIPTION,
        inLanguage: 'en',
      },
      {
        '@type': 'CollectionPage',
        '@id': `${homeUrl}#webpage`,
        name: SITE_NAME,
        url: homeUrl,
        description: SITE_DESCRIPTION,
        isPartOf: { '@id': `${homeUrl}#website` },
        inLanguage: 'en',
        mainEntity: {
          '@type': 'ItemList',
          name: SITE_NAME,
          numberOfItems: tools.length,
          itemListElement: tools.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.name,
            url: toAbsoluteUrl(tool.href, siteUrl),
            description: tool.description,
          })),
        },
      },
    ],
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#090d16]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_65%)]"
      />

      <main className="safe-top relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {tools.length} Standalone PWA Tools · 100% Client-Side
          </div>
          <div className="mt-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
              <Hammer className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Life &amp; Work Web Tools
            </h1>
          </div>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Fast, private utilities for desktop and mobile. Every tool runs locally in your browser
            and can be installed as its own standalone app.
          </p>
        </div>

        <div className="space-y-9">
          {groups.map((group) => {
            const categoryId = toHtmlId('cat', group.category);
            return (
              <section key={group.category} aria-labelledby={categoryId}>
                <h2
                  id={categoryId}
                  className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  {group.category}
                </h2>
                <ul className="divide-y divide-slate-800/80 overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/50">
                  {group.items.map((tool) => (
                    <li key={tool.slug}>
                      <a
                        href={tool.href}
                        className="group flex items-center justify-between gap-4 px-4 py-3.5 transition hover:bg-slate-800/60 sm:px-5"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <ToolIcon tool={tool} size="md" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="truncate text-sm font-semibold text-white group-hover:text-emerald-300 sm:text-base">
                                {tool.name}
                              </h3>
                              <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline">
                                {tool.badge}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-400 sm:text-sm">
                              {tool.description}
                            </p>
                          </div>
                        </div>
                        <span
                          className="shrink-0 text-sm text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-emerald-400"
                          aria-hidden
                        >
                          →
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>

      <footer className="safe-bottom relative z-10 border-t border-slate-800/80 px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>{SITE_NAME} — free, privacy-first browser utilities.</p>
          <p>Zero tracking · Local browser execution · Installable PWAs</p>
        </div>
      </footer>
    </div>
  );
}
