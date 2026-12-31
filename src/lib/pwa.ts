import type { Metadata, MetadataRoute } from 'next';
import { toAbsoluteUrl } from './site';
import type { ToolDefinition } from './tools';

export function buildToolManifest(tool: ToolDefinition): MetadataRoute.Manifest {
  const basePath = `/${tool.slug}/`;
  const iconsBase = `/${tool.slug}/icons`;
  return {
    name: tool.name,
    short_name: tool.shortName,
    description: tool.description,
    id: basePath,
    start_url: basePath,
    scope: basePath,
    display: 'standalone',
    orientation: 'any',
    background_color: '#090d16',
    theme_color: '#090d16',
    categories: ['utilities', 'productivity'],
    icons: [
      {
        src: `${iconsBase}/icon-192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${iconsBase}/icon-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${iconsBase}/icon-maskable-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: `${iconsBase}/icon.svg`,
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}

export function buildToolMetadata(tool: ToolDefinition): Metadata {
  const canonicalUrl = toAbsoluteUrl(tool.href);
  const iconsBase = `/${tool.slug}/icons`;

  return {
    title: tool.title,
    description: tool.description,
    keywords: tool.keywords,
    applicationName: tool.shortName,
    manifest: `/${tool.slug}/manifest.webmanifest`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: tool.title,
      description: tool.description,
      url: canonicalUrl,
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: tool.title,
      description: tool.description,
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: tool.shortName,
    },
    icons: {
      icon: [
        { url: `${iconsBase}/icon-192.png`, sizes: '192x192', type: 'image/png' },
        { url: `${iconsBase}/icon-512.png`, sizes: '512x512', type: 'image/png' },
        { url: `${iconsBase}/icon.svg`, type: 'image/svg+xml' },
      ],
      apple: [{ url: `${iconsBase}/icon-192.png`, sizes: '192x192', type: 'image/png' }],
    },
  };
}

export function buildToolJsonLd(tool: ToolDefinition) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    url: toAbsoluteUrl(tool.href),
    description: tool.description,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}
