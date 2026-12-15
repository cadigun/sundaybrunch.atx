CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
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

CREATE TABLE IF NOT EXISTS event_tags (
  event_id TEXT NOT NULL,
  tag TEXT NOT NULL COLLATE NOCASE, -- store normalized lowercase tags
  PRIMARY KEY (event_id, tag),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_event_tags_tag_event
  ON event_tags (tag, event_id);

CREATE TABLE IF NOT EXISTS event_requests (
  id TEXT PRIMARY KEY,
  created_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  event_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'interested', -- interested, invited, rsvped, declined
  name TEXT,
  email TEXT NOT NULL COLLATE NOCASE,
  phone TEXT,
  age_range TEXT,
  budget TEXT,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_event_requests_email
  ON event_requests (email COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS idx_event_requests_phone
  ON event_requests (phone);

CREATE INDEX IF NOT EXISTS idx_event_requests_event_status
  ON event_requests (event_id, status);

