import { buildToolManifest } from '@/lib/pwa';
import { getToolBySlug } from '@/lib/tools';

export function GET() {
  return Response.json(buildToolManifest(getToolBySlug('javascript-beautifier')), {
    headers: { 'Content-Type': 'application/manifest+json' },
  });
}