import type { Metadata, Viewport } from 'next';
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, toAbsoluteUrl } from '@/lib/site';
import { getRequestSiteUrl } from '@/lib/site-server';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = await getRequestSiteUrl();
  const homeUrl = toAbsoluteUrl('/', siteUrl);
  const ogImageUrl = toAbsoluteUrl('/og/home.png', siteUrl);

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: SITE_TITLE,
      template: '%s',
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    category: 'technology',
    keywords: [
      'web tools',
      'developer utilities',
      'offline browser tools',
      'encrypted file transfer',
      'json formatter',
      'base64 encoder',
      'timestamp converter',
      'uuid generator',
      'png to jpg converter',
    ],
    alternates: {
      canonical: homeUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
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
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      url: homeUrl,
      siteName: SITE_NAME,
      locale: 'en_US',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: SITE_TITLE,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      images: [ogImageUrl],
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#090d16',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const CRITICAL_DARK_SHELL_CSS =
  'html,body{background-color:#090d16;color:#f1f5f9;margin:0;color-scheme:dark;}';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="dark h-full"
      style={{ backgroundColor: '#090d16', colorScheme: 'dark' }}
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: CRITICAL_DARK_SHELL_CSS }} />
      </head>
      <body
        className="h-full bg-[#090d16] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200"
        style={{ backgroundColor: '#090d16' }}
      >
        {children}
      </body>
    </html>
  );
}
