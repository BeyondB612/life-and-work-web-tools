const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

export function formatHTML(html: string): string {
  const blocks: string[] = [];
  const safe = html.replace(/<(script|style)(\s[^>]*)?>[\s\S]*?<\/\1>/gi, (m) => {
    blocks.push(m);
    return `\x00BLOCK${blocks.length - 1}\x00`;
  });
  const tokens = safe.replace(/>\s+</g, '><').match(/<[^>]+>|[^<]+/g) || [];
  let indent = 0;
  const lines: string[] = [];
  let i = 0;

  while (i < tokens.length) {
    const t = tokens[i].replace(/^\s+|\s+$/g, '');
    if (!t) {
      i++;
      continue;
    }
    const open = /^<([a-zA-Z][\w-]*)(\s[^>]*)?>$/.exec(t);
    const isOpen = Boolean(open && !VOID_ELEMENTS.has(open[1].toLowerCase()) && !/\/>$/.test(t));
    if (isOpen && open) {
      const next = (tokens[i + 1] || '').replace(/^\s+|\s+$/g, '');
      const after = (tokens[i + 2] || '').replace(/^\s+|\s+$/g, '');
      if (
        next &&
        next.charAt(0) !== '<' &&
        next.indexOf('\x00BLOCK') === -1 &&
        after === `</${open[1]}>`
      ) {
        lines.push('  '.repeat(indent) + t + next + after);
        i += 3;
        continue;
      }
    }
    if (/^<\//.test(t)) indent = Math.max(0, indent - 1);
    lines.push('  '.repeat(indent) + t);
    if (isOpen) indent++;
    i++;
  }

  return lines.join('\n').replace(/\x00BLOCK(\d+)\x00/g, (_, n: string) => blocks[Number(n)]);
}
