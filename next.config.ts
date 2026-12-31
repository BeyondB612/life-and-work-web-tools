import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: true,
  // Emit metadata tags directly in <head> for all browsers (including iOS Safari PWA launch/install)
  // rather than streaming async generateMetadata() inside <body>.
  htmlLimitedBots: /.*/,
  async redirects() {
    return [
      {
        source: '/text-transfter',
        destination: '/temp-file-transfer/',
        permanent: true,
      },
      {
        source: '/text-transfter/',
        destination: '/temp-file-transfer/',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/og/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/temp-file-transfer/splash/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
