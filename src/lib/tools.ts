export type ToolCategory =
  | 'Transfer & Sharing'
  | 'Formatters & Minifiers'
  | 'Encoders & Text'
  | 'Generators & Converters';

export interface ToolDefinition {
  slug: string;
  name: string;
  shortName: string;
  title: string;
  description: string;
  category: ToolCategory;
  href: string;
  badge: string;
  accentHex: string;
  iconGlyph: string;
  keywords: string[];
  features: Array<{ label: string; detail: string }>;
}

export const TOOL_CATEGORIES: ToolCategory[] = [
  'Transfer & Sharing',
  'Formatters & Minifiers',
  'Encoders & Text',
  'Generators & Converters',
];

export const tools: ToolDefinition[] = [
  {
    slug: 'temp-file-transfer',
    name: 'File Transfter',
    shortName: 'File Transfter',
    title: 'File Transfter — Encrypted Text & File Transfer',
    description: 'End-to-end encrypted text and large file transfers between mobile and desktop.',
    category: 'Transfer & Sharing',
    href: '/temp-file-transfer/',
    badge: 'E2EE',
    accentHex: '#10b981',
    iconGlyph: 'FT',
    keywords: ['encrypted file transfer', 'E2EE', 'file sharing', 'local transfer', 'PWA'],
    features: [
      {
        label: 'Fully encrypted on the client',
        detail: '(AES-256-GCM + ECDH P-256) with no server storage.',
      },
      {
        label: 'Host Allow / Deny gate',
        detail: 'every joining device must be explicitly approved by the host.',
      },
      {
        label: 'Large file secure transfer',
        detail: 'streams encrypted chunks directly to disk on desktop and mobile.',
      },
    ],
  },
  {
    slug: 'json-formatter',
    name: 'JSON Formatter & Validator',
    shortName: 'JSON Format',
    title: 'JSON Formatter & Validator — Beautify, Minify & Validate JSON',
    description:
      'Format, minify, and validate JSON locally in your browser with exact line and column error reporting.',
    category: 'Formatters & Minifiers',
    href: '/json-formatter/',
    badge: 'Offline',
    accentHex: '#f59e0b',
    iconGlyph: '{}',
    keywords: ['json formatter', 'json validator', 'json beautifier', 'json minifier'],
    features: [
      {
        label: '100% client-side processing',
        detail: 'API payloads and configs never leave your device.',
      },
      {
        label: 'Exact syntax error location',
        detail: 'pinpoints the line and column of invalid JSON.',
      },
      {
        label: 'Flexible output',
        detail: 'beautify with 2 spaces, 4 spaces, or tabs, or minify to one line.',
      },
    ],
  },
  {
    slug: 'html-formatter',
    name: 'HTML Formatter',
    shortName: 'HTML Format',
    title: 'HTML Formatter — Clean & Indent HTML Markup',
    description:
      'Turn minified or messy HTML into clean, properly indented markup while preserving inline tags and script/style blocks.',
    category: 'Formatters & Minifiers',
    href: '/html-formatter/',
    badge: 'Offline',
    accentHex: '#f97316',
    iconGlyph: '</>',
    keywords: ['html formatter', 'html beautifier', 'pretty print html', 'indent html'],
    features: [
      {
        label: 'Clean readable indentation',
        detail: 'keeps short <tag>text</tag> elements on a single line.',
      },
      {
        label: 'Safe block handling',
        detail: 'passes <script> and <style> blocks through untouched.',
      },
      {
        label: 'Zero uploads',
        detail: 'formats HTML templates entirely in your browser.',
      },
    ],
  },
  {
    slug: 'css-minifier',
    name: 'CSS Minifier',
    shortName: 'CSS Minify',
    title: 'CSS Minifier & Beautifier — Compress or Format Stylesheets',
    description:
      'Minify CSS for production by stripping comments and whitespace, or beautify compressed stylesheets back to readable rules.',
    category: 'Formatters & Minifiers',
    href: '/css-minifier/',
    badge: 'Offline',
    accentHex: '#3b82f6',
    iconGlyph: '#',
    keywords: ['css minifier', 'css compressor', 'css beautifier', 'format css'],
    features: [
      {
        label: 'Production minification',
        detail: 'removes comments, extra whitespace, trailing semicolons, and zero units.',
      },
      {
        label: 'Instant beautify mode',
        detail: 'expands minified CSS into clean, indented declarations.',
      },
      {
        label: 'Size savings readout',
        detail: 'shows exact byte reduction immediately after processing.',
      },
    ],
  },
  {
    slug: 'javascript-beautifier',
    name: 'JavaScript Beautifier',
    shortName: 'JS Beautify',
    title: 'JavaScript Beautifier — Format & Indent JS Code',
    description:
      'Format minified or tangled JavaScript into properly indented, readable code locally in your browser.',
    category: 'Formatters & Minifiers',
    href: '/javascript-beautifier/',
    badge: 'Offline',
    accentHex: '#eab308',
    iconGlyph: 'JS',
    keywords: ['javascript beautifier', 'js formatter', 'pretty print javascript'],
    features: [
      {
        label: 'Tokenizer-based formatting',
        detail: 'handles strings, template literals, comments, operators, and loops.',
      },
      {
        label: 'Private local execution',
        detail: 'source code stays strictly inside your browser tab.',
      },
      {
        label: 'One-click copy',
        detail: 'copy formatted output cleanly on desktop and mobile.',
      },
    ],
  },
  {
    slug: 'base64',
    name: 'Base64 Encoder & Decoder',
    shortName: 'Base64',
    title: 'Base64 Encoder & Decoder — UTF-8 & URL-Safe Base64',
    description:
      'Encode text to standard or URL-safe Base64 and decode back to UTF-8, automatically handling URL-escaped Base64 strings.',
    category: 'Encoders & Text',
    href: '/base64/',
    badge: 'Offline',
    accentHex: '#06b6d4',
    iconGlyph: 'B64',
    keywords: ['base64 encoder', 'base64 decoder', 'url safe base64', 'utf-8 base64'],
    features: [
      {
        label: 'UTF-8 & emoji safe',
        detail: 'encodes and decodes international text accurately.',
      },
      {
        label: 'URL-safe & percent-aware',
        detail: 'supports URL-safe Base64 tokens and auto-unescapes %3D/%2B/%2F.',
      },
      {
        label: 'Runs completely offline',
        detail: 'tokens and secrets never leave your device.',
      },
    ],
  },
  {
    slug: 'url-encoder',
    name: 'URL Encoder & Decoder',
    shortName: 'URL Encode',
    title: 'URL Encoder & Decoder — Percent-Encode Query Strings',
    description:
      'Percent-encode URLs, parameters, and query strings or decode percent-encoded text back to readable characters.',
    category: 'Encoders & Text',
    href: '/url-encoder/',
    badge: 'Offline',
    accentHex: '#0ea5e9',
    iconGlyph: '%20',
    keywords: ['url encoder', 'url decoder', 'percent encoding', 'encodeURIComponent'],
    features: [
      {
        label: 'Full UTF-8 percent encoding',
        detail: 'encodes reserved characters, spaces, and Unicode cleanly.',
      },
      {
        label: 'Query-string friendly decoding',
        detail: 'treats + as spaces and flags malformed percent sequences.',
      },
      {
        label: 'Quick swap & copy',
        detail: 'flip output back to input in one tap.',
      },
    ],
  },
  {
    slug: 'escape-text',
    name: 'Escape the Text',
    shortName: 'Escape Text',
    title: 'Escape the Text — JSON String Escape & Unescape',
    description:
      'Escape and unescape string content in place: convert newlines to \\n, quotes to \\", backslashes, tabs, and Unicode escapes.',
    category: 'Encoders & Text',
    href: '/escape-text/',
    badge: 'Offline',
    accentHex: '#8b5cf6',
    iconGlyph: '\\n',
    keywords: ['escape text', 'unescape string', 'json string escape', 'newline escape'],
    features: [
      {
        label: 'In-place single-box workflow',
        detail: 'Escape and Unescape apply one layer at a time without extra quotes.',
      },
      {
        label: 'Newline style memory',
        detail: 'remembers original \\r\\n and \\n styles when round-tripping edits.',
      },
      {
        label: 'Unicode & control characters',
        detail: 'decodes \\uXXXX and \\/ while leaving unknown escapes intact.',
      },
    ],
  },
  {
    slug: 'uuid-generator',
    name: 'UUID Generator',
    shortName: 'UUID Gen',
    title: 'UUID Generator — Bulk Crypto-Secure UUID v4',
    description:
      'Generate up to 200 cryptographically secure UUID v4 values in lowercase and uppercase tables with dashed and dashless copy columns.',
    category: 'Generators & Converters',
    href: '/uuid-generator/',
    badge: 'Offline',
    accentHex: '#14b8a6',
    iconGlyph: 'ID',
    keywords: ['uuid generator', 'uuid v4', 'guid generator', 'bulk uuid'],
    features: [
      {
        label: 'Cryptographically random',
        detail: 'uses Web Crypto crypto.getRandomValues for RFC 4122 v4 UUIDs.',
      },
      {
        label: '4 ready-to-use formats',
        detail: 'lowercase & uppercase tables with both dashed and dashless columns.',
      },
      {
        label: 'Column & single-cell copy',
        detail: 'copy one UUID or an entire batch of 10–200 in one click.',
      },
    ],
  },
  {
    slug: 'timestamp-converter',
    name: 'Timestamp Converter',
    shortName: 'Timestamps',
    title: 'Timestamp Converter — Unix, FILETIME, .NET Ticks & Dates',
    description:
      'Auto-detect and convert Unix timestamps (s/ms/us/ns), Windows FILETIME, .NET ticks, ISO 8601, RFC 2822, and local times with nanosecond precision.',
    category: 'Generators & Converters',
    href: '/timestamp-converter/',
    badge: 'Offline',
    accentHex: '#6366f1',
    iconGlyph: 'TS',
    keywords: ['timestamp converter', 'unix epoch', 'windows filetime', 'dotnet ticks', 'iso 8601'],
    features: [
      {
        label: 'Nanosecond BigInt precision',
        detail: 'exact integer arithmetic from year 0001 through 9999 UTC.',
      },
      {
        label: 'Smart format detection',
        detail: 'auto-detects Unix s/ms/us/ns, FILETIME (dec/hex), .NET ticks, ISO, and RFC dates.',
      },
      {
        label: 'All formats in one table',
        detail: 'includes local timezone offset and one-click copy per row.',
      },
    ],
  },
  {
    slug: 'png-to-jpg',
    name: 'PNG to JPG Converter',
    shortName: 'PNG to JPG',
    title: 'PNG to JPG Converter — Client-Side Image Conversion',
    description:
      'Convert PNG images to JPG locally in your browser with an adjustable quality slider and white transparency fill. Images never leave your device.',
    category: 'Generators & Converters',
    href: '/png-to-jpg/',
    badge: 'Offline',
    accentHex: '#22c55e',
    iconGlyph: 'JPG',
    keywords: ['png to jpg', 'image converter', 'convert png to jpeg', 'offline image converter'],
    features: [
      {
        label: '100% private conversion',
        detail: 'uses the browser Canvas API — photos are never uploaded to any server.',
      },
      {
        label: 'Adjustable JPEG quality',
        detail: 'fine-tune compression and see exact KB and percentage savings.',
      },
      {
        label: 'Clean transparency handling',
        detail: 'fills transparent PNG pixels with crisp white before saving.',
      },
    ],
  },
];

export function getToolBySlug(slug: string): ToolDefinition {
  const found = tools.find((t) => t.slug === slug);
  if (!found) {
    throw new Error(`Unknown tool slug: ${slug}`);
  }
  return found;
}

export function getToolsByCategory(): Array<{ category: ToolCategory; items: ToolDefinition[] }> {
  return TOOL_CATEGORIES.map((category) => ({
    category,
    items: tools.filter((t) => t.category === category),
  })).filter((group) => group.items.length > 0);
}
