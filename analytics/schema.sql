CREATE TABLE IF NOT EXISTS milestones (
  player TEXT NOT NULL,
  stage TEXT NOT NULL,
  reached_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (player, stage)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS milestones_stage ON milestones(stage);

CREATE TABLE IF NOT EXISTS player_activity (
  player TEXT PRIMARY KEY,
  last_seen INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS player_activity_last_seen ON player_activity(last_seen);
