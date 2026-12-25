CREATE TABLE hc_players (
  player_key TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  name_key TEXT UNIQUE NOT NULL,
  best INTEGER NOT NULL CHECK(best BETWEEN 18 AND 103),
  answered INTEGER NOT NULL CHECK(answered BETWEEN 0 AND 8),
  achieved_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  created_day TEXT,
  network_bucket TEXT
);
--> statement-breakpoint
CREATE INDEX hc_rank ON hc_players(best DESC, answered DESC, achieved_at ASC, name_key ASC);
--> statement-breakpoint
CREATE INDEX hc_network ON hc_players(created_day,network_bucket);
--> statement-breakpoint
CREATE TABLE hc_config (id TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
