export type JsonParseResult =
  | { ok: true; value: unknown }
  | { ok: false; error: string; position: number | null; line: number | null; col: number | null };

export type JsonFormatResult =
  | { ok: true; output: string }
  | { ok: false; error: string; position: number | null; line: number | null; col: number | null };

interface ScanError {
  message: string;
  position: number;
  line: number;
  col: number;
}

function jsonErrorPosition(text: string): ScanError | null {
  let i = 0;
  const n = text.length;

  function pos() {
    const upTo = text.slice(0, i);
    return { position: i, line: upTo.split('\n').length, col: i - upTo.lastIndexOf('\n') };
  }

  function err(message: string): ScanError {
    const p = pos();
    return { message, position: p.position, line: p.line, col: p.col };
  }

  function skipWs() {
    while (i < n && ' \t\n\r'.indexOf(text[i]) !== -1) i++;
  }

  function expectLit(word: string): ScanError | null {
    if (text.slice(i, i + word.length) === word) {
      i += word.length;
      return null;
    }
    return err(`Unexpected token '${text[i]}'`);
  }

  function parseString(): ScanError | null {
    i++;
    while (i < n) {
      const ch = text[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"') {
        i++;
        return null;
      }
      if (ch < ' ') return err('Unescaped control character in string');
      i++;
    }
    return err('Unterminated string');
  }

  function parseNumber(): ScanError | null {
    if (text[i] === '-') i++;
    if (text[i] === '0') i++;
    else if (text[i] >= '1' && text[i] <= '9') {
      while (text[i] >= '0' && text[i] <= '9') i++;
    } else {
      return err(`Unexpected token '${text[i] || ''}' in number`);
    }
    if (text[i] === '.') {
      i++;
      if (!(text[i] >= '0' && text[i] <= '9')) return err('Expected digit after decimal point');
      while (text[i] >= '0' && text[i] <= '9') i++;
    }
    if (text[i] === 'e' || text[i] === 'E') {
      i++;
      if (text[i] === '+' || text[i] === '-') i++;
      if (!(text[i] >= '0' && text[i] <= '9')) return err('Expected digit in exponent');
      while (text[i] >= '0' && text[i] <= '9') i++;
    }
    return null;
  }

  function parseObject(): ScanError | null {
    i++;
    skipWs();
    if (text[i] === '}') {
      i++;
      return null;
    }
    while (true) {
      skipWs();
      if (text[i] !== '"') {
        return err(
          text[i] === '}' ? "Unexpected token '}'" : 'Expected double-quoted property name'
        );
      }
      const e = parseString();
      if (e) return e;
      skipWs();
      if (text[i] !== ':') return err("Expected ':' after property name");
      i++;
      const v = parseValue();
      if (v) return v;
      skipWs();
      if (text[i] === ',') {
        i++;
        continue;
      }
      if (text[i] === '}') {
        i++;
        return null;
      }
      return err("Expected ',' or '}' after property value");
    }
  }

  function parseArray(): ScanError | null {
    i++;
    skipWs();
    if (text[i] === ']') {
      i++;
      return null;
    }
    while (true) {
      const v = parseValue();
      if (v) return v;
      skipWs();
      if (text[i] === ',') {
        i++;
        continue;
      }
      if (text[i] === ']') {
        i++;
        return null;
      }
      return err("Expected ',' or ']' after array element");
    }
  }

  function parseValue(): ScanError | null {
    skipWs();
    if (i >= n) return err('Unexpected end of JSON input');
    const ch = text[i];
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === '"') return parseString();
    if (ch === 't') return expectLit('true');
    if (ch === 'f') return expectLit('false');
    if (ch === 'n') return expectLit('null');
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    return err(`Unexpected token '${ch}'`);
  }

  const e = parseValue();
  if (e) return e;
  skipWs();
  if (i < n) return err(`Unexpected token '${text[i]}' after top-level value`);
  return null;
}

export function jsonParseWithPos(text: string): JsonParseResult {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    const msg = e instanceof Error && e.message ? e.message : 'Invalid JSON';
    const m = /\(line (\d+) column (\d+)\)/.exec(msg);
    if (m) {
      return {
        ok: false,
        error: msg,
        position: null,
        line: parseInt(m[1], 10),
        col: parseInt(m[2], 10),
      };
    }
    const p = /position (\d+)/.exec(msg);
    let line: number | null = null;
    let col: number | null = null;
    let pos: number | null = null;
    if (p) {
      pos = parseInt(p[1], 10);
      const upTo = text.slice(0, pos);
      line = upTo.split('\n').length;
      col = pos - upTo.lastIndexOf('\n');
    } else {
      const scanned = jsonErrorPosition(text);
      if (scanned) {
        line = scanned.line;
        col = scanned.col;
        pos = scanned.position;
      }
    }
    return { ok: false, error: msg, position: pos, line, col };
  }
}

export function formatJSON(text: string, indent: number | string = 2): JsonFormatResult {
  const r = jsonParseWithPos(text);
  if (!r.ok) return r;
  return { ok: true, output: JSON.stringify(r.value, null, indent || 2) };
}

export function minifyJSON(text: string): JsonFormatResult {
  const r = jsonParseWithPos(text);
  if (!r.ok) return r;
  return { ok: true, output: JSON.stringify(r.value) };
}
