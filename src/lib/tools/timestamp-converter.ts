export type TimeFormatId =
  | 'auto'
  | 's'
  | 'ms'
  | 'us'
  | 'ns'
  | 'filetime'
  | 'filetime-hex'
  | 'dotnet'
  | 'iso'
  | 'rfc';

export interface TimeRow {
  id: string;
  format: string;
  value: string;
  note?: string;
}

export type ConvertTimeResult =
  | {
      ok: true;
      format: Exclude<TimeFormatId, 'auto'>;
      formatLabel: string;
      assumedUTC: boolean;
      ambiguous: boolean;
      rows: TimeRow[];
    }
  | { ok: false; error: string };

export const TIME_LABELS: Record<Exclude<TimeFormatId, 'auto'>, string> = {
  s: 'Epoch / Unix time (seconds)',
  ms: 'Unix time (milliseconds)',
  us: 'Unix time (microseconds)',
  ns: 'Unix time (nanoseconds)',
  filetime: 'Windows FILETIME',
  'filetime-hex': 'Windows FILETIME (hex)',
  dotnet: '.NET DateTime ticks',
  iso: 'ISO 8601 / SQL date-time',
  rfc: 'RFC 2822 / HTTP date',
};

const TIME_PRECISION: Record<'s' | 'ms' | 'us' | 'ns', number> = {
  s: 9,
  ms: 6,
  us: 3,
  ns: 0,
};

const FILETIME_EPOCH = 116444736000000000n;
const DOTNET_EPOCH = 621355968000000000n;
const DOTNET_MAX = 3155378975999999999n;
const TIME_MIN = -DOTNET_EPOCH * 100n;
const TIME_MAX = (DOTNET_MAX + 1n - DOTNET_EPOCH) * 100n - 1n;

