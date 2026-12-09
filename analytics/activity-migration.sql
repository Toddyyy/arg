CREATE TABLE IF NOT EXISTS player_activity (
  player TEXT PRIMARY KEY,
  last_seen INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS player_activity_last_seen ON player_activity(last_seen);
INSERT OR IGNORE INTO player_activity (player, last_seen)
SELECT player, MAX(reached_at) FROM milestones GROUP BY player;
