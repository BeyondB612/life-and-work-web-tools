import type { Metadata } from 'next';
import { ToolServiceWorker } from '@/components/ToolServiceWorker';
import { buildToolMetadata } from '@/lib/pwa';
import { getToolBySlug } from '@/lib/tools';

export const metadata: Metadata = buildToolMetadata(getToolBySlug('temp-file-transfer'));

export default function FileTransferLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolServiceWorker slug="temp-file-transfer" cleanupLegacyRootWorker />
      {children}
    </>
  );
}
