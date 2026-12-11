import { env } from 'cloudflare:workers';
import { nextFridayOnOrAfter, stringifyWeekdays, weekdaysFromStored } from './dates';
import { nextId, nowIso } from './ids';
import { hashPassword } from './passwords';
import type {
  Customer,
  Delivery,
  DeliveryKind,
  DeliveryRow,
  DeliveryStatus,
  Message,
  OrderItems,
  Subscription,
  SubscriptionStatus,
  TubBalance,
  TubLedgerEntry,
} from './types';

type Row = Record<string, unknown>;

let devSeed: Promise<void> | undefined;
let seeding = false;

async function db() {
  if (import.meta.env.DEV && !seeding) {
    devSeed ??= (async () => {
      seeding = true;
      try {
        await seedDevAccounts();
      } finally {
        seeding = false;
      }
    })();
    await devSeed;
  }
  return env.DB;
}

async function seedDevAccounts() {
  const existing = await env.DB.prepare('SELECT id FROM customers WHERE email = ?').bind('1').first();
  if (existing) return;
  const customer = await createCustomer({
    name: 'Dev Customer',
    phone: '07700900123',
    email: '1',
    passwordHash: await hashPassword('1234'),
    address: '1 Bakehouse Lane',
    postcode: 'FK1 1AA',
    notes: 'Dummy account for local development.',
  });
  const subscription = await createSubscription({
    customerId: customer.id,
    loaves: 1,
    pizzaPacks: 1,
    milkQty: 0,
    dimplesQty: 0,
    cookiesQty: 1,
    rollsQty: 0,
    startDate: nextFridayOnOrAfter(),
    deliveryWeekdays: [5],
  });
  await updateSubscription(subscription.id, { status: 'active' });
  await addTubLedgerEntry({
    customerId: customer.id,
    deltaTubs: 2,
    depositPence: 400,
    reason: 'subscription_deposit',
    notes: 'Initial pack of 2 fresh sourdough pizza bases (2 reusable clear round tubs).',
  });
}

async function first(sql: string, ...params: unknown[]) {
  return (await db()).prepare(sql).bind(...params).first<Row>();
}

async function all(sql: string, ...params: unknown[]) {
  const { results } = await (await db()).prepare(sql).bind(...params).all<Row>();
  return results;
}

async function run(sql: string, ...params: unknown[]) {
  await (await db()).prepare(sql).bind(...params).run();
}

function qtyFromRow(row: Row, qtyKey: string, legacyBoolKey: string) {
  if (row[qtyKey] !== undefined && row[qtyKey] !== null) {
    return Math.max(0, Number(row[qtyKey]) || 0);
  }
  return row[legacyBoolKey] ? 1 : 0;
}

function mapCustomer(row: Row): Customer {
  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    name: String(row.name),
    phone: String(row.phone),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    address: String(row.address),
    postcode: String(row.postcode),
    notes: String(row.notes),
    adminNotes: String(row.admin_notes),
  };
}

function mapSubscription(row: Row): Subscription {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    status: String(row.status) as SubscriptionStatus,
    loaves: Math.max(0, Number(row.loaves) || 0),
    pizzaPacks: Math.max(0, Number(row.pizza_packs) || 0),
    milkQty: qtyFromRow(row, 'milk_qty', 'milk'),
    dimplesQty: qtyFromRow(row, 'dimples_qty', 'dimples'),
    cookiesQty: qtyFromRow(row, 'cookies_qty', 'cookies'),
    rollsQty: qtyFromRow(row, 'rolls_qty', 'rolls'),
    startDate: String(row.start_date),
    deliveryWeekdays: weekdaysFromStored(String(row.delivery_weekdays ?? ''), String(row.start_date)),
    cancelledAt: String(row.cancelled_at),
  };
}

function mapDelivery(row: Row): Delivery {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    subscriptionId: row.subscription_id ? String(row.subscription_id) : null,
    kind: (String(row.kind || 'subscription') as DeliveryKind),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    date: String(row.date),
    status: String(row.status) as DeliveryStatus,
    loaves: Math.max(0, Number(row.loaves) || 0),
    pizzaPacks: Math.max(0, Number(row.pizza_packs) || 0),
    milkQty: qtyFromRow(row, 'milk_qty', 'milk'),
    dimplesQty: qtyFromRow(row, 'dimples_qty', 'dimples'),
    cookiesQty: qtyFromRow(row, 'cookies_qty', 'cookies'),
    rollsQty: qtyFromRow(row, 'rolls_qty', 'rolls'),
    tubsIssued: Math.max(0, Number(row.tubs_issued) || 0),
    tubsReturned: Math.max(0, Number(row.tubs_returned) || 0),
    notes: String(row.notes ?? ''),
  };
}

