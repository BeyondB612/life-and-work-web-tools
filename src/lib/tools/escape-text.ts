export interface NewlineBreak {
  offset: number;
  original: string;
}

export interface TextSelection {
  start: number;
  end: number;
}

export function escapeText(text: string, breaks: NewlineBreak[] = []): string {
  const originals = new Map(breaks.map((entry) => [entry.offset, entry.original]));
  return text.replace(/\r\n|[\u0000-\u001f"\\]|\p{Surrogate}/gu, (character, offset: number) => {
    const remembered = originals.get(offset);
    if (remembered !== undefined) return remembered;
    return JSON.stringify(character).slice(1, -1);
  });
}

export function unescapeText(
  text: string,
  breaks: NewlineBreak[] = []
): { text: string; breaks: NewlineBreak[] } {
  const originals = new Map(breaks.map((entry) => [entry.offset, entry.original]));
  const result: NewlineBreak[] = [];
  let output = '';
  let end = 0;
  let previousCR = false;

  for (const match of text.matchAll(/\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})|\r\n|\r|\n/g)) {
    const index = match.index ?? 0;
    output += text.slice(end, index);
    const escaped = match[0].startsWith('\\');
    const value: string = escaped ? JSON.parse(`"${match[0]}"`) : match[0];
    if (/^[\r\n]+$/.test(value)) {
      const original = escaped ? match[0] : originals.get(index) || escapeText(match[0]);
      if (previousCR && index === end && value === '\n') {
        result[result.length - 1].original += original;
      } else {
        result.push({ offset: output.length, original });
        output += '\n';
      }
    } else {
      output += value;
    }
    previousCR = value === '\r';
    end = index + match[0].length;
  }

  return { text: output + text.slice(end), breaks: result };
}

export function updateNewlineBreaks(
  previous: string,
  next: string,
  breaks: NewlineBreak[],
  selection?: TextSelection | null
): NewlineBreak[] {
  let start: number | undefined;
  let end: number | undefined;

  if (selection) {
    const inserted = next.length - previous.length + selection.end - selection.start;
    if (
      inserted >= 0 &&
      next.slice(0, selection.start) === previous.slice(0, selection.start) &&
      next.slice(selection.start + inserted) === previous.slice(selection.end)
    ) {
      start = selection.start;
      end = selection.end;
    }
  }

  if (start === undefined || end === undefined) {
    start = 0;
    while (start < previous.length && start < next.length && previous[start] === next[start]) {
      start++;
    }
    end = previous.length;
    let nextEnd = next.length;
    while (end > start && nextEnd > start && previous[end - 1] === next[nextEnd - 1]) {
      end--;
      nextEnd--;
    }
  }

  const shift = next.length - previous.length;
  const resolvedStart = start;
  const resolvedEnd = end;
  return breaks
    .filter((entry) => entry.offset < resolvedStart || entry.offset >= resolvedEnd)
    .map((entry) => ({
      offset: entry.offset < resolvedStart ? entry.offset : entry.offset + shift,
      original: entry.original,
    }));
}
