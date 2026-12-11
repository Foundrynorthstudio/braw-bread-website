-- Add flexible quantities and Fresh Sourdough Pizza Bases (packs of 2) to subscriptions
ALTER TABLE subscriptions ADD COLUMN pizza_packs INTEGER NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN milk_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN dimples_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN cookies_qty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN rolls_qty INTEGER NOT NULL DEFAULT 0;

UPDATE subscriptions
SET
  milk_qty = CASE WHEN milk != 0 THEN 1 ELSE 0 END,
  dimples_qty = CASE WHEN dimples != 0 THEN 1 ELSE 0 END,
  cookies_qty = CASE WHEN cookies != 0 THEN 1 ELSE 0 END,
  rolls_qty = CASE WHEN rolls != 0 THEN 1 ELSE 0 END;

-- Rebuild deliveries so subscription_id is nullable (allowing standalone one-off calendar bookings)
-- and add kind, full item quantities, and tub swap tracking
CREATE TABLE deliveries_v2 (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  subscription_id TEXT,
  kind TEXT NOT NULL DEFAULT 'subscription',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL,
  loaves INTEGER NOT NULL DEFAULT 0,
  pizza_packs INTEGER NOT NULL DEFAULT 0,
  cookies INTEGER NOT NULL DEFAULT 0,
  rolls INTEGER NOT NULL DEFAULT 0,
  milk INTEGER NOT NULL DEFAULT 0,
  dimples INTEGER NOT NULL DEFAULT 0,
  milk_qty INTEGER NOT NULL DEFAULT 0,
  dimples_qty INTEGER NOT NULL DEFAULT 0,
  cookies_qty INTEGER NOT NULL DEFAULT 0,
  rolls_qty INTEGER NOT NULL DEFAULT 0,
  tubs_issued INTEGER NOT NULL DEFAULT 0,
  tubs_returned INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  UNIQUE (customer_id, date),
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
);

INSERT INTO deliveries_v2 (
  id, customer_id, subscription_id, kind, created_at, updated_at, date, status,
  loaves, pizza_packs, cookies, rolls, milk, dimples,
  milk_qty, dimples_qty, cookies_qty, rolls_qty,
  tubs_issued, tubs_returned, notes
)
SELECT
  id, customer_id, subscription_id, 'subscription', created_at, updated_at, date, status,
  loaves, 0, cookies, rolls, milk, dimples,
  CASE WHEN milk != 0 THEN 1 ELSE 0 END,
  CASE WHEN dimples != 0 THEN 1 ELSE 0 END,
  CASE WHEN cookies != 0 THEN 1 ELSE 0 END,
  CASE WHEN rolls != 0 THEN 1 ELSE 0 END,
  0, 0, notes
FROM deliveries;

DROP TABLE deliveries;
ALTER TABLE deliveries_v2 RENAME TO deliveries;

CREATE INDEX IF NOT EXISTS idx_deliveries_date ON deliveries(date);
CREATE INDEX IF NOT EXISTS idx_deliveries_customer ON deliveries(customer_id, date);

-- Reusable clear round tub deposit ledger (£2 / 200 pence per tub, 2 tubs per pack of 2 pizza bases)
CREATE TABLE IF NOT EXISTS tub_ledger (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  delivery_id TEXT,
  created_at TEXT NOT NULL,
  delta_tubs INTEGER NOT NULL,
  deposit_pence INTEGER NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id)
);

CREATE INDEX IF NOT EXISTS idx_tub_ledger_customer ON tub_ledger(customer_id, created_at);
