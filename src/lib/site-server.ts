import { headers } from 'next/headers';
import { getSiteUrl } from './site';

export async function getRequestSiteUrl(): Promise<string> {
  const requestHeaders = await headers();
  return getSiteUrl(requestHeaders);
}
