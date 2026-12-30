import type { MetadataRoute } from 'next';

export function fileTransferManifest(): MetadataRoute.Manifest {
  return {
    name: 'File Transfter',
    short_name: 'File Transfter',
    description: 'End-to-end encrypted text and large file transfer across mobile and desktop.',
    id: '/temp-file-transfer/',
    start_url: '/temp-file-transfer/',
    scope: '/temp-file-transfer/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#090d16',
    theme_color: '#090d16',
    categories: ['utilities', 'productivity'],
    icons: [
      {
        src: '/temp-file-transfer/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/temp-file-transfer/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/temp-file-transfer/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/temp-file-transfer/icons/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
