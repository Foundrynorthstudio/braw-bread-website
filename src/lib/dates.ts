export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const SLOT_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export function todayIso() {
  return toIsoDate(new Date());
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

export function nextDeliveryOnOrAfter(startDate: string, from?: string) {
  return nextOnOrAfterWeekday(weekdayNumber(startDate), from);
}

export function formatLongDate(value: string) {
  return parseIsoDate(value).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
