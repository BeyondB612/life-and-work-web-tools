import assert from 'node:assert/strict';
import test from 'node:test';

import { b64Decode, b64Encode } from '../src/lib/tools/base64.ts';
import { beautifyCSS, minifyCSS } from '../src/lib/tools/css-minifier.ts';
import { escapeText, unescapeText, updateNewlineBreaks } from '../src/lib/tools/escape-text.ts';
import { formatHTML } from '../src/lib/tools/html-formatter.ts';
import { beautifyJS } from '../src/lib/tools/javascript-beautifier.ts';
import { formatJSON, jsonParseWithPos, minifyJSON } from '../src/lib/tools/json-formatter.ts';
import { convertTime, dateToTimestamp, timestampToDate } from '../src/lib/tools/timestamp-converter.ts';
import { urlDecode, urlEncode } from '../src/lib/tools/url-encoder.ts';
import { generateUUID } from '../src/lib/tools/uuid-generator.ts';

test('Base64 encodes/decodes UTF-8, URL-safe, and percent-escaped strings', () => {
  const sample = 'Hello 世界 🚀?a=1&b=2';
  const std = b64Encode(sample);
  assert.equal(b64Decode(std), sample);

  const urlSafe = b64Encode(sample, true);
  assert.equal(/[+/=]/.test(urlSafe), false);
  assert.equal(b64Decode(urlSafe), sample);

  assert.equal(b64Decode(encodeURIComponent(std)), sample);
  assert.throws(() => b64Decode('%E0%A4%A'), URIError);
});

test('JSON formatter beautifies, minifies, and reports line/col errors', () => {
  const fmt = formatJSON('{"a":1,"b":[2,3]}', 2);
  assert.equal(fmt.ok, true);
  if (fmt.ok) assert.ok(fmt.output.includes('\n  "a": 1'));

  const min = minifyJSON('{\n  "a": 1\n}');
  assert.equal(min.ok, true);
  if (min.ok) assert.equal(min.output, '{"a":1}');

  const bad = jsonParseWithPos('{\n  "a": 1,\n  "b": \n}');
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.ok(bad.line !== null && bad.line >= 3);
    assert.ok(bad.col !== null && bad.col >= 1);
  }
});

test('HTML formatter indents blocks, keeps short inline text, and preserves script/style', () => {
  const html = '<div><h1>Title</h1><script>if(a<b){x=1;}</script><style>a{color:red;}</style></div>';
  const out = formatHTML(html);
  assert.ok(out.includes('  <h1>Title</h1>'));
  assert.ok(out.includes('<script>if(a<b){x=1;}</script>'));
  assert.ok(out.includes('<style>a{color:red;}</style>'));
});

test('CSS minifier and beautifier handle comments, zero units, and formatting', () => {
  const min = minifyCSS('/* note */ .a { margin: 0px; color: red; }');
  assert.equal(min, '.a{margin:0;color:red}');

  const pretty = beautifyCSS('.a{margin:0;color:red}');
  assert.ok(pretty.includes('.a {\n  margin: 0;\n  color: red;\n}'));
});

test('JavaScript beautifier formats loops, strings, template literals, and unary operators', () => {
  const out = beautifyJS('function f(x){const y=-x;for(let i=0;i<3;i++){console.log(`v:${y}`);}}');
  assert.ok(out.includes('function f(x) {'));
  assert.ok(out.includes('const y = -x;'));
  assert.ok(out.includes('for (let i = 0; i < 3; i++) {'));
  assert.ok(out.includes('console.log(`v:${y}`);'));
});

test('UUID generator produces valid RFC 4122 v4 UUIDs', () => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const set = new Set<string>();
  for (let i = 0; i < 50; i++) {
    const id = generateUUID();
    assert.match(id, uuidRegex);
    set.add(id);
  }
  assert.equal(set.size, 50);
});

test('Timestamp converter handles Unix, FILETIME, .NET ticks, ISO, RFC, and errors', () => {
  assert.equal(timestampToDate(0, 's')?.iso, '1970-01-01T00:00:00.000Z');
  assert.equal(dateToTimestamp('1970-01-01T00:00:00Z')?.seconds, 0);

  const epoch = convertTime('1700000000', 'auto');
  assert.equal(epoch.ok, true);
  if (epoch.ok) {
    assert.equal(epoch.format, 's');
    const isoRow = epoch.rows.find((r) => r.id === 'iso');
    assert.equal(isoRow?.value, '2023-11-14T22:13:20.000Z');
    const ftRow = epoch.rows.find((r) => r.id === 'filetime');
    assert.equal(ftRow?.value, '133444736000000000');
  }

  const ft = convertTime('133444736000000000', 'auto');
  assert.equal(ft.ok, true);
  if (ft.ok) {
    assert.equal(ft.format, 'filetime');
    assert.equal(ft.rows.find((r) => r.id === 's')?.value, '1700000000');
  }

  const dotnet = convertTime('638356032000000000', 'auto');
  assert.equal(dotnet.ok, true);
  if (dotnet.ok) {
    assert.equal(dotnet.format, 'dotnet');
  }

  const invalid = convertTime('2025-02-30', 'iso');
  assert.equal(invalid.ok, false);
});

test('URL encoder/decoder handles UTF-8, plus signs, and malformed sequences', () => {
  const encoded = urlEncode('hello world & 中文');
  assert.equal(encoded, 'hello%20world%20%26%20%E4%B8%AD%E6%96%87');
  const decoded = urlDecode('hello+world%20%26%20%E4%B8%AD%E6%96%87');
  assert.deepEqual(decoded, { ok: true, output: 'hello world & 中文' });
  const bad = urlDecode('%E0%A4%A');
  assert.equal(bad.ok, false);
});

test('Escape text unescapes, remembers newline styles across edits, and re-escapes', () => {
  const src = 'a\\r\\nb\\nc';
  const unescaped = unescapeText(src);
  assert.equal(unescaped.text, 'a\nb\nc');
  assert.equal(escapeText(unescaped.text, unescaped.breaks), src);

  // Edit middle line without losing original \r\n and \n styles
  const edited = 'a\nbbb\nc';
  const updatedBreaks = updateNewlineBreaks(unescaped.text, edited, unescaped.breaks, {
    start: 2,
    end: 3,
  });
  assert.equal(escapeText(edited, updatedBreaks), 'a\\r\\nbbb\\nc');
});
