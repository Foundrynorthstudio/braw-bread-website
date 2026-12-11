import {
  PIZZA_BASES_PER_PACK,
  TUB_DEPOSIT_GBP,
  TUB_DEPOSIT_PENCE,
  formatPrice,
  products,
} from '../data/site';
import {
  isBookableDate,
  listUpcomingDatesForWeekdays,
  nextDateForWeekdays,
  todayIso,
  tomorrowIso,
  weekdayNumber,
} from './dates';
import {
  addTubLedgerEntry,
  createCustomer,
  createDelivery,
  createSubscription,
  deleteDelivery,
  getCustomerByEmail,
  getCustomerById,
  getCustomerTubBalance,
  getDeliveryByCustomerAndDate,
  getDeliveryById,
  getSubscriptionByCustomerId,
  listActiveSubscriptions,
  listDeliveriesForCustomer,
  listFutureDeliveriesForCustomer,
  skipFutureScheduled,
  updateCustomer,
  updateDelivery,
  updateSubscription,
} from './db';
import { hashPassword } from './passwords';
import type { DeliveryStatus, OrderItems, UpcomingDrop } from './types';

export function clampQty(value: unknown, max = 20) {
  const n = Math.floor(Number(value) || 0);
  if (n < 0) return 0;
  if (n > max) return max;
  return n;
}

export function parseOrderItems(form: FormData): OrderItems {
  return {
    loaves: clampQty(form.get('loaves'), 20),
    pizzaPacks: clampQty(form.get('pizzaPacks'), 20),
    milkQty: clampQty(form.get('milkQty'), 20),
    dimplesQty: clampQty(form.get('dimplesQty'), 20),
    cookiesQty: clampQty(form.get('cookiesQty'), 20),
    rollsQty: clampQty(form.get('rollsQty'), 20),
  };
}

export function totalItemCount(items: OrderItems) {
  return (
    items.loaves +
    items.pizzaPacks +
    items.milkQty +
    items.dimplesQty +
    items.cookiesQty +
    items.rollsQty
  );
}

export function assertHasItems(items: OrderItems) {
  if (totalItemCount(items) <= 0) {
    throw new Error('Please choose at least one bake or pack of sourdough pizza bases.');
  }
}

export function orderSubtotal(items: OrderItems) {
  return (
    products.loaf.price * items.loaves +
    products.pizzaBases.price * items.pizzaPacks +
    products.milk.price * items.milkQty +
    products.dimples.price * items.dimplesQty +
    products.cookies.price * items.cookiesQty +
    products.rolls.price * items.rollsQty
  );
}

export function weeklyTotal(items: OrderItems, daysPerWeek = 1) {
  return orderSubtotal(items) * Math.max(1, daysPerWeek);
}

export function weeklyTotalLabel(items: OrderItems, daysPerWeek = 1) {
  return `${formatPrice(weeklyTotal(items, daysPerWeek))} / week`;
}

export function tubsRequiredForOrder(items: OrderItems) {
  return items.pizzaPacks * PIZZA_BASES_PER_PACK;
}

export function netNewTubsNeeded(items: OrderItems, tubsHeld: number) {
  return Math.max(0, tubsRequiredForOrder(items) - tubsHeld);
}

export function tubDepositForTubs(tubs: number) {
  return tubs * TUB_DEPOSIT_GBP;
}

