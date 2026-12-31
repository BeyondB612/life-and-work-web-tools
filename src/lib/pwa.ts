import type { Metadata, MetadataRoute } from 'next';
import { SITE_NAME, toAbsoluteUrl } from './site';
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

export function buildToolMetadata(tool: ToolDefinition, siteUrl?: string): Metadata {
  const canonicalUrl = toAbsoluteUrl(tool.href, siteUrl);
  const ogImageUrl = toAbsoluteUrl(`/og/${tool.slug}.png`, siteUrl);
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
      siteName: SITE_NAME,
      locale: 'en_US',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: tool.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: tool.title,
      description: tool.description,
      images: [ogImageUrl],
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

export function buildToolJsonLd(tool: ToolDefinition, siteUrl?: string) {
  const toolUrl = toAbsoluteUrl(tool.href, siteUrl);
  const homeUrl = toAbsoluteUrl('/', siteUrl);
  const imageUrl = toAbsoluteUrl(`/og/${tool.slug}.png`, siteUrl);

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'WebApplication',
      '@id': `${toolUrl}#app`,
      name: tool.name,
      url: toolUrl,
      description: tool.description,
      image: imageUrl,
      applicationCategory: 'UtilitiesApplication',
      applicationSubCategory: tool.category,
      operatingSystem: 'Any',
      browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
      isAccessibleForFree: true,
      inLanguage: 'en',
      featureList: tool.features.map((feat) => `${feat.label} — ${feat.detail}`),
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${toolUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: SITE_NAME,
          item: homeUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: tool.name,
          item: toolUrl,
        },
      ],
    },
  ];

  if (tool.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${toolUrl}#faq`,
      mainEntity: tool.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