const ISO_TIME =
  /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})(?:[Tt ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(?:\s?(Z|UTC|GMT|[+-]\d{2}:?\d{2}(?::?\d{2})?))?)?$/i;
const RFC_TIME =
  /^(?:(Sun|Mon|Tue|Wed|Thu|Fri|Sat),\s+)?(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?(?:\s+(GMT|UTC|UT|Z|[+-]\d{4}))?$/i;

export function timestampToDate(ts: number, unit: 's' | 'ms' = 's') {
  const ms = unit === 'ms' ? ts : ts * 1000;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return null;
  return {
    iso: d.toISOString(),
    utc: d.toUTCString(),
    local: d.toString(),
    date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`,
  };
}

export function dateToTimestamp(input: string | number | Date) {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return { seconds: Math.floor(d.getTime() / 1000), ms: d.getTime() };
}

type InternalParsed = { ok: true; ns: bigint; assumedUTC: boolean } | { ok: false; error: string };

function floorTime(value: bigint, divisor: bigint): bigint {
  const quotient = value / divisor;
  return value < 0n && value % divisor !== 0n ? quotient - 1n : quotient;
}

function checkedTime(ns: bigint): InternalParsed {
  if (ns < TIME_MIN || ns > TIME_MAX) {
    return { ok: false, error: 'Supported dates range from 0001-01-01 through 9999-12-31 UTC.' };
  }
  return { ok: true, ns, assumedUTC: false };
}

function parseNumericTime(
  text: string,
  format: 's' | 'ms' | 'us' | 'ns' | 'filetime' | 'filetime-hex' | 'dotnet'
): InternalParsed {
  if (format === 's' || format === 'ms' || format === 'us' || format === 'ns') {
    const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(text);
    const precision = TIME_PRECISION[format];
    if (!match || (match[3] || '').length > precision) {
      return {
        ok: false,
        error: `Enter a number with at most ${precision} decimal places for ${TIME_LABELS[format]}.`,
      };
    }
    const scale = 10n ** BigInt(precision);
    const fraction = (match[3] || '').padEnd(precision, '0');
    const ns = BigInt(match[2]) * scale + BigInt(fraction || '0');
    return checkedTime(match[1] === '-' ? -ns : ns);
  }
  const hex = format === 'filetime-hex';
  if (!(hex ? /^0x[0-9a-f]{1,16}$/i : /^\+?\d+$/).test(text)) {
    return {
      ok: false,
      error: hex
        ? 'Enter a hexadecimal FILETIME beginning with 0x.'
        : 'Enter a non-negative integer tick count.',
    };
  }
  const ticks = BigInt(text);
  const max = format === 'dotnet' ? DOTNET_MAX : 18446744073709551615n;
  if (ticks > max) {
    return { ok: false, error: "That tick count is outside the format's valid range." };
  }
  return checkedTime((ticks - (format === 'dotnet' ? DOTNET_EPOCH : FILETIME_EPOCH)) * 100n);
}

function parseCalendarTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  fraction: string | undefined,
  zone: string | undefined,
  weekday?: string
): InternalParsed {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hour ||
    date.getUTCMinutes() !== minute ||
    date.getUTCSeconds() !== second
  ) {
    return {
      ok: false,
      error: 'That date or time is invalid. Check the calendar date and use seconds from 00 to 59.',
    };
  }
  if (
    weekday &&
    ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][date.getUTCDay()] !== weekday.toLowerCase()
  ) {
    return { ok: false, error: 'The weekday does not match the calendar date.' };
  }
  let offsetSeconds = 0;
  if (zone && !/^(?:z|gmt|utc|ut)$/i.test(zone)) {
    const parts = /^([+-])(\d{2}):?(\d{2})(?::?(\d{2}))?$/.exec(zone);
    if (!parts || Number(parts[2]) > 23 || Number(parts[3]) > 59 || Number(parts[4] || 0) > 59) {
      return { ok: false, error: 'That timezone offset is invalid.' };
    }
    offsetSeconds =
      (Number(parts[2]) * 3600 + Number(parts[3]) * 60 + Number(parts[4] || 0)) *
      (parts[1] === '-' ? -1 : 1);
  }
  const result = checkedTime(
    BigInt(date.getTime()) * 1000000n +
      BigInt((fraction || '').padEnd(9, '0')) -
      BigInt(offsetSeconds) * 1000000000n
  );
  if (result.ok) result.assumedUTC = !zone;
  return result;
}

function parseTextTime(text: string, format: 'iso' | 'rfc'): InternalParsed {
  if (format === 'iso') {
    const match = ISO_TIME.exec(text);
    if (match) {
      return parseCalendarTime(
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        Number(match[4] || 0),
        Number(match[5] || 0),
        Number(match[6] || 0),
        match[7],
        match[8]
      );
    }
  }
  if (format === 'rfc') {
    const match = RFC_TIME.exec(text);
    if (match) {
      const month =
        ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(
          match[3].toLowerCase()
        ) + 1;
      return parseCalendarTime(
        Number(match[4]),
        month,
        Number(match[2]),
        Number(match[5]),
        Number(match[6]),
        Number(match[7] || 0),
        '',
        match[8],
        match[1]
      );
    }
  }
  return { ok: false, error: 'Use YYYY-MM-DD, an ISO/SQL date-time, or an RFC/HTTP date.' };
}

function formatTimeNumber(ns: bigint, precision: number): string {
  const negative = ns < 0n;
  const absolute = negative ? -ns : ns;
  const scale = 10n ** BigInt(precision);
  const fraction = precision
    ? String(absolute % scale)
        .padStart(precision, '0')
        .replace(/0+$/, '')
    : '';
  return `${negative ? '-' : ''}${String(absolute / scale)}${fraction ? `.${fraction}` : ''}`;
}

function timeRows(ns: bigint): TimeRow[] {
  const date = new Date(Number(floorTime(ns, 1000000n)));
  const subsecond = ns - floorTime(ns, 1000000000n) * 1000000000n;
  const fraction = String(subsecond).padStart(9, '0').replace(/0+$/, '').padEnd(3, '0');
  const iso = date.toISOString().replace(/\.\d{3}Z$/, `.${fraction}Z`);
  const filetime = floorTime(ns, 100n) + FILETIME_EPOCH;
  const ticksNote = ns % 100n ? 'Truncated to 100 ns precision.' : '';
  const filetimeNote = filetime < 0n ? 'FILETIME starts at 1601-01-01 UTC.' : ticksNote;

  const localDate = new Date(0);
  localDate.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  localDate.setUTCHours(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
  const offset = (localDate.getTime() - date.getTime()) / 1000;
  let offsetText =
    (offset < 0 ? '-' : '+') +
    String(Math.floor(Math.abs(offset) / 3600)).padStart(2, '0') +
    ':' +
    String(Math.floor(Math.abs(offset) / 60) % 60).padStart(2, '0');
  if (offset % 60) offsetText += `:${String(Math.abs(offset) % 60).padStart(2, '0')}`;
  const local = localDate.toISOString().replace(/\.\d{3}Z$/, `.${fraction}${offsetText}`);
  const wholeSecondsNote = subsecond ? 'Subsecond precision is omitted in this format.' : '';

  return [
    { id: 's', format: TIME_LABELS.s, value: formatTimeNumber(ns, 9) },
    { id: 'ms', format: TIME_LABELS.ms, value: formatTimeNumber(ns, 6) },
    { id: 'us', format: TIME_LABELS.us, value: formatTimeNumber(ns, 3) },
    { id: 'ns', format: TIME_LABELS.ns, value: String(ns) },
    {
      id: 'filetime',
      format: TIME_LABELS.filetime,
      value: filetime < 0n ? 'Not representable' : String(filetime),
      note: filetimeNote || undefined,
    },
    {
      id: 'filetime-hex',
      format: TIME_LABELS['filetime-hex'],
      value:
        filetime < 0n
          ? 'Not representable'
          : `0x${filetime.toString(16).padStart(16, '0').toUpperCase()}`,
      note: filetimeNote || undefined,
    },
    {
      id: 'dotnet',
      format: TIME_LABELS.dotnet,
      value: String(floorTime(ns, 100n) + DOTNET_EPOCH),
      note: ticksNote || undefined,
    },
    { id: 'utc', format: 'UTC time', value: iso.replace('T', ' ').replace('Z', ' UTC') },
    { id: 'local', format: 'Local time (with timezone)', value: local },
    { id: 'iso', format: 'ISO 8601 / RFC 3339 (UTC)', value: iso },
    {
      id: 'rfc',
      format: 'RFC 2822',
      value: date.toUTCString().replace('GMT', '+0000'),
      note: wholeSecondsNote || undefined,
    },
    {
      id: 'http',
      format: 'HTTP date (RFC 1123)',
      value: date.toUTCString(),
      note: wholeSecondsNote || undefined,
    },
    { id: 'sql', format: 'SQL date/time (UTC)', value: iso.replace('T', ' ').slice(0, -1) },
    { id: 'date', format: 'Date (UTC)', value: iso.slice(0, 10) },
    { id: 'time', format: 'Time (UTC)', value: iso.slice(11, -1) },
  ];
}

export function convertTime(input: string, format: TimeFormatId = 'auto'): ConvertTimeResult {
  const text = String(input).trim();
  if (!text || text.length > 128) {
    return { ok: false, error: 'Enter one timestamp or date, up to 128 characters.' };
  }
  if (format !== 'auto' && !Object.prototype.hasOwnProperty.call(TIME_LABELS, format)) {
    return { ok: false, error: 'Select a supported input format.' };
  }

  let resolvedFormat: Exclude<TimeFormatId, 'auto'>;
  let result: InternalParsed | undefined;
  let ambiguous = false;

  if (format === 'auto') {
    if (/^0x/i.test(text)) {
      resolvedFormat = 'filetime-hex';
    } else if (/^(?:\d{4}|[+-]\d{6})-/.test(text)) {
      resolvedFormat = 'iso';
    } else if (RFC_TIME.test(text)) {
      resolvedFormat = 'rfc';
    } else {
      const numeric = /^[+-]?(\d+)(?:\.\d+)?$/.exec(text);
      if (!numeric) {
        return {
          ok: false,
          error:
            'Format not recognized. Enter a numeric timestamp, an ISO/SQL date-time, or an RFC/HTTP date.',
        };
      }
      const digits = numeric[1].replace(/^0+(?=\d)/, '').length;
      const base: 's' | 'ms' | 'us' | 'ns' =
        digits <= 11 ? 's' : digits <= 14 ? 'ms' : digits <= 17 ? 'us' : 'ns';
      resolvedFormat = base;
      const candidates: Array<'s' | 'ms' | 'us' | 'ns' | 'filetime' | 'dotnet'> = [base];
      if (/^\+?\d{15,19}$/.test(text)) candidates.push('filetime', 'dotnet');
      const now = BigInt(Date.now()) * 1000000n;
      let bestDistance: bigint | undefined;
      for (const candidate of candidates) {
        const parsed = parseNumericTime(text, candidate);
        if (!parsed.ok) continue;
        const distance = parsed.ns > now ? parsed.ns - now : now - parsed.ns;
        if (bestDistance === undefined || distance < bestDistance) {
          bestDistance = distance;
          result = parsed;
          resolvedFormat = candidate;
        }
      }
      ambiguous = candidates.filter((candidate) => parseNumericTime(text, candidate).ok).length > 1;
    }
  } else {
    resolvedFormat = format;
  }

  if (!result) {
    result =
      resolvedFormat === 'iso' || resolvedFormat === 'rfc'
        ? parseTextTime(text, resolvedFormat)
        : parseNumericTime(text, resolvedFormat);
  }
  if (!result.ok) return result;

  return {
    ok: true,
    format: resolvedFormat,
    formatLabel: TIME_LABELS[resolvedFormat],
    assumedUTC: result.assumedUTC,
    ambiguous,
    rows: timeRows(result.ns),
  };
}
