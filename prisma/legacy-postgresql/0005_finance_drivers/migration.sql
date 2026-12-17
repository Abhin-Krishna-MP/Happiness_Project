-- Stage 4/5: drivers, payments (manual records only — there is NO online payment), expenses, quote amounts.
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'OTHER');
CREATE SEQUENCE receipt_no_seq;
CREATE SEQUENCE invoice_no_seq;

ALTER TABLE bookings
  ADD COLUMN quoted_amount NUMERIC(12,2) CHECK (quoted_amount IS NULL OR quoted_amount >= 0),
  ADD COLUMN advance_amount NUMERIC(12,2) CHECK (advance_amount IS NULL OR advance_amount >= 0),
  ADD COLUMN invoice_no TEXT UNIQUE,
  ADD COLUMN quote_note TEXT;

CREATE TABLE drivers (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  phone           TEXT NOT NULL,
  licence_no      TEXT,
  licence_expiry  DATE,
  active          BOOLEAN NOT NULL DEFAULT true,
  admin_user_id   TEXT UNIQUE REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at      TIMESTAMPTZ
);

ALTER TABLE vehicle_assignments ADD COLUMN driver_id TEXT REFERENCES drivers(id) ON DELETE RESTRICT;
CREATE INDEX vehicle_assignments_driver_idx ON vehicle_assignments (driver_id);
-- A driver, like a vehicle, can never be on two live trips that overlap.
ALTER TABLE vehicle_assignments ADD CONSTRAINT driver_assignment_no_overlap
  EXCLUDE USING gist (driver_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&)
  WHERE (released_at IS NULL AND driver_id IS NOT NULL);

CREATE TABLE payments (
  id           TEXT PRIMARY KEY,
  booking_id   TEXT NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  receipt_no   TEXT NOT NULL UNIQUE,
  amount       NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  method       "PaymentMethod" NOT NULL,
  reference    TEXT,
  received_on  DATE NOT NULL,
  note         TEXT,
  recorded_by  TEXT,
  voided_at    TIMESTAMPTZ,
  void_reason  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX payments_booking_idx ON payments (booking_id);

CREATE TABLE expenses (
  id           TEXT PRIMARY KEY,
  booking_id   TEXT REFERENCES bookings(id) ON DELETE RESTRICT,
  vehicle_id   TEXT REFERENCES vehicles(id) ON DELETE RESTRICT,
  category     TEXT NOT NULL,
  amount       NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  spent_on     DATE NOT NULL,
  note         TEXT,
  recorded_by  TEXT,
  voided_at    TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX expenses_booking_idx ON expenses (booking_id);
CREATE INDEX expenses_spent_idx ON expenses (spent_on);
