CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  access_token_hash TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  guest_note TEXT,
  privacy_notice_accepted INTEGER NOT NULL DEFAULT 0,
  service_id TEXT NOT NULL,
  service_name TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  payment_option TEXT NOT NULL CHECK (payment_option IN ('deposit', 'full')),
  total_amount_cents INTEGER NOT NULL,
  amount_due_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  booking_date TEXT NOT NULL,
  booking_time TEXT NOT NULL,
  start_minute INTEGER NOT NULL,
  end_minute INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (
    status IN (
      'pending_payment',
      'confirmed',
      'expired',
      'payment_failed',
      'payment_received_conflict'
    )
  ),
  yoco_checkout_id TEXT UNIQUE,
  yoco_payment_id TEXT,
  payment_mode TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  confirmed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_status
  ON bookings (booking_date, status);

CREATE INDEX IF NOT EXISTS idx_bookings_checkout
  ON bookings (yoco_checkout_id);

CREATE TABLE IF NOT EXISTS yoco_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL
);
