-- 0003_auth — admin users and sessions
CREATE TYPE "AdminRole" AS ENUM ('OWNER','MANAGER','BOOKING_STAFF','FLEET_MANAGER','EVENT_MANAGER','DRIVER');

CREATE TABLE admin_users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL, password_hash TEXT NOT NULL,
  role "AdminRole" NOT NULL, active BOOLEAN NOT NULL DEFAULT true,
  mfa_secret TEXT, mfa_enabled BOOLEAN NOT NULL DEFAULT false,
  failed_logins INTEGER NOT NULL DEFAULT 0, locked_until TIMESTAMPTZ, last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), deleted_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX admin_users_email_key ON admin_users(email);

CREATE TABLE admin_sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL, last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip TEXT, user_agent TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX admin_sessions_token_hash_key ON admin_sessions(token_hash);
CREATE INDEX admin_sessions_user_id_idx ON admin_sessions(user_id);
CREATE INDEX admin_sessions_expires_at_idx ON admin_sessions(expires_at);
