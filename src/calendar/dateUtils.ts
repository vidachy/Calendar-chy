import { Language } from './types';

export const SIMULATED_TODAY = '2027-01-11'; // Monday 11 January 2027
export const TIMEZONE_LABEL = 'Europe/Vienna';

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function formatISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const d = parseISODate(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return formatISODate(d);
}

export function addMonths(monthAnchor: string, months: number): string {
  const d = parseISODate(monthAnchor);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  return formatISODate(d);
}

// Monday = 0, Sunday = 6
export function getMondayIndex(dateStr: string): number {
  const day = parseISODate(dateStr).getUTCDay();
  return day === 0 ? 6 : day - 1;
}

export function getStartOfWeek(dateStr: string): string {
  const idx = getMondayIndex(dateStr);
  return addDays(dateStr, -idx);
}

export function getWeekDates(weekStartDate: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStartDate, i));
}

export function getMonthGridDates(monthAnchor: string): string[] {
  const firstOfMonth = `${monthAnchor.slice(0, 7)}-01`;
  const start = getStartOfWeek(firstOfMonth);
  const dates: string[] = [];
  for (let i = 0; i < 42; i++) {
    dates.push(addDays(start, i));
  }
  return dates;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);
  return a1 < b2 && b1 < a2;
}

export function isTimeInQuietHours(nowHHMM: string, startHHMM: string, endHHMM: string): boolean {
  const now = timeToMinutes(nowHHMM);
  const start = timeToMinutes(startHHMM);
  const end = timeToMinutes(endHHMM);
  if (start === end) return false;
  if (start < end) {
    return now >= start && now < end;
  }
  // Overnight quiet window (e.g. 22:00 - 07:00)
  return now >= start || now < end;
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${startTime}–${endTime}`;
}

export function formatDateLong(dateStr: string, lang: Language): string {
  const d = parseISODate(dateStr);
  const locale = lang === 'de' ? 'de-AT' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function formatDateShort(dateStr: string, lang: Language): string {
  const d = parseISODate(dateStr);
  const locale = lang === 'de' ? 'de-AT' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(d);
}

export function formatWeekdayShort(dateStr: string, lang: Language): string {
  const d = parseISODate(dateStr);
  const locale = lang === 'de' ? 'de-AT' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(d);
}

export function formatDayNumber(dateStr: string): string {
  return String(Number(dateStr.slice(8, 10)));
}

export function formatMonthYear(dateStr: string, lang: Language): string {
  const d = parseISODate(dateStr);
  const locale = lang === 'de' ? 'de-AT' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function formatWeekRangeLabel(weekStartDate: string, lang: Language): string {
  const end = addDays(weekStartDate, 6);
  const d1 = parseISODate(weekStartDate);
  const d2 = parseISODate(end);
  const locale = lang === 'de' ? 'de-AT' : 'en-GB';
  const sameMonth = d1.getUTCMonth() === d2.getUTCMonth();
  const day1 = new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' }).format(d1);
  const month1 = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(d1);
  const day2 = new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' }).format(d2);
  const month2 = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(d2);
  const year = d2.getUTCFullYear();
  if (sameMonth) {
    return `${day1}–${day2} ${month2} ${year}`;
  }
  return `${day1} ${month1} – ${day2} ${month2} ${year}`;
}
