import type { Metadata } from 'next';
import { ToolServiceWorker } from '@/components/ToolServiceWorker';
import { withFileTransferIosPwaMetadata } from '@/lib/file-transfer-splash';
import { buildToolMetadata } from '@/lib/pwa';
import { getRequestSiteUrl } from '@/lib/site-server';
import { getToolBySlug } from '@/lib/tools';

export async function generateMetadata(): Promise<Metadata> {
  const tool = getToolBySlug('temp-file-transfer');
  return withFileTransferIosPwaMetadata(
    buildToolMetadata(tool, await getRequestSiteUrl()),
    tool.shortName
  );
}

export default function FileTransferLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolServiceWorker slug="temp-file-transfer" cleanupLegacyRootWorker />
      {children}
    </>
  );
}
