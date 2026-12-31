import type { MetadataRoute } from 'next';
import { toAbsoluteUrl } from '@/lib/site';
import { getRequestSiteUrl } from '@/lib/site-server';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteUrl = await getRequestSiteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/'],
    },
    sitemap: toAbsoluteUrl('/sitemap.xml', siteUrl),
  };
}
