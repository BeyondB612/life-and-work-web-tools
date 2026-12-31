import type { Metadata } from 'next';
import { ToolServiceWorker } from '@/components/ToolServiceWorker';
import { buildToolMetadata } from '@/lib/pwa';
import { getToolBySlug } from '@/lib/tools';

export const metadata: Metadata = buildToolMetadata(getToolBySlug('json-formatter'));

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolServiceWorker slug="json-formatter" />
      {children}
    </>
  );
}