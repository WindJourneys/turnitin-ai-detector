CREATE TABLE IF NOT EXISTS scans (
  id TEXT PRIMARY KEY,
  words INTEGER NOT NULL,
  score INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  user_key TEXT,
  title TEXT NOT NULL DEFAULT '',
  client_request_id TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  occurred_at TEXT,
  sid TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS shipsite_users (
  user_key TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  token TEXT PRIMARY KEY,
  user_key TEXT NOT NULL REFERENCES shipsite_users(user_key) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shipsite_rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scans_created_at ON scans(created_at);
CREATE INDEX IF NOT EXISTS idx_contact_created_at ON contact_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON shipsite_events(created_at);
CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scans(user_key, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON shipsite_sessions(user_key);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON shipsite_contact_messages(created_at);