function mapTubEntry(row: Row): TubLedgerEntry {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    deliveryId: row.delivery_id ? String(row.delivery_id) : null,
    createdAt: String(row.created_at),
    deltaTubs: Number(row.delta_tubs) || 0,
    depositPence: Number(row.deposit_pence) || 0,
    reason: String(row.reason),
    notes: String(row.notes ?? ''),
  };
}

export async function getCustomerById(id: string) {
  const row = await first('SELECT * FROM customers WHERE id = ?', id);
  return row ? mapCustomer(row) : null;
}

export async function getCustomerByEmail(email: string) {
  const row = await first('SELECT * FROM customers WHERE email = ?', email.trim().toLowerCase());
  return row ? mapCustomer(row) : null;
}

export async function createCustomer(input: {
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  address: string;
  postcode: string;
  notes: string;
}) {
  const id = nextId('c');
  const now = nowIso();
  await run(
    `INSERT INTO customers (id, created_at, updated_at, name, phone, email, password_hash, address, postcode, notes, admin_notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
    id,
    now,
    now,
    input.name,
    input.phone,
    input.email.trim().toLowerCase(),
    input.passwordHash,
    input.address,
    input.postcode,
    input.notes,
  );
  return (await getCustomerById(id))!;
}

export async function updateCustomer(
  id: string,
  input: Partial<Pick<Customer, 'name' | 'phone' | 'email' | 'address' | 'postcode' | 'notes' | 'adminNotes' | 'passwordHash'>>,
) {
  const current = await getCustomerById(id);
  if (!current) return null;
  const next = {
    name: input.name ?? current.name,
    phone: input.phone ?? current.phone,
    email: (input.email ?? current.email).trim().toLowerCase(),
    address: input.address ?? current.address,
    postcode: input.postcode ?? current.postcode,
    notes: input.notes ?? current.notes,
    adminNotes: input.adminNotes ?? current.adminNotes,
    passwordHash: input.passwordHash ?? current.passwordHash,
  };
  await run(
    `UPDATE customers SET updated_at = ?, name = ?, phone = ?, email = ?, password_hash = ?, address = ?, postcode = ?, notes = ?, admin_notes = ? WHERE id = ?`,
    nowIso(),
    next.name,
    next.phone,
    next.email,
    next.passwordHash,
    next.address,
    next.postcode,
    next.notes,
    next.adminNotes,
    id,
  );
  return getCustomerById(id);
}

export async function searchCustomers(query = '') {
  const q = query.trim();
  const sql = q
    ? `SELECT * FROM customers WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? OR postcode LIKE ? OR address LIKE ? ORDER BY name COLLATE NOCASE`
    : `SELECT * FROM customers ORDER BY name COLLATE NOCASE`;
  const params = q ? Array(5).fill(`%${q}%`) : [];
  return (await all(sql, ...params)).map(mapCustomer);
}

export async function createSubscription(
  input: OrderItems & {
    customerId: string;
    startDate: string;
    deliveryWeekdays: number[];
    status?: SubscriptionStatus;
  },
) {
  const id = nextId('s');
  const now = nowIso();
  await run(
    `INSERT INTO subscriptions (
       id, customer_id, created_at, updated_at, status,
       loaves, pizza_packs, cookies, rolls, milk, dimples,
       milk_qty, dimples_qty, cookies_qty, rolls_qty,
       start_date, delivery_weekdays, cancelled_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
    id,
    input.customerId,
    now,
    now,
    input.status ?? 'pending',
    input.loaves,
    input.pizzaPacks,
    input.cookiesQty > 0 ? 1 : 0,
    input.rollsQty > 0 ? 1 : 0,
    input.milkQty > 0 ? 1 : 0,
    input.dimplesQty > 0 ? 1 : 0,
    input.milkQty,
    input.dimplesQty,
    input.cookiesQty,
    input.rollsQty,
    input.startDate,
    stringifyWeekdays(input.deliveryWeekdays),
  );
  return (await getSubscriptionById(id))!;
}

export async function getSubscriptionById(id: string) {
  const row = await first('SELECT * FROM subscriptions WHERE id = ?', id);
  return row ? mapSubscription(row) : null;
}

export async function getSubscriptionByCustomerId(customerId: string) {
  const row = await first('SELECT * FROM subscriptions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 1', customerId);
  return row ? mapSubscription(row) : null;
}

export async function updateSubscription(
  id: string,
  input: Partial<
    OrderItems & Pick<Subscription, 'status' | 'startDate' | 'deliveryWeekdays' | 'cancelledAt'>
  >,
) {
  const current = await getSubscriptionById(id);
  if (!current) return null;
  const next = {
    status: input.status ?? current.status,
    loaves: input.loaves ?? current.loaves,
    pizzaPacks: input.pizzaPacks ?? current.pizzaPacks,
    milkQty: input.milkQty ?? current.milkQty,
    dimplesQty: input.dimplesQty ?? current.dimplesQty,
    cookiesQty: input.cookiesQty ?? current.cookiesQty,
    rollsQty: input.rollsQty ?? current.rollsQty,
    startDate: input.startDate ?? current.startDate,
    deliveryWeekdays: input.deliveryWeekdays ?? current.deliveryWeekdays,
    cancelledAt: input.cancelledAt ?? current.cancelledAt,
  };
  await run(
    `UPDATE subscriptions
     SET updated_at = ?, status = ?, loaves = ?, pizza_packs = ?,
         cookies = ?, rolls = ?, milk = ?, dimples = ?,
         milk_qty = ?, dimples_qty = ?, cookies_qty = ?, rolls_qty = ?,
         start_date = ?, delivery_weekdays = ?, cancelled_at = ?
     WHERE id = ?`,
    nowIso(),
    next.status,
    next.loaves,
    next.pizzaPacks,
    next.cookiesQty > 0 ? 1 : 0,
    next.rollsQty > 0 ? 1 : 0,
    next.milkQty > 0 ? 1 : 0,
    next.dimplesQty > 0 ? 1 : 0,
    next.milkQty,
    next.dimplesQty,
    next.cookiesQty,
    next.rollsQty,
    next.startDate,
    stringifyWeekdays(next.deliveryWeekdays),
    next.cancelledAt,
    id,
  );
  return getSubscriptionById(id);
}

export async function listSubscriptionsByStatus(status: SubscriptionStatus) {
  return (await all('SELECT * FROM subscriptions WHERE status = ? ORDER BY created_at', status)).map(mapSubscription);
}

export async function listActiveSubscriptions() {
  return (await all(`SELECT * FROM subscriptions WHERE status = 'active' ORDER BY created_at`)).map(mapSubscription);
}

export async function getDeliveryByCustomerAndDate(customerId: string, date: string) {
  const row = await first('SELECT * FROM deliveries WHERE customer_id = ? AND date = ?', customerId, date);
  return row ? mapDelivery(row) : null;
}

export async function createDelivery(
  input: OrderItems & {
    customerId: string;
    subscriptionId?: string | null;
    kind?: DeliveryKind;
    date: string;
    status?: DeliveryStatus;
    notes?: string;
  },
) {
  const existing = await getDeliveryByCustomerAndDate(input.customerId, input.date);
  if (existing) return existing;
  const id = nextId('d');
  const now = nowIso();
  await run(
    `INSERT INTO deliveries (
       id, customer_id, subscription_id, kind, created_at, updated_at, date, status,
       loaves, pizza_packs, cookies, rolls, milk, dimples,
       milk_qty, dimples_qty, cookies_qty, rolls_qty,
       tubs_issued, tubs_returned, notes
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
     ON CONFLICT (customer_id, date) DO NOTHING`,
    id,
    input.customerId,
    input.subscriptionId ?? null,
    input.kind ?? 'subscription',
    now,
    now,
    input.date,
    input.status ?? 'scheduled',
    input.loaves,
    input.pizzaPacks,
    input.cookiesQty > 0 ? 1 : 0,
    input.rollsQty > 0 ? 1 : 0,
    input.milkQty > 0 ? 1 : 0,
    input.dimplesQty > 0 ? 1 : 0,
    input.milkQty,
    input.dimplesQty,
    input.cookiesQty,
    input.rollsQty,
    input.notes ?? '',
  );
  return (await getDeliveryByCustomerAndDate(input.customerId, input.date))!;
}

export async function getDeliveryById(id: string) {
  const row = await first('SELECT * FROM deliveries WHERE id = ?', id);
  return row ? mapDelivery(row) : null;
}

export async function updateDelivery(
  id: string,
  input: Partial<
    OrderItems &
      Pick<Delivery, 'status' | 'kind' | 'date' | 'tubsIssued' | 'tubsReturned' | 'notes'>
  >,
) {
  const current = await getDeliveryById(id);
  if (!current) return null;
  const next = {
    status: input.status ?? current.status,
    kind: input.kind ?? current.kind,
    date: input.date ?? current.date,
    loaves: input.loaves ?? current.loaves,
    pizzaPacks: input.pizzaPacks ?? current.pizzaPacks,
    milkQty: input.milkQty ?? current.milkQty,
    dimplesQty: input.dimplesQty ?? current.dimplesQty,
    cookiesQty: input.cookiesQty ?? current.cookiesQty,
    rollsQty: input.rollsQty ?? current.rollsQty,
    tubsIssued: input.tubsIssued ?? current.tubsIssued,
    tubsReturned: input.tubsReturned ?? current.tubsReturned,
    notes: input.notes ?? current.notes,
  };
  await run(
    `UPDATE deliveries
     SET updated_at = ?, status = ?, kind = ?, date = ?,
         loaves = ?, pizza_packs = ?,
         cookies = ?, rolls = ?, milk = ?, dimples = ?,
         milk_qty = ?, dimples_qty = ?, cookies_qty = ?, rolls_qty = ?,
         tubs_issued = ?, tubs_returned = ?, notes = ?
     WHERE id = ?`,
    nowIso(),
    next.status,
    next.kind,
    next.date,
    next.loaves,
    next.pizzaPacks,
    next.cookiesQty > 0 ? 1 : 0,
    next.rollsQty > 0 ? 1 : 0,
    next.milkQty > 0 ? 1 : 0,
    next.dimplesQty > 0 ? 1 : 0,
    next.milkQty,
    next.dimplesQty,
    next.cookiesQty,
    next.rollsQty,
    next.tubsIssued,
    next.tubsReturned,
    next.notes,
    id,
  );
  return getDeliveryById(id);
}

export async function deleteDelivery(id: string) {
  await run('DELETE FROM deliveries WHERE id = ?', id);
}

export async function listDeliveriesForDate(date: string): Promise<DeliveryRow[]> {
  const rows = await all(
    `SELECT d.*, c.name, c.phone, c.email, c.address, c.postcode
     FROM deliveries d
     JOIN customers c ON c.id = d.customer_id
     WHERE d.date = ?
     ORDER BY c.name COLLATE NOCASE`,
    date,
  );
  return rows.map((row) => ({
    ...mapDelivery(row),
    name: String(row.name),
    phone: String(row.phone),
    email: String(row.email),
    address: String(row.address),
    postcode: String(row.postcode),
  }));
}

export async function listDeliveriesForCustomer(customerId: string, limit = 30) {
  return (await all('SELECT * FROM deliveries WHERE customer_id = ? ORDER BY date DESC LIMIT ?', customerId, limit)).map(
    mapDelivery,
  );
}

export async function listFutureDeliveriesForCustomer(customerId: string, fromDate: string) {
  return (
    await all('SELECT * FROM deliveries WHERE customer_id = ? AND date >= ? ORDER BY date ASC', customerId, fromDate)
  ).map(mapDelivery);
}

export async function skipFutureScheduled(subscriptionId: string, fromDate: string) {
  await run(
    `UPDATE deliveries SET status = 'skipped', updated_at = ? WHERE subscription_id = ? AND kind = 'subscription' AND date >= ? AND status = 'scheduled'`,
    nowIso(),
    subscriptionId,
    fromDate,
  );
}

export async function addTubLedgerEntry(input: {
  customerId: string;
  deliveryId?: string | null;
  deltaTubs: number;
  depositPence: number;
  reason: string;
  notes?: string;
}) {
  const id = nextId('t');
  await run(
    `INSERT INTO tub_ledger (id, customer_id, delivery_id, created_at, delta_tubs, deposit_pence, reason, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.customerId,
    input.deliveryId ?? null,
    nowIso(),
    input.deltaTubs,
    input.depositPence,
    input.reason,
    input.notes ?? '',
  );
  const row = await first('SELECT * FROM tub_ledger WHERE id = ?', id);
  return mapTubEntry(row!);
}

export async function getCustomerTubBalance(customerId: string): Promise<TubBalance> {
  const rows = await all(
    'SELECT * FROM tub_ledger WHERE customer_id = ? ORDER BY created_at DESC LIMIT 30',
    customerId,
  );
  const entries = rows.map(mapTubEntry);
  const agg = await first(
    'SELECT COALESCE(SUM(delta_tubs), 0) AS tubs, COALESCE(SUM(deposit_pence), 0) AS pence FROM tub_ledger WHERE customer_id = ?',
    customerId,
  );
  return {
    tubsHeld: Math.max(0, Number(agg?.tubs ?? 0)),
    depositPence: Math.max(0, Number(agg?.pence ?? 0)),
    entries,
  };
}

export async function createMessage(input: { name: string; email: string; message: string }) {
  await run(
    'INSERT INTO messages (id, created_at, name, email, message) VALUES (?, ?, ?, ?, ?)',
    nextId('m'),
    nowIso(),
    input.name,
    input.email.trim().toLowerCase(),
    input.message,
  );
}

export async function listMessages(limit = 100): Promise<Message[]> {
  const rows = await all('SELECT * FROM messages ORDER BY created_at DESC LIMIT ?', limit);
  return rows.map((row) => ({
    id: String(row.id),
    createdAt: String(row.created_at),
    name: String(row.name),
    email: String(row.email),
    message: String(row.message),
  }));
}
