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

export function parseWeekday(value: unknown) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 6) return null;
  return n;
}

export function normalizeWeekdays(loaves: number, values: unknown[]) {
  const wanted = loaves === 2 ? 2 : 1;
  const days: number[] = [];
  for (const value of values) {
    const day = parseWeekday(value);
    if (day === null) continue;
    days.push(day);
    if (days.length === wanted) break;
  }
  if (days.length !== wanted) {
    throw new Error(wanted === 2 ? 'Please choose two delivery days.' : 'Please choose a delivery day.');
  }
  return days;
}

export function weekdaysFromStored(raw: string, loaves: number, startDate: string) {
  try {
    const parsed = JSON.parse(raw || '[]') as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      const days = parsed.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
      if (days.length >= 1) {
        if (loaves === 2) return days.length === 1 ? [days[0], days[0]] : days.slice(0, 2);
        return [days[0]];
      }
    }
  } catch {
    // Fall back to the first-drop weekday for older rows.
  }
  const day = weekdayNumber(startDate);
  return loaves === 2 ? [day, day] : [day];
}

export function stringifyWeekdays(weekdays: number[]) {
  return JSON.stringify(weekdays);
}

export function nextDateForWeekdays(weekdays: number[], from?: string) {
  return weekdays.map((weekday) => nextOnOrAfterWeekday(weekday, from)).sort()[0];
}

export function weekdaysLabel(weekdays: number[]) {
  if (weekdays.length === 2 && weekdays[0] === weekdays[1]) {
    return `two loaves on ${DAY_NAMES[weekdays[0]]}s`;
  }
  if (weekdays.length === 2) {
    return `${DAY_NAMES[weekdays[0]]}s and ${DAY_NAMES[weekdays[1]]}s`;
  }
  return `${DAY_NAMES[weekdays[0]]}s`;
}

export function primaryWeekday(weekdays: number[]) {
  const unique = [...new Set(weekdays)];
  if (unique.length === 1) return unique[0];
  return SLOT_WEEKDAYS.find((day) => unique.includes(day)) ?? unique[0];
}

export function loavesOnWeekday(weekdays: number[], weekday: number) {
  return weekdays.filter((day) => day === weekday).length;
}

export function listDeliveryDays() {
  return SLOT_WEEKDAYS.map((weekday) => {
    const firstDate = nextOnOrAfterWeekday(weekday);
    return {
      weekday,
      name: DAY_NAMES[weekday],
      firstDate,
      firstDateLabel: formatLongDate(firstDate),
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
