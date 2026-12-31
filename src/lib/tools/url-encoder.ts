export type UrlDecodeResult = { ok: true; output: string } | { ok: false; error: string };

export function urlEncode(str: string): string {
  return encodeURIComponent(str);
}

export function urlDecode(str: string): UrlDecodeResult {
  try {
    return { ok: true, output: decodeURIComponent(str.replace(/\+/g, ' ')) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Invalid percent encoding' };
  }
}
