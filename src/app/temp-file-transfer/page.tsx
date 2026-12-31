import { FileTransferClient } from '@/components/FileTransferClient';
import { buildToolJsonLd } from '@/lib/pwa';
import { safeJsonLd } from '@/lib/site';
import { getRequestSiteUrl } from '@/lib/site-server';
import { getToolBySlug } from '@/lib/tools';

export default async function FileTransferPage() {
  const tool = getToolBySlug('temp-file-transfer');
  const siteUrl = await getRequestSiteUrl();
  const jsonLd = buildToolJsonLd(tool, siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <FileTransferClient />
    </>
  );
}
