import type { Metadata, Viewport } from 'next';
import { getSiteUrl, toAbsoluteUrl } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'Life & Work Web Tools — Fast, Private Browser Utilities',
    template: '%s',
  },
  description:
    'Independent, installable browser tools for file transfer, formatting, encoding, timestamps, UUIDs, and image conversion. Fast, private, and mobile-friendly.',
  alternates: {
    canonical: toAbsoluteUrl('/'),
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/icons/icon-192.png',
  },
  openGraph: {
    title: 'Life & Work Web Tools — Fast, Private Browser Utilities',
    description:
      'Independent, installable browser tools for file transfer, formatting, encoding, timestamps, UUIDs, and image conversion.',
    url: toAbsoluteUrl('/'),
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Life & Work Web Tools',
    description: 'Fast, private, installable browser utilities for mobile and desktop.',
  },
};

export const viewport: Viewport = {
  themeColor: '#090d16',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full">
      <body className="h-full bg-[#090d16] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
