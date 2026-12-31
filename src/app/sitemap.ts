import type { MetadataRoute } from 'next';
import { SITE_LAST_MODIFIED, toAbsoluteUrl } from '@/lib/site';
import { getRequestSiteUrl } from '@/lib/site-server';
import { tools } from '@/lib/tools';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = await getRequestSiteUrl();
  return [
    {
      url: toAbsoluteUrl('/', siteUrl),
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...tools.map((tool) => ({
      url: toAbsoluteUrl(tool.href, siteUrl),
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    })),
  ];
}
