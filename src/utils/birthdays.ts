import { BirthdayEntry } from '../types';

export const MONTHS_UK_GENITIVE = [
  'січня',
  'лютого',
  'березня',
  'квітня',
  'травня',
  'червня',
  'липня',
  'серпня',
  'вересня',
  'жовтня',
  'листопада',
  'грудня',
];

export const MONTHS_UK_NOMINATIVE = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function formatBirthdayDateUk(month: number, day: number): string {
  const monthName = MONTHS_UK_GENITIVE[Math.max(0, Math.min(11, month - 1))] ?? '';
  return `${day} ${monthName}`;
}

export function getNextBirthdayDate(month: number, day: number, now = new Date()): Date {
  const today = startOfDay(now);
  const year = today.getFullYear();
  const safeDay = month === 2 && day === 29 && year % 4 !== 0 ? 28 : day;
  let candidate = new Date(year, month - 1, safeDay);
  if (candidate < today) {
    const nextYear = year + 1;
    const nextSafeDay = month === 2 && day === 29 && nextYear % 4 !== 0 ? 28 : day;
    candidate = new Date(nextYear, month - 1, nextSafeDay);
  }
  return candidate;
}

export function getDaysUntilBirthday(month: number, day: number, now = new Date()): number {
  const today = startOfDay(now);
  const next = getNextBirthdayDate(month, day, now);
  return Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getCurrentWeekRange(now = new Date()): { start: Date; end: Date } {
  const today = startOfDay(now);
  const jsDay = today.getDay(); // 0=Sun..6=Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const start = new Date(today);
  start.setDate(today.getDate() + diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start, end };
}

export function isBirthdayInWeek(month: number, day: number, now = new Date()): boolean {
  const { start, end } = getCurrentWeekRange(now);
  for (let i = 0; i < 7; i++) {
    const cursor = new Date(start);
    cursor.setDate(start.getDate() + i);
    if (cursor.getMonth() + 1 === month && cursor.getDate() === day && cursor <= end) {
      return true;
    }
  }
  return false;
}

export function sortBirthdaysByUpcoming(entries: BirthdayEntry[], now = new Date()): BirthdayEntry[] {
  return [...entries].sort(
    (a, b) => getDaysUntilBirthday(a.month, a.day, now) - getDaysUntilBirthday(b.month, b.day, now)
  );
}

export function getWeekdayNameForNextBirthday(month: number, day: number, now = new Date()): string {
  const next = getNextBirthdayDate(month, day, now);
  return new Intl.DateTimeFormat('uk-UA', { weekday: 'long' }).format(next);
}
