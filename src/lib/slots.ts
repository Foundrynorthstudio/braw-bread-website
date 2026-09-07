import { business } from '../data/site';
import { DAY_NAMES, SLOT_WEEKDAYS, formatLongDate, nextOnOrAfterWeekday, weekdayNumber } from './dates';
import { listSubscriptionsHoldingSlots } from './db';

export type DeliverySlot = {
  weekday: number;
  name: (typeof DAY_NAMES)[number];
  booked: number;
  remaining: number;
  capacity: number;
  firstDate: string;
  firstDateLabel: string;
};

export function bookedLoavesOnWeekday(weekday: number, exceptSubscriptionId = '') {
  return listSubscriptionsHoldingSlots()
    .filter((subscription) => subscription.id !== exceptSubscriptionId)
    .filter((subscription) => weekdayNumber(subscription.startDate) === weekday)
    .reduce((total, subscription) => total + subscription.loaves, 0);
}

export function remainingLoavesOnWeekday(weekday: number, exceptSubscriptionId = '') {
  return Math.max(0, business.dailyLoafCapacity - bookedLoavesOnWeekday(weekday, exceptSubscriptionId));
}

export function listDeliverySlots(exceptSubscriptionId = ''): DeliverySlot[] {
  return SLOT_WEEKDAYS.map((weekday) => {
    const booked = bookedLoavesOnWeekday(weekday, exceptSubscriptionId);
    const remaining = Math.max(0, business.dailyLoafCapacity - booked);
    const firstDate = nextOnOrAfterWeekday(weekday);
    return {
      weekday,
      name: DAY_NAMES[weekday],
      booked,
      remaining,
      capacity: business.dailyLoafCapacity,
      firstDate,
      firstDateLabel: formatLongDate(firstDate),
    };
  });
}

export function weeklyLoafPlaces() {
  return business.dailyLoafCapacity * SLOT_WEEKDAYS.length;
}

export function weeklyLoavesBooked() {
  return listSubscriptionsHoldingSlots().reduce((total, subscription) => total + subscription.loaves, 0);
}

export function assertSlotAvailable(weekday: number, loaves: number, exceptSubscriptionId = '') {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    throw new Error('Please choose a delivery day.');
  }
  const remaining = remainingLoavesOnWeekday(weekday, exceptSubscriptionId);
  if (remaining < loaves) {
    const name = DAY_NAMES[weekday];
    if (remaining <= 0) {
      throw new Error(`${name} is taken. Choose another day, or write to Catherine.`);
    }
    throw new Error(`${name} has only ${remaining} loaf left. Choose one loaf, or pick another day.`);
  }
}
