import { fileTransferManifest } from '@/lib/file-transfer-manifest';

export function GET() {
  return Response.json(fileTransferManifest(), {
    headers: { 'Content-Type': 'application/manifest+json' },
  });
}
