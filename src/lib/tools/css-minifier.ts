export function minifyCSS(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/\b0(px|em|rem|%|pt|pc|in|cm|mm|ex|ch|vw|vh|vmin|vmax)\b/g, '0')
    .trim();
}

export function beautifyCSS(css: string): string {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '';
  let indent = 0;
  let i = 0;

  while (i < clean.length) {
    const ch = clean[i];
    if (ch === '{') {
      out = out.replace(/\s+$/, '');
      out += ` {\n${'  '.repeat(++indent)}`;
    } else if (ch === '}') {
      indent = Math.max(0, indent - 1);
      out = out.replace(/[\s]+$/, '');
      const lastCh = out.charAt(out.length - 1);
      if (lastCh && lastCh !== ';' && lastCh !== '{' && lastCh !== '}') out += ';';
      out += `\n${'  '.repeat(indent)}}`;
      let j = i + 1;
      while (
        clean[j] === ' ' ||
        clean[j] === '\n' ||
        clean[j] === '\t' ||
        clean[j] === '\r'
      ) {
        j++;
      }
      if (clean[j] && clean[j] !== '}') out += `\n${'  '.repeat(indent)}`;
    } else if (ch === ';') {
      out += `;\n${'  '.repeat(indent)}`;
    } else if (ch === '\n' || ch === '\r') {
      // skip original line breaks
    } else {
      out += ch;
    }
    i++;
  }

  out = out
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .replace(/^\s+/, '')
    .replace(/\s+$/, '');

  const lines = out.split('\n').map((line) => {
    if (/{\s*$/.test(line)) return line;
    return line.replace(/^(\s*[\w-]+\s*):(\S)/, '$1: $2');
  });
  return `${lines.join('\n')}\n`;
}
