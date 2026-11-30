CREATE TABLE IF NOT EXISTS milestones (
  player TEXT NOT NULL,
  stage TEXT NOT NULL,
  reached_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (player, stage)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS milestones_stage ON milestones(stage);
