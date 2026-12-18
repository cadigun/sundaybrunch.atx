CREATE TABLE IF NOT EXISTS play_rooms (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  sport TEXT NOT NULL,
  scoring_system TEXT NOT NULL DEFAULT 'adaptive_shuffle',
  court_count INTEGER NOT NULL DEFAULT 2,
  target_games INTEGER NOT NULL DEFAULT 6,
  host_password_salt TEXT NOT NULL,
  host_password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS play_players (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  join_token_hash TEXT NOT NULL UNIQUE,
  claimed INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  is_sub INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 1000,
  target_games INTEGER NOT NULL,
  joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES play_rooms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_play_players_room_active_rating
  ON play_players (room_id, active, rating DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_play_players_unique_active_name
  ON play_players (room_id, display_name COLLATE NOCASE) WHERE active = 1;

CREATE TABLE IF NOT EXISTS play_matches (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  round_number INTEGER NOT NULL,
  court_number INTEGER NOT NULL,
  score_one INTEGER,
  score_two INTEGER,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  FOREIGN KEY (room_id) REFERENCES play_rooms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_play_matches_room_round
  ON play_matches (room_id, round_number, court_number);

CREATE TABLE IF NOT EXISTS play_match_players (
  match_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  team_number INTEGER NOT NULL,
  PRIMARY KEY (match_id, player_id),
  FOREIGN KEY (match_id) REFERENCES play_matches(id) ON DELETE CASCADE,
  FOREIGN KEY (player_id) REFERENCES play_players(id)
);

CREATE INDEX IF NOT EXISTS idx_play_match_players_player
  ON play_match_players (player_id, match_id);

CREATE TABLE IF NOT EXISTS play_host_sessions (
  token_hash TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (room_id) REFERENCES play_rooms(id) ON DELETE CASCADE
);
