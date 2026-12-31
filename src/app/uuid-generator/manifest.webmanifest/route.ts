import { buildToolManifest } from '@/lib/pwa';
import { getToolBySlug } from '@/lib/tools';

export function GET() {
  return Response.json(buildToolManifest(getToolBySlug('uuid-generator')), {
    headers: { 'Content-Type': 'application/manifest+json' },
  });
}