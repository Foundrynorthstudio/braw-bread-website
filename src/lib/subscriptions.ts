import { formatPrice, products } from '../data/site';
import {
  addDaysIso,
  loavesOnWeekday,
  nextDateForWeekdays,
  nextOnOrAfterWeekday,
  primaryWeekday,
  todayIso,
  weekdayNumber,
} from './dates';
import {
  createCustomer,
  createDelivery,
  createSubscription,
  getCustomerByEmail,
  getCustomerById,
  getDeliveryByCustomerAndDate,
  getSubscriptionByCustomerId,
  listActiveSubscriptions,
  listDeliveriesForCustomer,
  skipFutureScheduled,
  updateCustomer,
  updateDelivery,
  updateSubscription,
} from './db';
import { hashPassword } from './passwords';
import type { DeliveryStatus } from './types';

export function weeklyTotal(loaves: number, cookies: boolean, rolls: boolean, milk: boolean, dimples: boolean) {
  return (
    products.loaf.price * loaves +
    (cookies ? products.cookies.price : 0) +
    (rolls ? products.rolls.price : 0) +
    (milk ? products.milk.price : 0) +
    (dimples ? products.dimples.price : 0)
  );
}

export function weeklyTotalLabel(loaves: number, cookies: boolean, rolls: boolean, milk: boolean, dimples: boolean) {
  return `${formatPrice(weeklyTotal(loaves, cookies, rolls, milk, dimples))} / week`;
}

export function itemsLabel(loaves: number, cookies: boolean, rolls: boolean, milk: boolean, dimples: boolean) {
  const items = [`${loaves} loaf${loaves === 1 ? '' : 'es'}`];
  if (milk) items.push("Catherine's Milk loaf");
  if (dimples) items.push('a dozen Simple Dimples');
  if (cookies) items.push('a dozen cookies');
  if (rolls) items.push('a tray of cinnamon rolls');
  return items.join(', ');
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

export async function signupCustomer(input: {
  name: string;
  phone: string;
  email: string;
  password: string;
  address: string;
  postcode: string;
  notes: string;
  loaves: number;
  cookies: boolean;
  rolls: boolean;
  milk: boolean;
  dimples: boolean;
  weekdays: number[];
}) {
  if (await getCustomerByEmail(input.email)) {
    throw new Error('An account with that email already exists. Log in to manage it.');
  }
  const customer = await createCustomer({
    name: input.name,
    phone: input.phone,
    email: input.email,
    passwordHash: await hashPassword(input.password),
    address: input.address,
    postcode: input.postcode,
    notes: input.notes,
  });
  const startDate = nextDateForWeekdays(input.weekdays);
  const subscription = await createSubscription({
    customerId: customer.id,
    loaves: input.loaves,
    cookies: input.cookies,
    rolls: input.rolls,
    milk: input.milk,
    dimples: input.dimples,
    startDate,
    deliveryWeekdays: input.weekdays,
  });
  return { customer, subscription };
}

export async function ensureDeliveriesForDate(date: string) {
  const weekday = weekdayNumber(date);
  for (const subscription of await listActiveSubscriptions()) {
    if (subscription.startDate > date) continue;
    const loaves = loavesOnWeekday(subscription.deliveryWeekdays, weekday);
    if (loaves <= 0) continue;
    const extras = primaryWeekday(subscription.deliveryWeekdays) === weekday;
    await createDelivery({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      date,
      loaves,
      cookies: extras && subscription.cookies,
      rolls: extras && subscription.rolls,
      milk: extras && subscription.milk,
      dimples: extras && subscription.dimples,
    });
  }
}

export async function skipNextDelivery(customerId: string) {
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'active') {
    throw new Error('There is no active drop to skip.');
  }
  const start = nextDateForWeekdays(subscription.deliveryWeekdays);
  const end = addDaysIso(start, 6);
  const uniqueDays = [...new Set(subscription.deliveryWeekdays)];
  let skipped = 0;
  for (const weekday of uniqueDays) {
    const date = nextOnOrAfterWeekday(weekday, start);
    if (date > end) continue;
    const existing = await getDeliveryByCustomerAndDate(customerId, date);
    if (existing) {
      if (existing.status === 'delivered' || existing.status === 'out' || existing.status === 'packed') {
        throw new Error('This week is already on the round and cannot be skipped from here.');
      }
      await updateDelivery(existing.id, { status: 'skipped' });
    } else {
      const loaves = loavesOnWeekday(subscription.deliveryWeekdays, weekday);
      const extras = primaryWeekday(subscription.deliveryWeekdays) === weekday;
      await createDelivery({
        customerId,
        subscriptionId: subscription.id,
        date,
        status: 'skipped',
        loaves,
        cookies: extras && subscription.cookies,
        rolls: extras && subscription.rolls,
        milk: extras && subscription.milk,
        dimples: extras && subscription.dimples,
      });
    }
    skipped += 1;
  }
  if (!skipped) {
    throw new Error('There is no active drop to skip.');
  }
}

