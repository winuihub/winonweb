/** A calendar date with no time or time zone: `month` counts from 0, as in `Date`. */
export interface Ymd {
  year: number;
  month: number;
  day: number;
}

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

/** Days in a month (0-based). */
export const daysIn = (year: number, month: number): number => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

/** A date at noon UTC, so that no time zone moves its day. */
export const utc = (d: Ymd): Date => new Date(Date.UTC(d.year, d.month, d.day, 12));

/** The date of a `Date` in UTC (the inverse of `utc`). */
export const fromUtc = (d: Date): Ymd => ({ year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() });

/** The date of a `Date` in local time. */
export const fromLocal = (d: Date): Ymd => ({ year: d.getFullYear(), month: d.getMonth(), day: d.getDate() });

/** A `Date` at local midnight. */
export const toLocal = (d: Ymd): Date => new Date(d.year, d.month, d.day);

/** Today, in local time. */
export const today = (): Ymd => fromLocal(new Date());

/** `YYYY-MM-DD`, or null when that is not a date. */
export function parseDate(value: string | null | undefined): Ymd | null {
  const m = /^(\d{4,})-(\d{2})-(\d{2})$/.exec((value ?? '').trim());
  if (!m) return null;
  const d = { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
  return d.month >= 0 && d.month < 12 && d.day >= 1 && d.day <= daysIn(d.year, d.month) ? d : null;
}

/** `YYYY-MM-DD`. */
export const formatDate = (d: Ymd): string => `${pad(d.year, 4)}-${pad(d.month + 1)}-${pad(d.day)}`;

/** Days from 1970-01-01: dates compare and subtract as numbers. */
export const dayNumber = (d: Ymd): number => Math.round(Date.UTC(d.year, d.month, d.day) / 86_400_000);

/** The date of a day number. */
export const fromDayNumber = (n: number): Ymd => fromUtc(new Date(n * 86_400_000));

/** A date some days later (or earlier). */
export const addDays = (d: Ymd, days: number): Ymd => fromDayNumber(dayNumber(d) + days);

/** The same day some months later, on the month's last day where it is shorter. */
export function addMonths(d: Ymd, months: number): Ymd {
  const index = d.year * 12 + d.month + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12;
  return { year, month, day: Math.min(d.day, daysIn(year, month)) };
}

/** 0 for Sunday to 6 for Saturday. */
export const weekday = (d: Ymd): number => new Date(Date.UTC(d.year, d.month, d.day)).getUTCDay();

export const sameDay = (a: Ymd | null | undefined, b: Ymd | null | undefined): boolean =>
  !!a && !!b && a.year === b.year && a.month === b.month && a.day === b.day;

const cache = new Map<string, Intl.DateTimeFormat>();
/** A cached Gregorian formatter in UTC, with Latin digits. */
export function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC', calendar: 'gregory', numberingSystem: 'latn' });
    } catch {
      f = new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC', calendar: 'gregory', numberingSystem: 'latn' });
    }
    cache.set(key, f);
  }
  return f;
}

/** The language of the page around an element. */
export function localeOf(el: Element): string {
  const lang = (el.closest('[lang]') as HTMLElement | null)?.lang;
  return lang || (typeof navigator !== 'undefined' ? navigator.language : 'en-US') || 'en-US';
}

/**
 * The user's first day of the week, 0 for Sunday. WinUI takes it from the system's
 * region, not from the page's language: here, the browser's own language.
 */
export function userFirstDayOfWeek(): number {
  try {
    const locale = new Intl.Locale(typeof navigator !== 'undefined' ? navigator.language : 'en-US') as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const first = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay;
    return typeof first === 'number' ? first % 7 : 0;
  } catch {
    return 0;
  }
}
