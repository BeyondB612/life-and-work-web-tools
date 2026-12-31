import type { Metadata } from 'next';
import { ToolServiceWorker } from '@/components/ToolServiceWorker';
import { buildToolMetadata } from '@/lib/pwa';
import { getRequestSiteUrl } from '@/lib/site-server';
import { getToolBySlug } from '@/lib/tools';

export async function generateMetadata(): Promise<Metadata> {
  return buildToolMetadata(getToolBySlug('html-formatter'), await getRequestSiteUrl());
}

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolServiceWorker slug="html-formatter" />
      {children}
    </>
  );
}