export function itemsLabel(items: OrderItems) {
  const parts: string[] = [];
  if (items.loaves > 0) parts.push(`${items.loaves} sourdough loaf${items.loaves === 1 ? '' : 'es'}`);
  if (items.pizzaPacks > 0) {
    const bases = items.pizzaPacks * PIZZA_BASES_PER_PACK;
    parts.push(
      `${items.pizzaPacks}× pizza bases pack (${bases} bases, ${bases} tubs)`,
    );
  }
  if (items.milkQty > 0) parts.push(`${items.milkQty}× milk loaf`);
  if (items.rollsQty > 0) parts.push(`${items.rollsQty}× cinnamon rolls (6)`);
  if (items.dimplesQty > 0) parts.push(`${items.dimplesQty}× Simple Dimples (12)`);
  if (items.cookiesQty > 0) parts.push(`${items.cookiesQty}× cookies (12)`);
  return parts.length > 0 ? parts.join(', ') : 'No items';
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

async function ensureTubDepositForOrder(customerId: string, items: OrderItems, reason: string, deliveryId?: string | null) {
  const balance = await getCustomerTubBalance(customerId);
  const deltaTubs = netNewTubsNeeded(items, balance.tubsHeld);
  if (deltaTubs <= 0) return null;
  return addTubLedgerEntry({
    customerId,
    deliveryId: deliveryId ?? null,
    deltaTubs,
    depositPence: deltaTubs * TUB_DEPOSIT_PENCE,
    reason,
    notes: `Refundable £${TUB_DEPOSIT_GBP}/tub deposit for ${deltaTubs} clear round reusable tub${deltaTubs === 1 ? '' : 's'}.`,
  });
}

export async function signupCustomer(input: {
  name: string;
  phone: string;
  email: string;
  password: string;
  address: string;
  postcode: string;
  notes: string;
  mode: 'recurring' | 'one_off';
  items: OrderItems;
  weekdays: number[];
  oneOffDate?: string;
}) {
  assertHasItems(input.items);
  if (await getCustomerByEmail(input.email)) {
    throw new Error('An account with that email already exists. Log in to manage it.');
  }
  if (input.mode === 'one_off') {
    if (!input.oneOffDate || !isBookableDate(input.oneOffDate)) {
      throw new Error('Please choose a delivery date from tomorrow onwards.');
    }
  } else if (input.weekdays.length === 0) {
    throw new Error('Please choose at least one delivery day.');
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

  if (input.mode === 'one_off' && input.oneOffDate) {
    const delivery = await createDelivery({
      customerId: customer.id,
      subscriptionId: null,
      kind: 'one_off',
      date: input.oneOffDate,
      status: 'scheduled',
      ...input.items,
      notes: input.notes,
    });
    await ensureTubDepositForOrder(customer.id, input.items, 'one_off_deposit', delivery.id);
    return { customer, subscription: null, delivery };
  }

  const startDate = nextDateForWeekdays(input.weekdays);
  const subscription = await createSubscription({
    customerId: customer.id,
    ...input.items,
    startDate,
    deliveryWeekdays: input.weekdays,
  });
  await ensureTubDepositForOrder(customer.id, input.items, 'subscription_deposit');
  return { customer, subscription, delivery: null };
}

export async function ensureDeliveriesForDate(date: string) {
  const weekday = weekdayNumber(date);
  for (const subscription of await listActiveSubscriptions()) {
    if (subscription.startDate > date) continue;
    if (!subscription.deliveryWeekdays.includes(weekday)) continue;
    if (totalItemCount(subscription) <= 0) continue;
    await createDelivery({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      kind: 'subscription',
      date,
      loaves: subscription.loaves,
      pizzaPacks: subscription.pizzaPacks,
      milkQty: subscription.milkQty,
      dimplesQty: subscription.dimplesQty,
      cookiesQty: subscription.cookiesQty,
      rollsQty: subscription.rollsQty,
    });
  }
}

export async function bookOneOffDate(
  customerId: string,
  input: { date: string; items: OrderItems; notes?: string },
) {
  assertHasItems(input.items);
  if (!isBookableDate(input.date)) {
    throw new Error('Please choose a delivery date from tomorrow onwards.');
  }
  const existing = await getDeliveryByCustomerAndDate(customerId, input.date);
  if (existing) {
    if (existing.status === 'packed' || existing.status === 'out' || existing.status === 'delivered') {
      throw new Error('A delivery on that date is already on the round and cannot be modified.');
    }
    const updated = await updateDelivery(existing.id, {
      kind: 'one_off',
      status: 'scheduled',
      ...input.items,
      notes: input.notes ?? existing.notes,
    });
    await ensureTubDepositForOrder(customerId, input.items, 'one_off_deposit', existing.id);
    return updated;
  }
  const created = await createDelivery({
    customerId,
    subscriptionId: null,
    kind: 'one_off',
    date: input.date,
    status: 'scheduled',
    ...input.items,
    notes: input.notes ?? '',
  });
  await ensureTubDepositForOrder(customerId, input.items, 'one_off_deposit', created.id);
  return created;
}

export async function skipDeliveryByDate(customerId: string, date: string) {
  if (!isBookableDate(date) && date !== todayIso()) {
    throw new Error('That delivery date cannot be skipped.');
  }
  const existing = await getDeliveryByCustomerAndDate(customerId, date);
  if (existing) {
    if (existing.status === 'packed' || existing.status === 'out' || existing.status === 'delivered') {
      throw new Error('This drop is already on the round and cannot be skipped.');
    }
    if (existing.kind === 'one_off') {
      await deleteDelivery(existing.id);
      return;
    }
    await updateDelivery(existing.id, { status: 'skipped' });
    return;
  }
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'active') {
    throw new Error('No active subscription drop found on that date.');
  }
  await createDelivery({
    customerId,
    subscriptionId: subscription.id,
    kind: 'subscription',
    date,
    status: 'skipped',
    loaves: subscription.loaves,
    pizzaPacks: subscription.pizzaPacks,
    milkQty: subscription.milkQty,
    dimplesQty: subscription.dimplesQty,
    cookiesQty: subscription.cookiesQty,
    rollsQty: subscription.rollsQty,
  });
}

export async function rescheduleDeliveryDate(customerId: string, fromDate: string, toDate: string) {
  if (!isBookableDate(toDate)) {
    throw new Error('Please choose a new delivery date from tomorrow onwards.');
  }
  if (fromDate === toDate) {
    throw new Error('Please choose a different date to move this drop to.');
  }
  const conflict = await getDeliveryByCustomerAndDate(customerId, toDate);
  if (conflict && conflict.status !== 'skipped') {
    throw new Error('You already have a delivery scheduled on that date.');
  }

  const existing = await getDeliveryByCustomerAndDate(customerId, fromDate);
  if (existing) {
    if (existing.status === 'packed' || existing.status === 'out' || existing.status === 'delivered') {
      throw new Error('That drop is already on the round and cannot be moved.');
    }
    if (existing.kind === 'one_off') {
      if (conflict) await deleteDelivery(conflict.id);
      await updateDelivery(existing.id, { date: toDate, status: 'scheduled' });
      return;
    }
    // Subscription drop: mark original date skipped and schedule moved one-off on target date
    await updateDelivery(existing.id, { status: 'skipped' });
    if (conflict) await deleteDelivery(conflict.id);
    await createDelivery({
      customerId,
      subscriptionId: existing.subscriptionId,
      kind: 'one_off',
      date: toDate,
      status: 'scheduled',
      loaves: existing.loaves,
      pizzaPacks: existing.pizzaPacks,
      milkQty: existing.milkQty,
      dimplesQty: existing.dimplesQty,
      cookiesQty: existing.cookiesQty,
      rollsQty: existing.rollsQty,
      notes: `Moved from ${fromDate}`,
    });
    return;
  }

  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'active') {
    throw new Error('No active drop found on that date.');
  }
  await createDelivery({
    customerId,
    subscriptionId: subscription.id,
    kind: 'subscription',
    date: fromDate,
    status: 'skipped',
    loaves: subscription.loaves,
    pizzaPacks: subscription.pizzaPacks,
    milkQty: subscription.milkQty,
    dimplesQty: subscription.dimplesQty,
    cookiesQty: subscription.cookiesQty,
    rollsQty: subscription.rollsQty,
  });
  if (conflict) await deleteDelivery(conflict.id);
  await createDelivery({
    customerId,
    subscriptionId: subscription.id,
    kind: 'one_off',
    date: toDate,
    status: 'scheduled',
    loaves: subscription.loaves,
    pizzaPacks: subscription.pizzaPacks,
    milkQty: subscription.milkQty,
    dimplesQty: subscription.dimplesQty,
    cookiesQty: subscription.cookiesQty,
    rollsQty: subscription.rollsQty,
    notes: `Moved from ${fromDate}`,
  });
}

