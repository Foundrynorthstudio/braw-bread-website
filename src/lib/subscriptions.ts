import { formatPrice, products } from '../data/site';
import { nextFridayOnOrAfter, todayIso } from './dates';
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

export function weeklyTotal(loaves: number, cookies: boolean, rolls: boolean) {
  return products.loaf.price * loaves + (cookies ? products.cookies.price : 0) + (rolls ? products.rolls.price : 0);
}

export function weeklyTotalLabel(loaves: number, cookies: boolean, rolls: boolean) {
  return `${formatPrice(weeklyTotal(loaves, cookies, rolls))} / week`;
}

export function itemsLabel(loaves: number, cookies: boolean, rolls: boolean) {
  const items = [`${loaves} loaf${loaves === 1 ? '' : 'es'}`];
  if (cookies) items.push('cookies');
  if (rolls) items.push('cinnamon rolls');
  return items.join(', ');
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

export function signupCustomer(input: {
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
  start: string;
}) {
  if (getCustomerByEmail(input.email)) {
    throw new Error('An account with that email already exists. Log in to manage it.');
  }
  const customer = createCustomer({
    name: input.name,
    phone: input.phone,
    email: input.email,
    passwordHash: hashPassword(input.password),
    address: input.address,
    postcode: input.postcode,
    notes: input.notes,
  });
  const startDate = nextFridayOnOrAfter(input.start || todayIso());
  const subscription = createSubscription({
    customerId: customer.id,
    loaves: input.loaves,
    cookies: input.cookies,
    rolls: input.rolls,
    startDate,
  });
  return { customer, subscription };
}

export function ensureDeliveriesForDate(date: string) {
  for (const subscription of listActiveSubscriptions()) {
    if (subscription.startDate > date) continue;
    createDelivery({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      date,
      loaves: subscription.loaves,
      cookies: subscription.cookies,
      rolls: subscription.rolls,
    });
  }
}

export function skipNextDelivery(customerId: string) {
  const subscription = getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'active') {
    throw new Error('There is no active drop to skip.');
  }
  const date = nextFridayOnOrAfter(todayIso());
  const existing = getDeliveryByCustomerAndDate(customerId, date);
  if (existing) {
    if (existing.status === 'delivered' || existing.status === 'out' || existing.status === 'packed') {
      throw new Error('This week is already on the round and cannot be skipped from here.');
    }
    return updateDelivery(existing.id, { status: 'skipped' });
  }
  return createDelivery({
    customerId,
    subscriptionId: subscription.id,
    date,
    status: 'skipped',
    loaves: subscription.loaves,
    cookies: subscription.cookies,
    rolls: subscription.rolls,
  });
}

export function pauseSubscription(customerId: string) {
  const subscription = getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'active') {
    throw new Error('Only an active drop can be paused.');
  }
  skipFutureScheduled(subscription.id, todayIso());
  return updateSubscription(subscription.id, { status: 'paused' });
}

export function resumeSubscription(customerId: string) {
  const subscription = getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'paused') {
    throw new Error('This subscription is not paused.');
  }
  const startDate = subscription.startDate < todayIso() ? nextFridayOnOrAfter(todayIso()) : subscription.startDate;
  return updateSubscription(subscription.id, { status: 'active', startDate });
}

export function cancelSubscription(customerId: string) {
  const subscription = getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status === 'cancelled') {
    throw new Error('This subscription is already cancelled.');
  }
  skipFutureScheduled(subscription.id, todayIso());
  return updateSubscription(subscription.id, { status: 'cancelled', cancelledAt: new Date().toISOString() });
}

export function activateSubscription(customerId: string) {
  const subscription = getSubscriptionByCustomerId(customerId);
  if (!subscription) throw new Error('No subscription found.');
  const startDate = subscription.startDate < todayIso() ? nextFridayOnOrAfter(todayIso()) : subscription.startDate;
  const next = updateSubscription(subscription.id, { status: 'active', startDate });
  if (next) ensureDeliveriesForDate(next.startDate);
  return next;
}

export function updatePlan(customerId: string, input: { loaves: number; cookies: boolean; rolls: boolean }) {
  const subscription = requireActiveOrPending(customerId);
  const next = updateSubscription(subscription.id, input);
  const upcoming = nextFridayOnOrAfter(todayIso());
  const delivery = getDeliveryByCustomerAndDate(customerId, upcoming);
  if (delivery && delivery.status === 'scheduled') {
    updateDelivery(delivery.id, input);
  }
  return next;
}

export function customerDashboard(customerId: string) {
  const customer = getCustomerById(customerId);
  if (!customer) return null;
  const subscription = getSubscriptionByCustomerId(customerId);
  const deliveries = listDeliveriesForCustomer(customerId, 12);
  const nextDate = nextFridayOnOrAfter(todayIso());
  const nextDelivery = getDeliveryByCustomerAndDate(customerId, nextDate);
  return { customer, subscription, deliveries, nextDelivery, nextDate };
}

function requireActiveOrPending(customerId: string) {
  const subscription = getSubscriptionByCustomerId(customerId);
  if (!subscription || (subscription.status !== 'active' && subscription.status !== 'pending' && subscription.status !== 'paused')) {
    throw new Error('No subscription to update.');
  }
  return subscription;
}

export function setDeliveryStatus(id: string, status: DeliveryStatus) {
  return updateDelivery(id, { status });
}

export function saveCustomerProfile(
  customerId: string,
  input: { name: string; phone: string; email: string; address: string; postcode: string; notes: string },
) {
  const existing = getCustomerByEmail(input.email);
  if (existing && existing.id !== customerId) {
    throw new Error('That email is already used on another account.');
  }
  return updateCustomer(customerId, input);
}
