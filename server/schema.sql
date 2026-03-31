-- server/schema.sql
-- XIFTY Analytics Central Database Migration

CREATE TABLE IF NOT EXISTS talent (
  id TEXT PRIMARY KEY,           -- Unique identifier: 'platform-handle'
  platform TEXT NOT NULL,         -- 'x', 'instagram', 'facebook', 'tiktok', 'youtube'
  handle TEXT NOT NULL,
  followers INTEGER,
  avg_engagement REAL,
  sentiment_score REAL,           -- Range: 1.0 (Positive) to -1.0 (Negative)
  top_tags TEXT,                  -- Comma-separated or space-separated list
  scouted_by TEXT,                -- 'Chrome Extension', 'Direct Entry', or User ID
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster platform filtering
CREATE INDEX IF NOT EXISTS idx_talent_platform ON talent (platform);

-- Index for faster handle lookups
CREATE INDEX IF NOT EXISTS idx_talent_handle ON talent (handle);
