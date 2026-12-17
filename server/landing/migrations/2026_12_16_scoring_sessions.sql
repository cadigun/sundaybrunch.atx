CREATE TABLE IF NOT EXISTS scoring_sessions (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  game_type TEXT NOT NULL,
  state_json TEXT NOT NULL,
  created_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_scoring_sessions_updated_time
  ON scoring_sessions (updated_time DESC);
