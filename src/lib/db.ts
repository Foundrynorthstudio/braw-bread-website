import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { nextFridayOnOrAfter, stringifyWeekdays, weekdaysFromStored } from './dates';
import { nextId, nowIso } from './ids';
import { hashPassword } from './passwords';
import type { Customer, Delivery, DeliveryRow, DeliveryStatus, Subscription, SubscriptionStatus } from './types';

const onNetlify = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const dbPath = onNetlify ? '/tmp/braw-bread.db' : resolve(process.cwd(), 'data/braw-bread.db');

let db: DatabaseSync | undefined;

function ensureColumn(table: string, column: string, definition: string) {
  if (!db) return;
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (cols.some((col) => col.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

function getDb() {
  if (!db) {
    mkdirSync(dirname(dbPath), { recursive: true });
    db = new DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        address TEXT NOT NULL,
        postcode TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        admin_notes TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
      CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);

      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        status TEXT NOT NULL,
        loaves INTEGER NOT NULL,
        cookies INTEGER NOT NULL,
        rolls INTEGER NOT NULL,
        milk INTEGER NOT NULL DEFAULT 0,
        dimples INTEGER NOT NULL DEFAULT 0,
        start_date TEXT NOT NULL,
        delivery_weekdays TEXT NOT NULL DEFAULT '[]',
        cancelled_at TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (customer_id) REFERENCES customers(id)
      );
      CREATE INDEX IF NOT EXISTS idx_subs_customer ON subscriptions(customer_id);
      CREATE INDEX IF NOT EXISTS idx_subs_status ON subscriptions(status);

      CREATE TABLE IF NOT EXISTS deliveries (
        id TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        subscription_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        date TEXT NOT NULL,
        status TEXT NOT NULL,
        loaves INTEGER NOT NULL,
        cookies INTEGER NOT NULL,
        rolls INTEGER NOT NULL,
        milk INTEGER NOT NULL DEFAULT 0,
        dimples INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        UNIQUE (customer_id, date),
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
      );
      CREATE INDEX IF NOT EXISTS idx_deliveries_date ON deliveries(date);
      CREATE INDEX IF NOT EXISTS idx_deliveries_customer ON deliveries(customer_id, date);
    `);
    ensureColumn('subscriptions', 'milk', 'INTEGER NOT NULL DEFAULT 0');
    ensureColumn('deliveries', 'milk', 'INTEGER NOT NULL DEFAULT 0');
    ensureColumn('subscriptions', 'dimples', 'INTEGER NOT NULL DEFAULT 0');
    ensureColumn('deliveries', 'dimples', 'INTEGER NOT NULL DEFAULT 0');
    ensureColumn('subscriptions', 'delivery_weekdays', "TEXT NOT NULL DEFAULT '[]'");
    seedDevAccounts();
  }
  return db;
}

function seedDevAccounts() {
  if (getCustomerByEmail('1')) return;
  const customer = createCustomer({
    name: 'Dev Customer',
    phone: '07700900123',
    email: '1',
    passwordHash: hashPassword('1234'),
    address: '1 Bakehouse Lane',
    postcode: 'FK1 1AA',
    notes: 'Dummy account for local development.',
  });
  const subscription = createSubscription({
    customerId: customer.id,
    loaves: 1,
    cookies: true,
    rolls: false,
    milk: false,
    dimples: false,
    startDate: nextFridayOnOrAfter(),
    deliveryWeekdays: [5],
  });
  updateSubscription(subscription.id, { status: 'active' });
}

function mapCustomer(row: Record<string, unknown>): Customer {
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

function mapSubscription(row: Record<string, unknown>): Subscription {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    status: String(row.status) as SubscriptionStatus,
    loaves: Number(row.loaves),
    cookies: Boolean(row.cookies),
    rolls: Boolean(row.rolls),
    milk: Boolean(row.milk),
    dimples: Boolean(row.dimples),
    startDate: String(row.start_date),
    deliveryWeekdays: weekdaysFromStored(String(row.delivery_weekdays ?? ''), Number(row.loaves), String(row.start_date)),
    cancelledAt: String(row.cancelled_at),
  };
}

function mapDelivery(row: Record<string, unknown>): Delivery {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    subscriptionId: String(row.subscription_id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    date: String(row.date),
    status: String(row.status) as DeliveryStatus,
    loaves: Number(row.loaves),
    cookies: Boolean(row.cookies),
    rolls: Boolean(row.rolls),
    milk: Boolean(row.milk),
    dimples: Boolean(row.dimples),
    notes: String(row.notes),
  };
}

export function getCustomerById(id: string) {
  const row = getDb().prepare('SELECT * FROM customers WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapCustomer(row) : null;
}

export function getCustomerByEmail(email: string) {
  const row = getDb()
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email.trim().toLowerCase()) as Record<string, unknown> | undefined;
  return row ? mapCustomer(row) : null;
}

export function createCustomer(input: {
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
  getDb()
    .prepare(
      `INSERT INTO customers (id, created_at, updated_at, name, phone, email, password_hash, address, postcode, notes, admin_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
    )
    .run(id, now, now, input.name, input.phone, input.email.trim().toLowerCase(), input.passwordHash, input.address, input.postcode, input.notes);
  return getCustomerById(id)!;
}

export function updateCustomer(
  id: string,
  input: Partial<Pick<Customer, 'name' | 'phone' | 'email' | 'address' | 'postcode' | 'notes' | 'adminNotes' | 'passwordHash'>>,
) {
  const current = getCustomerById(id);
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
  getDb()
    .prepare(
      `UPDATE customers SET updated_at = ?, name = ?, phone = ?, email = ?, password_hash = ?, address = ?, postcode = ?, notes = ?, admin_notes = ? WHERE id = ?`,
    )
    .run(nowIso(), next.name, next.phone, next.email, next.passwordHash, next.address, next.postcode, next.notes, next.adminNotes, id);
  return getCustomerById(id);
}

export function searchCustomers(query = '') {
  const q = query.trim();
  const sql = q
    ? `SELECT * FROM customers WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? OR postcode LIKE ? OR address LIKE ? ORDER BY name COLLATE NOCASE`
    : `SELECT * FROM customers ORDER BY name COLLATE NOCASE`;
  const params = q ? Array(5).fill(`%${q}%`) : [];
  const rows = getDb().prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(mapCustomer);
}

export function createSubscription(input: {
  customerId: string;
  loaves: number;
  cookies: boolean;
  rolls: boolean;
  milk: boolean;
  dimples: boolean;
  startDate: string;
  deliveryWeekdays: number[];
}) {
  const id = nextId('s');
  const now = nowIso();
  getDb()
    .prepare(
      `INSERT INTO subscriptions (id, customer_id, created_at, updated_at, status, loaves, cookies, rolls, milk, dimples, start_date, delivery_weekdays, cancelled_at)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, '')`,
    )
    .run(
      id,
      input.customerId,
      now,
      now,
      input.loaves,
      input.cookies ? 1 : 0,
      input.rolls ? 1 : 0,
      input.milk ? 1 : 0,
      input.dimples ? 1 : 0,
      input.startDate,
      stringifyWeekdays(input.deliveryWeekdays),
    );
  return getSubscriptionById(id)!;
}

export function getSubscriptionById(id: string) {
  const row = getDb().prepare('SELECT * FROM subscriptions WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapSubscription(row) : null;
}

export function getSubscriptionByCustomerId(customerId: string) {
  const row = getDb()
    .prepare('SELECT * FROM subscriptions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(customerId) as Record<string, unknown> | undefined;
  return row ? mapSubscription(row) : null;
}

export function updateSubscription(
  id: string,
  input: Partial<Pick<Subscription, 'status' | 'loaves' | 'cookies' | 'rolls' | 'milk' | 'dimples' | 'startDate' | 'deliveryWeekdays' | 'cancelledAt'>>,
) {
  const current = getSubscriptionById(id);
  if (!current) return null;
  const next = {
    status: input.status ?? current.status,
    loaves: input.loaves ?? current.loaves,
    cookies: input.cookies ?? current.cookies,
    rolls: input.rolls ?? current.rolls,
    milk: input.milk ?? current.milk,
    dimples: input.dimples ?? current.dimples,
    startDate: input.startDate ?? current.startDate,
    deliveryWeekdays: input.deliveryWeekdays ?? current.deliveryWeekdays,
    cancelledAt: input.cancelledAt ?? current.cancelledAt,
  };
  getDb()
    .prepare(
      `UPDATE subscriptions SET updated_at = ?, status = ?, loaves = ?, cookies = ?, rolls = ?, milk = ?, dimples = ?, start_date = ?, delivery_weekdays = ?, cancelled_at = ? WHERE id = ?`,
    )
    .run(
      nowIso(),
      next.status,
      next.loaves,
      next.cookies ? 1 : 0,
      next.rolls ? 1 : 0,
      next.milk ? 1 : 0,
      next.dimples ? 1 : 0,
      next.startDate,
      stringifyWeekdays(next.deliveryWeekdays),
      next.cancelledAt,
      id,
    );
  return getSubscriptionById(id);
}

export function listSubscriptionsByStatus(status: SubscriptionStatus) {
  const rows = getDb().prepare('SELECT * FROM subscriptions WHERE status = ? ORDER BY created_at').all(status) as Record<string, unknown>[];
  return rows.map(mapSubscription);
}

export function listActiveSubscriptions() {
  const rows = getDb()
    .prepare(`SELECT * FROM subscriptions WHERE status = 'active' ORDER BY created_at`)
    .all() as Record<string, unknown>[];
  return rows.map(mapSubscription);
}

export function getDeliveryByCustomerAndDate(customerId: string, date: string) {
  const row = getDb()
    .prepare('SELECT * FROM deliveries WHERE customer_id = ? AND date = ?')
    .get(customerId, date) as Record<string, unknown> | undefined;
  return row ? mapDelivery(row) : null;
}

export function createDelivery(input: {
  customerId: string;
  subscriptionId: string;
  date: string;
  status?: DeliveryStatus;
  loaves: number;
  cookies: boolean;
  rolls: boolean;
  milk: boolean;
  dimples: boolean;
  notes?: string;
}) {
  const existing = getDeliveryByCustomerAndDate(input.customerId, input.date);
  if (existing) return existing;
  const id = nextId('d');
  const now = nowIso();
  getDb()
    .prepare(
      `INSERT INTO deliveries (id, customer_id, subscription_id, created_at, updated_at, date, status, loaves, cookies, rolls, milk, dimples, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.customerId,
      input.subscriptionId,
      now,
      now,
      input.date,
      input.status ?? 'scheduled',
      input.loaves,
      input.cookies ? 1 : 0,
      input.rolls ? 1 : 0,
      input.milk ? 1 : 0,
      input.dimples ? 1 : 0,
      input.notes ?? '',
    );
  return getDeliveryById(id)!;
}

export function getDeliveryById(id: string) {
  const row = getDb().prepare('SELECT * FROM deliveries WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapDelivery(row) : null;
}

export function updateDelivery(id: string, input: Partial<Pick<Delivery, 'status' | 'loaves' | 'cookies' | 'rolls' | 'milk' | 'dimples' | 'notes'>>) {
  const current = getDeliveryById(id);
  if (!current) return null;
  const next = {
    status: input.status ?? current.status,
    loaves: input.loaves ?? current.loaves,
    cookies: input.cookies ?? current.cookies,
    rolls: input.rolls ?? current.rolls,
    milk: input.milk ?? current.milk,
    dimples: input.dimples ?? current.dimples,
    notes: input.notes ?? current.notes,
  };
  getDb()
    .prepare(`UPDATE deliveries SET updated_at = ?, status = ?, loaves = ?, cookies = ?, rolls = ?, milk = ?, dimples = ?, notes = ? WHERE id = ?`)
    .run(nowIso(), next.status, next.loaves, next.cookies ? 1 : 0, next.rolls ? 1 : 0, next.milk ? 1 : 0, next.dimples ? 1 : 0, next.notes, id);
  return getDeliveryById(id);
}

export function listDeliveriesForDate(date: string): DeliveryRow[] {
  const rows = getDb()
    .prepare(
      `SELECT d.*, c.name, c.phone, c.email, c.address, c.postcode
       FROM deliveries d
       JOIN customers c ON c.id = d.customer_id
       WHERE d.date = ?
       ORDER BY c.name COLLATE NOCASE`,
    )
    .all(date) as Record<string, unknown>[];
  return rows.map((row) => ({
    ...mapDelivery(row),
    name: String(row.name),
    phone: String(row.phone),
    email: String(row.email),
    address: String(row.address),
    postcode: String(row.postcode),
  }));
}

export function listDeliveriesForCustomer(customerId: string, limit = 20) {
  const rows = getDb()
    .prepare(`SELECT * FROM deliveries WHERE customer_id = ? ORDER BY date DESC LIMIT ?`)
    .all(customerId, limit) as Record<string, unknown>[];
  return rows.map(mapDelivery);
}

export function skipFutureScheduled(subscriptionId: string, fromDate: string) {
  getDb()
    .prepare(
      `UPDATE deliveries SET status = 'skipped', updated_at = ? WHERE subscription_id = ? AND date >= ? AND status = 'scheduled'`,
    )
    .run(nowIso(), subscriptionId, fromDate);
}
