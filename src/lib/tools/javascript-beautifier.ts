const OPS3 = new Set(['===', '!==', '>>>', '<<=', '>>=', '**=', '...']);
const OPS2 = new Set([
  '==',
  '!=',
  '>=',
  '<=',
  '&&',
  '||',
  '=>',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '++',
  '--',
  '**',
  '??',
  '?.',
  '<<',
  '>>',
  '&=',
  '|=',
  '^=',
]);
const PAREN_KW = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'typeof', 'with']);
const UNARY_WD = new Set([
  'return',
  'typeof',
  'case',
  'delete',
  'void',
  'in',
  'of',
  'new',
  'throw',
  'yield',
  'await',
]);

export function beautifyJS(code: string): string {
  let out = '';
  let indent = 0;
  let i = 0;
  let parenDepth = 0;
  let inStr: string | null = null;
  let inLine = false;
  let inBlock = false;
  let escaped = false;
  let lastWord = '';
  let noSpaceNext = false;

  const nl = () => `\n${'  '.repeat(indent)}`;
  const prevSig = () => {
    const m = /(\S)\s*$/.exec(out);
    return m ? m[1] : '';
  };

  while (i < code.length) {
    const ch = code[i];
    const nxt = code[i + 1] || '';

    if (inLine) {
      out += ch;
      lastWord = '';
      if (ch === '\n') {
        inLine = false;
        out += '  '.repeat(indent);
      }
      i++;
      continue;
    }
    if (inBlock) {
      out += ch;
      lastWord = '';
      if (ch === '*' && nxt === '/') {
        out += '/';
        i += 2;
        inBlock = false;
      } else {
        i++;
      }
      continue;
    }
    if (inStr) {
      out += ch;
      lastWord = '';
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === inStr) inStr = null;
      i++;
      continue;
    }
    if (ch === '/' && nxt === '/') {
      inLine = true;
      out += '//';
      lastWord = '';
      i += 2;
      continue;
    }
    if (ch === '/' && nxt === '*') {
      inBlock = true;
      out += '/*';
      lastWord = '';
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inStr = ch;
      out += ch;
      lastWord = '';
      i++;
      continue;
    }

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      if (noSpaceNext) {
        noSpaceNext = false;
      } else {
        const ps = prevSig();
        if (
          out.length &&
          !/[ \t\n]$/.test(out) &&
          ps &&
          '([{,;:'.indexOf(ps) === -1 &&
          '+-*/%=<>!&|?^~'.indexOf(ps) === -1
        ) {
          out += ' ';
        }
      }
      i++;
      continue;
    }

    let op: string | null = null;
    let opLen = 0;
    const three = code.slice(i, i + 3);
    const two = code.slice(i, i + 2);
    if (OPS3.has(three)) {
      op = three;
      opLen = 3;
    } else if (OPS2.has(two)) {
      op = two;
      opLen = 2;
    }
    if (op) {
      if (op === '++' || op === '--' || op === '?.' || op === '...') {
        out = out.replace(/[ \t]+$/, '');
        out += op;
        noSpaceNext = true;
      } else {
        out = out.replace(/[ \t]+$/, '');
        out += ` ${op} `;
      }
      lastWord = '';
      i += opLen;
      continue;
    }

    if (ch === '{') {
      out = out.replace(/[ \t]+$/, '');
      out += ' {';
      indent++;
      out += nl();
      lastWord = '';
      noSpaceNext = false;
      i++;
      continue;
    }
    if (ch === '}') {
      indent = Math.max(0, indent - 1);
      out = out.replace(/[ \t]+$/, '').replace(/\n[ \t]*$/, '');
      out += `\n${'  '.repeat(indent)}}`;
      let j = i + 1;
      while (
        code[j] === ' ' ||
        code[j] === '\n' ||
        code[j] === '\t' ||
        code[j] === '\r'
      ) {
        j++;
      }
      const rest = code.slice(j);
      if (/^(else|catch|finally|while)\b/.test(rest)) out += ' ';
      else if (code[j] === ',' || code[j] === ';' || code[j] === ')') {
        // stay on this line
      } else {
        out += nl();
      }
      lastWord = '';
      noSpaceNext = false;
      i++;
      continue;
    }
    if (ch === ';') {
      out = out.replace(/[ \t]+$/, '');
      if (parenDepth > 0) out += '; ';
      else {
        out += ';';
        out += nl();
      }
      lastWord = '';
      noSpaceNext = false;
      i++;
      continue;
    }
    if (ch === ',') {
      out = out.replace(/[ \t]+$/, '');
      out += ', ';
      lastWord = '';
      i++;
      continue;
    }
    if (ch === '.') {
      out = out.replace(/[ \t]+$/, '');
      out += '.';
      noSpaceNext = true;
      lastWord = '';
      i++;
      continue;
    }
    if (ch === '(') {
      if (PAREN_KW.has(lastWord)) {
        if (out.length && !/[ \t\n]$/.test(out)) out += ' ';
      } else {
        out = out.replace(/[ \t]+$/, '');
      }
      out += '(';
      parenDepth++;
      lastWord = '';
      noSpaceNext = false;
      i++;
      continue;
    }
    if (ch === ')') {
      out = out.replace(/[ \t]+$/, '');
      out += ')';
      parenDepth = Math.max(0, parenDepth - 1);
      lastWord = '';
      i++;
      continue;
    }
    if (ch === '[') {
      const pb = prevSig();
      if (/[\w$)\]'\"`]/.test(pb)) out = out.replace(/[ \t]+$/, '');
      out += '[';
      lastWord = '';
      noSpaceNext = false;
      i++;
      continue;
    }
    if (ch === ']') {
      out = out.replace(/[ \t]+$/, '');
      out += ']';
      lastWord = '';
      i++;
      continue;
    }
    if (ch === '!' || ch === '~') {
      out += ch;
      noSpaceNext = true;
      lastWord = '';
      i++;
      continue;
    }

    if ('=+-*/%<>^&|?:'.indexOf(ch) !== -1) {
      if (ch === ':' && (lastWord === 'case' || lastWord === 'default')) {
        out = out.replace(/[ \t]+$/, '');
        out += ':';
        out += nl();
        lastWord = '';
        noSpaceNext = false;
        i++;
        continue;
      }
      if (ch === '+' || ch === '-') {
        const p = prevSig();
        const unary = !p || '([=:,;!&|?+-*/%<>^~{'.indexOf(p) !== -1 || UNARY_WD.has(lastWord);
        if (unary) {
          if (p === '+' || p === '-') out += ' ';
          out += ch;
          noSpaceNext = true;
        } else {
          out = out.replace(/[ \t]+$/, '');
          out += ` ${ch} `;
        }
        lastWord = '';
        i++;
        continue;
      }
      if (ch === ':') {
        out = out.replace(/[ \t]+$/, '');
        out += ': ';
        lastWord = '';
        i++;
        continue;
      }
      out = out.replace(/[ \t]+$/, '');
      out += ` ${ch} `;
      lastWord = '';
      i++;
      continue;
    }

    if (/[\w$]/.test(ch)) {
      out += ch;
      lastWord += ch;
    } else {
      out += ch;
      lastWord = '';
    }
    noSpaceNext = false;
    i++;
  }

  return `${out
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s+/, '')
    .replace(/\s+$/, '')}\n`;
}
