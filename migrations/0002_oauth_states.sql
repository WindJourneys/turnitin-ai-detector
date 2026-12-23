CREATE TABLE IF NOT EXISTS shipsite_oauth_states (
  state TEXT PRIMARY KEY,
  proof TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
