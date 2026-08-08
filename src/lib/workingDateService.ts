/**
 * Centralized Global Working Date Service
 * Ensures synchronized local date & time handling based on the configured Business Timezone.
 */

export interface TimezoneOption {
  value: string;
  label: string;
  abbrev: string;
}

export const COMMON_BUSINESS_TIMEZONES: TimezoneOption[] = [
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA - UTC+8)', abbrev: 'WITA' },
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB - UTC+7)', abbrev: 'WIB' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT - UTC+9)', abbrev: 'WIT' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT - UTC+8)', abbrev: 'SGT' },
  { value: 'Asia/Taipei', label: 'Asia/Taipei (CST - UTC+8)', abbrev: 'CST' },
  { value: 'Asia/Bangkok', label: 'Asia/Bangkok (ICT - UTC+7)', abbrev: 'ICT' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST - UTC+9)', abbrev: 'JST' },
  { value: 'UTC', label: 'Coordinated Universal Time (UTC)', abbrev: 'UTC' },
];

/**
 * Extracts clean IANA timezone string from raw setting value (e.g., "Asia/Jakarta (UTC+7)" -> "Asia/Jakarta")
 */
export function cleanTimezoneString(rawTimezone?: string): string {
  if (!rawTimezone) return 'Asia/Makassar';
  const trimmed = rawTimezone.trim();
  const firstWord = trimmed.split(' ')[0];
  return firstWord || 'Asia/Makassar';
}

/**
 * Gets standard abbreviation (WITA, WIB, WIT, SGT, CST, etc.) for a timezone
 */
export function getTimezoneAbbrev(rawTimezone?: string): string {
  const cleanTz = cleanTimezoneString(rawTimezone);
  const matched = COMMON_BUSINESS_TIMEZONES.find(t => t.value === cleanTz);
  if (matched) return matched.abbrev;

  const lower = cleanTz.toLowerCase();
  if (lower.includes('jakarta') || lower.includes('wib')) return 'WIB';
  if (lower.includes('makassar') || lower.includes('wita')) return 'WITA';
  if (lower.includes('jayapura') || lower.includes('wit')) return 'WIT';
  if (lower.includes('singapore') || lower.includes('sgt')) return 'SGT';
  if (lower.includes('taipei') || lower.includes('cst')) return 'CST';
  if (lower.includes('tokyo') || lower.includes('jst')) return 'JST';
  if (lower.includes('bangkok') || lower.includes('ict')) return 'ICT';

  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: cleanTz, timeZoneName: 'short' }).formatToParts(new Date());
    const tzName = parts.find(p => p.type === 'timeZoneName')?.value;
    return tzName || cleanTz;
  } catch {
    return 'WITA';
  }
}

export interface ZonedDateParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
  dateStr: string;        // YYYY-MM-DD
  timeStr: string;        // HH:mm:ss
  timeShortStr: string;   // HH:mm
  dayOfWeek: string;      // e.g. "Kamis"
  formattedLong: string;  // e.g. "Kamis, 30 Juli 2026"
  formattedMedium: string;// e.g. "30 Jul 2026"
  tzAbbrev: string;       // e.g. "WITA"
  dateWithTz: string;     // e.g. "2026-07-30 (WITA)"
}

/**
 * Calculates date parts in the given business timezone for any Date instance
 */
export function getZonedDateParts(date: Date = new Date(), rawTimezone?: string): ZonedDateParts {
  const cleanTz = cleanTimezoneString(rawTimezone);
  const tzAbbrev = getTimezoneAbbrev(cleanTz);

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: cleanTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const parts = formatter.formatToParts(date);
    const getPart = (type: string) => parts.find(p => p.type === type)?.value || '00';

    const year = getPart('year');
    const month = getPart('month');
    const day = getPart('day');
    const hour = getPart('hour');
    const minute = getPart('minute');
    const second = getPart('second');

    const dateStr = `${year}-${month}-${day}`;
    const timeStr = `${hour}:${minute}:${second}`;
    const timeShortStr = `${hour}:${minute}`;

    const longFormatter = new Intl.DateTimeFormat('id-ID', {
      timeZone: cleanTz,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const formattedLong = longFormatter.format(date);

    const medFormatter = new Intl.DateTimeFormat('id-ID', {
      timeZone: cleanTz,
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
    const formattedMedium = medFormatter.format(date);

    const dayFormatter = new Intl.DateTimeFormat('id-ID', { timeZone: cleanTz, weekday: 'long' });
    const dayOfWeek = dayFormatter.format(date);

    return {
      year,
      month,
      day,
      hour,
      minute,
      second,
      dateStr,
      timeStr,
      timeShortStr,
      dayOfWeek,
      formattedLong,
      formattedMedium,
      tzAbbrev,
      dateWithTz: `${dateStr} (${tzAbbrev})`
    };
  } catch (err) {
    const year = date.getFullYear().toString();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    const second = String(date.getSeconds()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    return {
      year,
      month,
      day,
      hour,
      minute,
      second,
      dateStr,
      timeStr: `${hour}:${minute}:${second}`,
      timeShortStr: `${hour}:${minute}`,
      dayOfWeek: 'Hari ini',
      formattedLong: dateStr,
      formattedMedium: dateStr,
      tzAbbrev,
      dateWithTz: `${dateStr} (${tzAbbrev})`
    };
  }
}

/**
 * Returns YYYY-MM-DD string for current time in configured business timezone
 */
export function getWorkingDateStr(rawTimezone?: string, date: Date = new Date()): string {
  return getZonedDateParts(date, rawTimezone).dateStr;
}

/**
 * Formats a timestamp into a formatted string in the business timezone
 */
export function formatInBusinessTz(
  timestamp?: string | number | Date,
  rawTimezone?: string,
  options: { includeTime?: boolean; includeTz?: boolean; format?: 'short' | 'long' | 'dateOnly' | 'timeOnly' } = {}
): string {
  if (!timestamp) return '-';
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) return String(timestamp);

  const parts = getZonedDateParts(d, rawTimezone);
  const tzSuffix = options.includeTz ? ` ${parts.tzAbbrev}` : '';

  if (options.format === 'dateOnly') {
    return `${parts.dateStr}${tzSuffix}`;
  }
  if (options.format === 'timeOnly') {
    return `${parts.timeShortStr}${tzSuffix}`;
  }
  if (options.format === 'long') {
    return `${parts.formattedLong}${options.includeTime ? ` ${parts.timeShortStr}` : ''}${tzSuffix}`;
  }

  return `${parts.formattedMedium}${options.includeTime ? ` ${parts.timeShortStr}` : ''}${tzSuffix}`;
}
