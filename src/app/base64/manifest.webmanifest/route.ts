import { buildToolManifest } from '@/lib/pwa';
import { getToolBySlug } from '@/lib/tools';

export function GET() {
  return Response.json(buildToolManifest(getToolBySlug('base64')), {
    headers: { 'Content-Type': 'application/manifest+json' },
  });
}