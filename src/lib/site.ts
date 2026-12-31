export const SITE_NAME = 'Life & Work Web Tools';
export const SITE_TITLE = 'Life & Work Web Tools — Free Private Browser Utilities';
export const SITE_DESCRIPTION =
  'Free, private, installable browser tools for encrypted file transfer, JSON/HTML/CSS/JS formatting, Base64, URL encoding, UUIDs, timestamps, and PNG to JPG.';
export const SITE_LAST_MODIFIED = '2026-12-31';

const DEFAULT_SITE_URL = 'http://localhost:3000';
const SAFE_HOST_REGEX =
  /^(?:[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*|\[[0-9a-fA-F:]+\])(?::\d{1,5})?$/;
const LOCAL_HOST_REGEX = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i;

export interface HeaderReader {
  get(name: string): string | null;
}

function normalizeOrigin(raw: string | undefined | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getConfiguredSiteUrl(): string | null {
  // Bracket lookup avoids static build-time replacement of NEXT_PUBLIC_* on the server
  const env = process.env;
  return normalizeOrigin(env['SITE_URL']) ?? normalizeOrigin(env['NEXT_PUBLIC_SITE_URL']);
}

export function resolveOriginFromHeaders(headerReader?: HeaderReader | null): string | null {
  if (!headerReader) return null;
  const rawHost = (
    headerReader.get('x-forwarded-host') ??
    headerReader.get('host') ??
    ''
  )
    .split(',')[0]
    ?.trim();

  if (!rawHost || !SAFE_HOST_REGEX.test(rawHost)) return null;

  const rawProto = (headerReader.get('x-forwarded-proto') ?? '')
    .split(',')[0]
    ?.trim()
    .toLowerCase();

  const proto =
    rawProto === 'http' || rawProto === 'https'
      ? rawProto
      : LOCAL_HOST_REGEX.test(rawHost)
        ? 'http'
        : 'https';

  return normalizeOrigin(`${proto}://${rawHost}`);
}

export function getSiteUrl(headerReader?: HeaderReader | null): string {
  return getConfiguredSiteUrl() ?? resolveOriginFromHeaders(headerReader) ?? DEFAULT_SITE_URL;
}

export function toAbsoluteUrl(pathname: string, siteUrl?: string): string {
  const base = normalizeOrigin(siteUrl) ?? getSiteUrl();
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${normalized}`;
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function toHtmlId(prefix: string, value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${prefix}-${slug}`;
}