export async function pauseSubscription(customerId: string) {
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'active') {
    throw new Error('Only an active drop can be paused.');
  }
  await skipFutureScheduled(subscription.id, todayIso());
  return updateSubscription(subscription.id, { status: 'paused' });
}

export async function resumeSubscription(customerId: string) {
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'paused') {
    throw new Error('This subscription is not paused.');
  }
  const startDate =
    subscription.startDate < todayIso() ? nextDateForWeekdays(subscription.deliveryWeekdays) : subscription.startDate;
  return updateSubscription(subscription.id, { status: 'active', startDate });
}

export async function cancelSubscription(customerId: string) {
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status === 'cancelled') {
    throw new Error('This subscription is already cancelled.');
  }
  await skipFutureScheduled(subscription.id, todayIso());
  return updateSubscription(subscription.id, { status: 'cancelled', cancelledAt: new Date().toISOString() });
}

export async function activateSubscription(customerId: string) {
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription) throw new Error('No subscription found.');
  const startDate =
    subscription.startDate < todayIso() ? nextDateForWeekdays(subscription.deliveryWeekdays) : subscription.startDate;
  const next = await updateSubscription(subscription.id, { status: 'active', startDate });
  if (next) await ensureDeliveriesForDate(next.startDate);
  return next;
}

export async function updatePlan(
  customerId: string,
  input: { loaves: number; cookies: boolean; rolls: boolean; milk: boolean; dimples: boolean; weekdays: number[] },
) {
  const subscription = await requireActiveOrPending(customerId);
  const startDate = subscription.startDate < todayIso() ? subscription.startDate : nextDateForWeekdays(input.weekdays);
  const next = await updateSubscription(subscription.id, {
    ...input,
    deliveryWeekdays: input.weekdays,
    startDate,
  });
  const upcoming = nextDateForWeekdays(input.weekdays);
  const delivery = await getDeliveryByCustomerAndDate(customerId, upcoming);
  if (delivery && delivery.status === 'scheduled') {
    const weekday = weekdayNumber(upcoming);
    const loaves = loavesOnWeekday(input.weekdays, weekday);
    const extras = primaryWeekday(input.weekdays) === weekday;
    await updateDelivery(delivery.id, {
      loaves,
      cookies: extras && input.cookies,
      rolls: extras && input.rolls,
      milk: extras && input.milk,
      dimples: extras && input.dimples,
    });
  }
  return next;
}

export async function customerDashboard(customerId: string) {
  const customer = await getCustomerById(customerId);
  if (!customer) return null;
  const subscription = await getSubscriptionByCustomerId(customerId);
  const deliveries = await listDeliveriesForCustomer(customerId, 12);
  const nextDate = subscription ? nextDateForWeekdays(subscription.deliveryWeekdays) : todayIso();
  const nextDelivery = await getDeliveryByCustomerAndDate(customerId, nextDate);
  return { customer, subscription, deliveries, nextDelivery, nextDate };
}

async function requireActiveOrPending(customerId: string) {
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || (subscription.status !== 'active' && subscription.status !== 'pending' && subscription.status !== 'paused')) {
    throw new Error('No subscription to update.');
  }
  return subscription;
}

export async function setDeliveryStatus(id: string, status: DeliveryStatus) {
  return updateDelivery(id, { status });
}

export async function saveCustomerProfile(
  customerId: string,
  input: { name: string; phone: string; email: string; address: string; postcode: string; notes: string },
) {
  const existing = await getCustomerByEmail(input.email);
  if (existing && existing.id !== customerId) {
    throw new Error('That email is already used on another account.');
  }
  return updateCustomer(customerId, input);
}
