CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  title TEXT NOT NULL,
  start_time TEXT NOT NULL, -- e.g. 2027-01-09T10:00:00
  location TEXT NOT NULL,
  region_code TEXT NOT NULL, -- e.g. atx
  status TEXT NOT NULL, -- pending, open, closed
  url TEXT NOT NULL,
  url_label TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_status_start_time
  ON events (status, start_time);
