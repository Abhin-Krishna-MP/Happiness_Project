-- Stage 3: internal notes on enquiries and a human reference for bookings.
CREATE SEQUENCE IF NOT EXISTS booking_ref_seq;

CREATE TABLE enquiry_notes (
  id          TEXT PRIMARY KEY,
  enquiry_id  TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  author_id   TEXT,
  body        TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX enquiry_notes_enquiry_idx ON enquiry_notes (enquiry_id, created_at);
