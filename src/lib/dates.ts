export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const SLOT_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export function todayIso() {
  return toIsoDate(new Date());
}

export function tomorrowIso() {
  return addDaysIso(todayIso(), 1);
}

export function toIsoDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(value: string) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isBookableDate(value: string) {
  if (!isIsoDate(value)) return false;
  return value >= tomorrowIso();
}

export function addDaysIso(value: string, days: number) {
  const date = parseIsoDate(value);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function weekdayName(value: string) {
  return DAY_NAMES[parseIsoDate(value).getDay()];
}

export function weekdayNumber(value: string) {
  return parseIsoDate(value).getDay();
}

export function nextOnOrAfterWeekday(weekday: number, value?: string) {
  const date = value ? parseIsoDate(value) : new Date();
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const add = (weekday - start.getDay() + 7) % 7;
  start.setDate(start.getDate() + add);
  return toIsoDate(start);
}

export function nextFridayOnOrAfter(value?: string) {
  return nextOnOrAfterWeekday(5, value);
}

export function parseWeekday(value: unknown) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 6) return null;
  return n;
}

export function normalizeWeekdays(values: unknown[]) {
  const seen = new Set<number>();
  for (const value of values) {
    const day = parseWeekday(value);
    if (day !== null) seen.add(day);
  }
  const ordered = SLOT_WEEKDAYS.filter((day) => seen.has(day));
  if (ordered.length === 0) {
    throw new Error('Please choose at least one delivery day (Monday to Sunday).');
  }
  return ordered;
}

export function weekdaysFromStored(raw: string, startDate: string) {
  try {
    const parsed = JSON.parse(raw || '[]') as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      const seen = new Set<number>();
      for (const n of parsed) {
        const day = Number(n);
        if (Number.isInteger(day) && day >= 0 && day <= 6) seen.add(day);
      }
      const ordered = SLOT_WEEKDAYS.filter((day) => seen.has(day));
      if (ordered.length > 0) return ordered;
    }
  } catch {
    // Fall back to the first-drop weekday for older rows.
  }
  return [weekdayNumber(startDate)];
}

export function stringifyWeekdays(weekdays: number[]) {
  return JSON.stringify(weekdays);
}

export function nextDateForWeekdays(weekdays: number[], from?: string) {
  const base = from ?? tomorrowIso();
  if (weekdays.length === 0) return base;
  return weekdays.map((weekday) => nextOnOrAfterWeekday(weekday, base)).sort()[0];
}

export function listUpcomingDatesForWeekdays(weekdays: number[], horizonDays = 28, from?: string) {
  if (weekdays.length === 0) return [];
  const start = from ?? todayIso();
  const set = new Set(weekdays);
  const dates: string[] = [];
  for (let i = 0; i <= horizonDays; i++) {
    const iso = addDaysIso(start, i);
    if (set.has(weekdayNumber(iso))) {
      dates.push(iso);
    }
  }
  return dates;
}

export function weekdaysLabel(weekdays: number[]) {
  if (weekdays.length === 0) return 'No recurring days';
  const names = weekdays.map((day) => `${DAY_NAMES[day]}s`);
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

export function listDeliveryDays() {
  const base = tomorrowIso();
  return SLOT_WEEKDAYS.map((weekday) => {
    const firstDate = nextOnOrAfterWeekday(weekday, base);
    return {
      weekday,
      name: DAY_NAMES[weekday],
      shortName: DAY_SHORT[weekday],
      firstDate,
      firstDateLabel: formatShortDate(firstDate),
    };
  });
}

export function formatLongDate(value: string) {
  return parseIsoDate(value).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(value: string) {
  return parseIsoDate(value).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