export async function pauseSubscription(customerId: string) {
  const subscription = await getSubscriptionByCustomerId(customerId);
  if (!subscription || subscription.status !== 'active') {
    throw new Error('Only an active subscription can be paused.');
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
    subscription.startDate < tomorrowIso() ? nextDateForWeekdays(subscription.deliveryWeekdays) : subscription.startDate;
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
  input: { items: OrderItems; weekdays: number[] },
) {
  assertHasItems(input.items);
  if (input.weekdays.length === 0) {
    throw new Error('Please choose at least one delivery day.');
  }
  const existing = await getSubscriptionByCustomerId(customerId);
  if (!existing || existing.status === 'cancelled') {
    const startDate = nextDateForWeekdays(input.weekdays);
    const created = await createSubscription({
      customerId,
      ...input.items,
      startDate,
      deliveryWeekdays: input.weekdays,
      status: 'pending',
    });
    await ensureTubDepositForOrder(customerId, input.items, 'subscription_deposit');
    return created;
  }

  const startDate =
    existing.startDate < todayIso() ? existing.startDate : nextDateForWeekdays(input.weekdays);
  const next = await updateSubscription(existing.id, {
    ...input.items,
    deliveryWeekdays: input.weekdays,
    startDate,
  });
  await ensureTubDepositForOrder(customerId, input.items, 'subscription_deposit');

  // Update any future scheduled subscription deliveries to reflect the new quantities
  const future = await listFutureDeliveriesForCustomer(customerId, tomorrowIso());
  for (const d of future) {
    if (d.kind === 'subscription' && d.status === 'scheduled') {
      if (input.weekdays.includes(weekdayNumber(d.date))) {
        await updateDelivery(d.id, { ...input.items });
      } else {
        await deleteDelivery(d.id);
      }
    }
  }
  return next;
}

export async function recordTubSwap(
  customerId: string,
  input: { deliveryId?: string | null; tubsIssued: number; tubsReturned: number; notes?: string },
) {
  const issued = clampQty(input.tubsIssued, 50);
  const returned = clampQty(input.tubsReturned, 50);
  if (issued === 0 && returned === 0) {
    throw new Error('Enter at least one tub issued or returned.');
  }
  if (input.deliveryId) {
    const d = await getDeliveryById(input.deliveryId);
    if (d) {
      await updateDelivery(d.id, {
        tubsIssued: d.tubsIssued + issued,
        tubsReturned: d.tubsReturned + returned,
      });
    }
  }
  const deltaTubs = issued - returned;
  const reason = deltaTubs > 0 ? 'tubs_issued' : deltaTubs < 0 ? 'tubs_returned' : 'tub_swap';
  return addTubLedgerEntry({
    customerId,
    deliveryId: input.deliveryId ?? null,
    deltaTubs,
    depositPence: deltaTubs * TUB_DEPOSIT_PENCE,
    reason,
    notes:
      input.notes ||
      `Issued ${issued}, returned ${returned} clear round tub${issued + returned === 1 ? '' : 's'}.`,
  });
}

export async function customerDashboard(customerId: string) {
  const customer = await getCustomerById(customerId);
  if (!customer) return null;
  const subscription = await getSubscriptionByCustomerId(customerId);
  const deliveries = await listDeliveriesForCustomer(customerId, 30);
  const futureDeliveries = await listFutureDeliveriesForCustomer(customerId, todayIso());
  const tubBalance = await getCustomerTubBalance(customerId);

  const byDate = new Map(futureDeliveries.map((d) => [d.date, d]));
  const upcomingMap = new Map<string, UpcomingDrop>();

  // 1. Add materialized future deliveries (one-off or already-created subscription drops)
  for (const d of futureDeliveries) {
    upcomingMap.set(d.date, {
      date: d.date,
      kind: d.kind,
      status: d.status,
      deliveryId: d.id,
      items: {
        loaves: d.loaves,
        pizzaPacks: d.pizzaPacks,
        milkQty: d.milkQty,
        dimplesQty: d.dimplesQty,
        cookiesQty: d.cookiesQty,
        rollsQty: d.rollsQty,
      },
      notes: d.notes,
    });
  }

  // 2. Project active subscription dates over the next 28 days
  if (subscription && subscription.status === 'active' && totalItemCount(subscription) > 0) {
    const projected = listUpcomingDatesForWeekdays(subscription.deliveryWeekdays, 28, todayIso());
    for (const date of projected) {
      if (date < subscription.startDate) continue;
      if (byDate.has(date)) continue;
      upcomingMap.set(date, {
        date,
        kind: 'subscription',
        status: 'scheduled',
        deliveryId: null,
        items: {
          loaves: subscription.loaves,
          pizzaPacks: subscription.pizzaPacks,
          milkQty: subscription.milkQty,
          dimplesQty: subscription.dimplesQty,
          cookiesQty: subscription.cookiesQty,
          rollsQty: subscription.rollsQty,
        },
        notes: '',
      });
    }
  }

  const upcomingDrops = [...upcomingMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  const nextDrop = upcomingDrops.find((d) => d.status !== 'skipped') ?? null;

  return { customer, subscription, deliveries, upcomingDrops, nextDrop, tubBalance };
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
