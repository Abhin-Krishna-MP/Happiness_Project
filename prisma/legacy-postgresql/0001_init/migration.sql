-- 0001_init — core enquiry, booking, fleet-assignment and outbox tables.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "EnquiryKind" AS ENUM ('TOUR','VEHICLE','EVENT','ITINERARY','CHATBOT');
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW','CONTACTED','INTERESTED','CONVERTED','LOST');
CREATE TYPE "BookingStatus" AS ENUM ('NEW_ENQUIRY','UNDER_REVIEW','QUOTATION_SENT','AWAITING_ADVANCE','CONFIRMED','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED');
CREATE TYPE "VehicleStatus" AS ENUM ('ACTIVE','MAINTENANCE','ARCHIVED');
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING','PROCESSING','DONE','FAILED');

CREATE SEQUENCE enquiry_ref_seq START 1;

CREATE TABLE customers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL, deleted_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX customers_phone_key ON customers(phone);

CREATE TABLE enquiries (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL DEFAULT ('HP-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || lpad(nextval('enquiry_ref_seq')::text, 6, '0')),
  kind "EnquiryKind" NOT NULL, status "EnquiryStatus" NOT NULL DEFAULT 'NEW',
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL,
  message TEXT, package_slug TEXT, vehicle_slug TEXT, pickup TEXT, destination TEXT,
  start_date DATE, end_date DATE, pickup_time TEXT, passengers INTEGER, trip_type TEXT,
  event_category TEXT, event_location TEXT, guests INTEGER, budget_range TEXT,
  transport_add_ons TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  estimate_total DECIMAL(12,2), source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL, deleted_at TIMESTAMPTZ,
  CONSTRAINT enquiries_dates_ck CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date),
  CONSTRAINT enquiries_counts_ck CHECK ((passengers IS NULL OR passengers BETWEEN 1 AND 200) AND (guests IS NULL OR guests BETWEEN 1 AND 20000))
);
CREATE UNIQUE INDEX enquiries_ref_key ON enquiries(ref);
CREATE UNIQUE INDEX enquiries_idempotency_key_key ON enquiries(idempotency_key);
CREATE INDEX enquiries_status_created_at_idx ON enquiries(status, created_at);
CREATE INDEX enquiries_customer_id_idx ON enquiries(customer_id);
CREATE INDEX enquiries_kind_idx ON enquiries(kind);

CREATE TABLE custom_itineraries (
  id TEXT PRIMARY KEY, enquiry_id TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  vehicle_slug TEXT, travellers INTEGER, notes TEXT
);
CREATE UNIQUE INDEX custom_itineraries_enquiry_id_key ON custom_itineraries(enquiry_id);

CREATE TABLE itinerary_stops (
  id TEXT PRIMARY KEY, itinerary_id TEXT NOT NULL REFERENCES custom_itineraries(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, place TEXT NOT NULL, nights INTEGER NOT NULL DEFAULT 1, notes TEXT
);
CREATE UNIQUE INDEX itinerary_stops_itinerary_id_position_key ON itinerary_stops(itinerary_id, position);

CREATE TABLE bookings (
  id TEXT PRIMARY KEY, ref TEXT NOT NULL, enquiry_id TEXT NOT NULL REFERENCES enquiries(id) ON DELETE RESTRICT,
  status "BookingStatus" NOT NULL DEFAULT 'NEW_ENQUIRY',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL
);
CREATE UNIQUE INDEX bookings_ref_key ON bookings(ref);
CREATE UNIQUE INDEX bookings_enquiry_id_key ON bookings(enquiry_id);
CREATE INDEX bookings_status_idx ON bookings(status);

CREATE TABLE booking_status_history (
  id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  from_status "BookingStatus", to_status "BookingStatus" NOT NULL, reason TEXT, actor_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX booking_status_history_booking_id_created_at_idx ON booking_status_history(booking_id, created_at);

CREATE TABLE vehicles (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL, name TEXT NOT NULL, seats INTEGER NOT NULL, registration TEXT,
  status "VehicleStatus" NOT NULL DEFAULT 'ACTIVE', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), deleted_at TIMESTAMPTZ,
  CONSTRAINT vehicles_seats_ck CHECK (seats BETWEEN 1 AND 100)
);
CREATE UNIQUE INDEX vehicles_slug_key ON vehicles(slug);
CREATE UNIQUE INDEX vehicles_registration_key ON vehicles(registration);

CREATE TABLE vehicle_assignments (
  id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  start_at TIMESTAMPTZ NOT NULL, end_at TIMESTAMPTZ NOT NULL, released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT vehicle_assignment_range_ck CHECK (end_at > start_at),
  -- The authoritative double-booking guard: the same vehicle can never hold two overlapping
  -- active assignments, even under concurrent writers.
  CONSTRAINT vehicle_assignment_no_overlap EXCLUDE USING gist (
    vehicle_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&
  ) WHERE (released_at IS NULL)
);
CREATE INDEX vehicle_assignments_vehicle_id_start_at_idx ON vehicle_assignments(vehicle_id, start_at);

CREATE TABLE outbox_events (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, payload JSONB NOT NULL, dedupe_key TEXT NOT NULL,
  status "OutboxStatus" NOT NULL DEFAULT 'PENDING', attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(), locked_at TIMESTAMPTZ, last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), processed_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX outbox_events_dedupe_key_key ON outbox_events(dedupe_key);
CREATE INDEX outbox_events_status_next_attempt_at_idx ON outbox_events(status, next_attempt_at);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT,
  enquiry_id TEXT REFERENCES enquiries(id) ON DELETE SET NULL, read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_read_at_created_at_idx ON notifications(read_at, created_at);

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY, actor_id TEXT, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL,
  meta JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_entity_type_entity_id_idx ON audit_logs(entity_type, entity_id);
CREATE INDEX audit_logs_created_at_idx ON audit_logs(created_at);
