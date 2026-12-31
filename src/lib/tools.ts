export type ToolCategory =
  | 'Transfer & Sharing'
  | 'Formatters & Minifiers'
  | 'Encoders & Text'
  | 'Generators & Converters';

export interface ToolFaq {
  question: string;
  answer: string;
}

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
  faqs: ToolFaq[];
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
    name: 'File Transfer',
    shortName: 'File Transfer',
    title: 'Encrypted File Transfer — Private Text & File Sharing',
    description:
      'Transfer text and large files (500MB+) between mobile and desktop with end-to-end AES-256-GCM encryption, QR invite links, and zero server storage.',
    category: 'Transfer & Sharing',
    href: '/temp-file-transfer/',
    badge: 'E2EE',
    accentHex: '#10b981',
    iconGlyph: 'FT',
    keywords: [
      'encrypted file transfer',
      'end-to-end encrypted file sharing',
      'send files between phone and pc',
      'private text transfer',
      'E2EE file transfer PWA',
    ],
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
    faqs: [
      {
        question: 'Can the server read my transferred text or files?',
        answer:
          'No. Messages, filenames, and binary file chunks are encrypted in your browser with AES-256-GCM using keys exchanged via ephemeral ECDH P-256. The relay server only forwards encrypted frames and stores nothing on disk.',
      },
      {
        question: 'How large of a file can I transfer between phone and desktop?',
        answer:
          'Files are streamed on demand in 256 KiB encrypted chunks with windowed backpressure, so transfers of 500MB+ work reliably without loading the whole file into memory on desktop browsers.',
      },
      {
        question: 'How do I verify the right device is joining my space?',
        answer:
          'Share the 6-character case-sensitive code or QR link, compare the matching XX-XX-XX safety code shown on both devices, and click Allow only when it matches.',
      },
    ],
  },
  {
    slug: 'json-formatter',
    name: 'JSON Formatter & Validator',
    shortName: 'JSON Format',
    title: 'JSON Formatter & Validator — Beautify & Minify Online',
    description:
      'Format, beautify, minify, and validate JSON locally in your browser with exact line and column syntax error reporting. 100% private and works offline.',
    category: 'Formatters & Minifiers',
    href: '/json-formatter/',
    badge: 'Offline',
    accentHex: '#f59e0b',
    iconGlyph: '{}',
    keywords: [
      'json formatter',
      'json validator',
      'json beautifier',
      'json minifier',
      'offline json formatter',
    ],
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
    faqs: [
      {
        question: 'Is my JSON data uploaded to a server?',
        answer:
          'No. Parsing, validation, beautifying, and minification run entirely inside your browser, making it safe for API tokens, private configs, and production payloads.',
      },
      {
        question: 'How does syntax error detection work?',
        answer:
          'When invalid JSON is pasted, the validator reports the exact error message along with the line and column number so you can fix trailing commas, unquoted keys, or missing brackets immediately.',
      },
      {
        question: 'Can I install this JSON formatter for offline use?',
        answer:
          'Yes. It ships with its own web app manifest and scoped service worker so you can install it as a standalone PWA and format JSON without an internet connection.',
      },
    ],
  },
  {
    slug: 'html-formatter',
    name: 'HTML Formatter',
    shortName: 'HTML Format',
    title: 'HTML Formatter & Beautifier — Clean & Indent Markup',
    description:
      'Format and beautify minified or messy HTML into clean, indented markup in your browser. Preserves inline tags and script/style blocks with zero uploads.',
    category: 'Formatters & Minifiers',
    href: '/html-formatter/',
    badge: 'Offline',
    accentHex: '#f97316',
    iconGlyph: '</>',
    keywords: [
      'html formatter',
      'html beautifier',
      'pretty print html',
      'indent html online',
      'clean html markup',
    ],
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
    faqs: [
      {
        question: 'Will formatting alter code inside script or style tags?',
        answer:
          'No. Embedded <script> and <style> blocks are preserved untouched while surrounding HTML tags are neatly indented.',
      },
      {
        question: 'Does the HTML formatter handle void elements like img, br, and meta?',
        answer:
          'Yes. Self-closing and standard HTML5 void tags are recognized automatically so nesting levels stay accurate.',
      },
      {
        question: 'Does it work offline on mobile and desktop?',
        answer:
          'Yes. All HTML formatting happens locally in JavaScript and the tool can be installed as an offline-capable PWA.',
      },
    ],
  },
  {
    slug: 'css-minifier',
    name: 'CSS Minifier',
    shortName: 'CSS Minify',
    title: 'CSS Minifier & Beautifier — Compress or Format CSS',
    description:
      'Minify CSS stylesheets for production by stripping comments and whitespace, or beautify compressed CSS back to readable rules with live byte-savings stats.',
    category: 'Formatters & Minifiers',
    href: '/css-minifier/',
    badge: 'Offline',
    accentHex: '#3b82f6',
    iconGlyph: '#',
    keywords: [
      'css minifier',
      'css compressor',
      'css beautifier',
      'format css online',
      'minify stylesheet',
    ],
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
    faqs: [
      {
        question: 'What optimizations does the CSS minifier apply?',
        answer:
          'It strips CSS comments, collapses unnecessary whitespace around selectors and punctuation, removes redundant trailing semicolons before closing braces, and simplifies zero-length units.',
      },
      {
        question: 'Can I reverse minified CSS back into readable code?',
        answer:
          'Yes. Switch to Beautify mode to expand single-line or compressed stylesheets into properly indented rules and declarations.',
      },
      {
        question: 'Are my stylesheets sent to any external service?',
        answer:
          'No. Both minification and formatting execute locally inside your browser tab.',
      },
    ],
  },
  {
    slug: 'javascript-beautifier',
    name: 'JavaScript Beautifier',
    shortName: 'JS Beautify',
    title: 'JavaScript Beautifier & Formatter — Indent JS Online',
    description:
      'Beautify and format minified or messy JavaScript into clean, readable, properly indented code locally in your browser. Safe for private source code.',
    category: 'Formatters & Minifiers',
    href: '/javascript-beautifier/',
    badge: 'Offline',
    accentHex: '#eab308',
    iconGlyph: 'JS',
    keywords: [
      'javascript beautifier',
      'js formatter',
      'pretty print javascript',
      'format minified js',
      'offline js beautifier',
    ],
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
    faqs: [
      {
        question: 'Can it format minified single-line JavaScript bundles?',
        answer:
          'Yes. The tokenizer parses braces, semicolons, control-flow loops, operators, strings, and template literals to restore clean line breaks and indentation.',
      },
      {
        question: 'Is it safe to paste proprietary JavaScript here?',
        answer:
          'Yes. Formatting runs 100% client-side in your browser with zero network requests, logging, or analytics.',
      },
      {
        question: 'Does it preserve comments and template strings?',
        answer:
          'Yes. Single-line comments, block comments, regex/string literals, and backtick template literals are kept intact.',
      },
    ],
  },
  {
    slug: 'base64',
    name: 'Base64 Encoder & Decoder',
    shortName: 'Base64',
    title: 'Base64 Encoder & Decoder — UTF-8 & URL-Safe Online',
    description:
      'Encode text to standard or URL-safe Base64 and decode UTF-8 locally in your browser. Supports emojis and auto-handles percent-encoded Base64 strings.',
    category: 'Encoders & Text',
    href: '/base64/',
    badge: 'Offline',
    accentHex: '#06b6d4',
    iconGlyph: 'B64',
    keywords: [
      'base64 encoder',
      'base64 decoder',
      'url safe base64',
      'utf-8 base64 online',
      'decode base64 offline',
    ],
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
    faqs: [
      {
        question: 'What is the difference between standard Base64 and URL-safe Base64?',
        answer:
          'Standard Base64 uses + and / with = padding, whereas URL-safe Base64 (RFC 4648 Section 5, used in JWTs) replaces + with - and / with _ and omits padding.',
      },
      {
        question: 'Does it handle UTF-8 characters like Chinese, accented letters, and emojis?',
        answer:
          'Yes. Text is encoded via TextEncoder/TextDecoder UTF-8 bytes rather than legacy Latin-1 btoa/atob, preventing garbled Unicode output.',
      },
      {
        question: 'Can it decode Base64 copied from a URL query parameter?',
        answer:
          'Yes. The decoder automatically unescapes percent-encoded sequences such as %2B, %2F, and %3D before decoding.',
      },
    ],
  },
  {
    slug: 'url-encoder',
    name: 'URL Encoder & Decoder',
    shortName: 'URL Encode',
    title: 'URL Encoder & Decoder — Percent-Encode Query Strings',
    description:
      'Percent-encode URLs, query parameters, and UTF-8 strings or decode percent-encoded text locally in your browser. Handles + spaces and flags invalid sequences.',
    category: 'Encoders & Text',
    href: '/url-encoder/',
    badge: 'Offline',
    accentHex: '#0ea5e9',
    iconGlyph: '%20',
    keywords: [
      'url encoder',
      'url decoder',
      'percent encoding',
      'encodeURIComponent online',
      'query string decoder',
    ],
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
    faqs: [
      {
        question: 'Why are spaces encoded as %20 or + in URLs?',
        answer:
          'Standard percent-encoding (encodeURIComponent) encodes spaces as %20, while HTML form query strings often use +. This decoder cleanly converts both back to spaces.',
      },
      {
        question: 'What happens if my input contains a malformed % sequence?',
        answer:
          'Instead of silently corrupting text, the decoder catches invalid percent sequences and displays a clear error message.',
      },
      {
        question: 'Are URLs with API keys or tokens safe to decode here?',
        answer:
          'Yes. All encoding and decoding run entirely offline in your browser with no server requests.',
      },
    ],
  },
  {
    slug: 'escape-text',
    name: 'Escape the Text',
    shortName: 'Escape Text',
    title: 'Escape Text Tool — JSON String Escape & Unescape',
    description:
      'Escape and unescape JSON strings in place: convert newlines to \\n, quotes to \\", tabs, backslashes, and \\uXXXX Unicode escapes privately in your browser.',
    category: 'Encoders & Text',
    href: '/escape-text/',
    badge: 'Offline',
    accentHex: '#8b5cf6',
    iconGlyph: '\\n',
    keywords: [
      'escape text',
      'unescape string',
      'json string escape',
      'newline escape tool',
      'string escaper online',
    ],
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
    faqs: [
      {
        question: 'Does escaping add surrounding double quotes around my string?',
        answer:
          'No. It escapes the string content in place so you can paste it straight into existing JSON quotes, logs, or source code without trimming outer quotes.',
      },
      {
        question: 'Can I unescape double-escaped JSON logs layer by layer?',
        answer:
          'Yes. Each click of Unescape removes exactly one escaping layer, making it easy to inspect nested JSON strings and stack traces.',
      },
      {
        question: 'Are Windows CRLF (\\r\\n) line endings preserved?',
        answer:
          'Yes. The tool remembers original \\r\\n vs \\n line breaks so round-trip editing preserves your original newline convention.',
      },
    ],
  },
  {
    slug: 'uuid-generator',
    name: 'UUID Generator',
    shortName: 'UUID Gen',
    title: 'UUID v4 Generator — Bulk Crypto-Secure GUID Tool',
    description:
      'Generate up to 200 cryptographically secure RFC 4122 UUID v4 / GUID values offline in lowercase and uppercase, with dashed and dashless one-click copy.',
    category: 'Generators & Converters',
    href: '/uuid-generator/',
    badge: 'Offline',
    accentHex: '#14b8a6',
    iconGlyph: 'ID',
    keywords: [
      'uuid generator',
      'uuid v4 generator',
      'guid generator online',
      'bulk uuid generator',
      'crypto random uuid',
    ],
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
    faqs: [
      {
        question: 'Are the generated UUIDs cryptographically secure?',
        answer:
          'Yes. Every UUID v4 is generated locally using the browser Web Crypto API (crypto.getRandomValues) with standard RFC 4122 version 4 and variant bits.',
      },
      {
        question: 'What is the difference between UUID and GUID?',
        answer:
          'UUID (Universally Unique Identifier) and GUID (Globally Unique Identifier) use the same 128-bit format; this tool provides both lowercase and uppercase dashed or dashless variants.',
      },
      {
        question: 'How many UUIDs can I generate at once?',
        answer:
          'You can generate batches of up to 200 UUIDs in one click and copy either an individual value or an entire formatted column.',
      },
    ],
  },
  {
    slug: 'timestamp-converter',
    name: 'Timestamp Converter',
    shortName: 'Timestamps',
    title: 'Timestamp Converter — Unix, FILETIME, .NET Ticks',
    description:
      'Auto-detect and convert Unix epoch (s/ms/us/ns), Windows FILETIME, .NET ticks, ISO 8601, and RFC 2822 dates with nanosecond BigInt precision offline.',
    category: 'Generators & Converters',
    href: '/timestamp-converter/',
    badge: 'Offline',
    accentHex: '#6366f1',
    iconGlyph: 'TS',
    keywords: [
      'timestamp converter',
      'unix epoch converter',
      'windows filetime converter',
      'dotnet ticks to date',
      'iso 8601 converter',
    ],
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
    faqs: [
      {
        question: 'Which timestamp formats are auto-detected?',
        answer:
          'It automatically recognizes Unix seconds, milliseconds, microseconds, and nanoseconds, Windows FILETIME (decimal and hex), .NET ticks, ISO 8601 strings, and RFC 2822 dates.',
      },
      {
        question: 'Why does it use BigInt instead of standard JavaScript Date numbers?',
        answer:
          'JavaScript Date loses sub-millisecond precision and Number loses precision above 2^53. BigInt arithmetic preserves exact nanosecond, FILETIME, and .NET tick values without rounding.',
      },
      {
        question: 'Does it show both UTC and my local timezone?',
        answer:
          'Yes. Every conversion displays UTC and your browser local timezone with its exact UTC offset alongside all numeric epoch formats.',
      },
    ],
  },
  {
    slug: 'png-to-jpg',
    name: 'PNG to JPG Converter',
    shortName: 'PNG to JPG',
    title: 'PNG to JPG Converter — Free Offline Image Converter',
    description:
      'Convert PNG images to JPG locally in your browser with adjustable JPEG quality and clean white transparency fill. Photos never leave your device.',
    category: 'Generators & Converters',
    href: '/png-to-jpg/',
    badge: 'Offline',
    accentHex: '#22c55e',
    iconGlyph: 'JPG',
    keywords: [
      'png to jpg',
      'convert png to jpeg',
      'offline image converter',
      'private png to jpg converter',
      'browser image converter',
    ],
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
    faqs: [
      {
        question: 'Are my PNG images uploaded to a server during conversion?',
        answer:
          'No. Images are decoded and re-encoded into JPEG locally using the HTML5 Canvas API inside your browser, so sensitive screenshots and photos stay completely private.',
      },
      {
        question: 'How does the converter handle transparent PNG backgrounds?',
        answer:
          'Because JPG does not support alpha transparency, transparent areas are automatically filled with a clean solid white background instead of turning black.',
      },
      {
        question: 'What JPEG quality setting should I choose?',
        answer:
          '85%–92% typically gives a sharp image at a fraction of the PNG file size, and the tool immediately shows the resulting KB size and percentage reduction.',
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
