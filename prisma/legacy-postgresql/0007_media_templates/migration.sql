-- Uploaded images/documents stored in PostgreSQL (no external blob service needed). Size and type are enforced by the app and a CHECK.
CREATE TABLE media_files (
  id          TEXT PRIMARY KEY,
  filename    TEXT NOT NULL,
  mime        TEXT NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp','application/pdf')),
  size_bytes  INTEGER NOT NULL CHECK (size_bytes BETWEEN 1 AND 3145728),
  data        BYTEA NOT NULL,
  public      BOOLEAN NOT NULL DEFAULT false,   -- true only for website images; documents are staff-only
  uploaded_by TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE driver_documents (
  id          TEXT PRIMARY KEY,
  driver_id   TEXT NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (char_length(kind) BETWEEN 2 AND 40),
  expires_on  DATE,
  media_id    TEXT NOT NULL REFERENCES media_files(id) ON DELETE RESTRICT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX driver_documents_driver_idx ON driver_documents (driver_id);

CREATE TABLE message_templates (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 2 AND 60),
  body       TEXT NOT NULL CHECK (char_length(body) BETWEEN 2 AND 1500),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO message_templates (id, name, body) VALUES
 ('tpl_ack',  'Enquiry received', 'Hello {name}, thank you for contacting Happiness Projects. We have received your enquiry {ref} and will call you shortly to discuss details. This is not yet a confirmed booking.'),
 ('tpl_quote','Quotation follow-up', 'Hello {name}, we have shared the quotation for {ref}. Please let us know if you would like any changes. We confirm the booking once the advance is received.'),
 ('tpl_adv',  'Advance reminder', 'Hello {name}, a gentle reminder about the advance for {ref}. You can pay directly to us by cash, UPI or bank transfer, and we will send a receipt.'),
 ('tpl_trip', 'Trip details', 'Hello {name}, your trip {ref} is arranged. Your driver will contact you before pickup. Safe travels!');
