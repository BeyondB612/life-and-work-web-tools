import type { Metadata } from 'next';
import { FileTransferServiceWorker } from '@/components/FileTransferServiceWorker';

export const metadata: Metadata = {
  title: 'File Transfter — Encrypted Text & File Transfer',
  description: 'End-to-end encrypted text and large file transfers between mobile and desktop.',
  applicationName: 'File Transfter',
  manifest: '/temp-file-transfer/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'File Transfter',
  },
  icons: {
    icon: [
      { url: '/temp-file-transfer/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/temp-file-transfer/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/temp-file-transfer/icons/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/temp-file-transfer/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
  },
};

export default function FileTransferLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <FileTransferServiceWorker />
      {children}
    </>
  );
}
