-- Follow-up tasks (CRM).
CREATE TABLE follow_up_tasks (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 200),
  due_on      DATE NOT NULL,
  done_at     TIMESTAMPTZ,
  enquiry_id  TEXT REFERENCES enquiries(id) ON DELETE SET NULL,
  booking_id  TEXT REFERENCES bookings(id) ON DELETE SET NULL,
  created_by  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX follow_up_tasks_open_idx ON follow_up_tasks (due_on) WHERE done_at IS NULL;
