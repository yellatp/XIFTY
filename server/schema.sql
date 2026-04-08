-- ============================================================
-- XIFTY Talent OS — D1 Schema v2
-- Account: 38b044e5ae055ebb1c8f5b1ed3c717ea
-- Database: xifty  (cd43e7c8-2d6b-4e0a-a241-f08df4c9eadb)
--
-- RESET PROCEDURE (run in D1 Console or via npm run db:reset):
--   1. DROP TABLE IF EXISTS talent;
--   2. Then run this full file.
-- ============================================================

-- Step 1 — wipe old table
DROP TABLE IF EXISTS talent;

-- Step 2 — create v2 table
CREATE TABLE talent (

  -- ── Identity ──────────────────────────────────────────────
  id                    TEXT PRIMARY KEY,   -- 'instagram-therock'
  platform              TEXT NOT NULL,       -- instagram | x | facebook
  handle                TEXT NOT NULL,
  full_name             TEXT,
  bio                   TEXT,
  profile_pic_url       TEXT,
  external_url          TEXT,               -- bio link

  -- ── Account type signals ───────────────────────────────────
  is_verified           INTEGER DEFAULT 0,  -- 1 = yes
  is_private            INTEGER DEFAULT 0,
  is_business           INTEGER DEFAULT 0,
  business_category     TEXT,               -- e.g. "Personal Blog"

  -- ── Audience size ──────────────────────────────────────────
  followers             INTEGER DEFAULT 0,
  following             INTEGER DEFAULT 0,
  follower_ratio        REAL    DEFAULT 0,  -- followers / following

  -- ── Content volume ─────────────────────────────────────────
  total_posts           INTEGER DEFAULT 0,
  igtv_count            INTEGER DEFAULT 0,

  -- ── Engagement quality ─────────────────────────────────────
  avg_engagement        REAL    DEFAULT 0,  -- median ER% across sampled posts
  total_likes           INTEGER DEFAULT 0,
  total_comments        INTEGER DEFAULT 0,
  total_saves           INTEGER DEFAULT 0,
  comments_likes_ratio  REAL    DEFAULT 0,  -- 0.05–0.10 = healthy; >0.20 = suspicious

  -- ── Video / Reel performance ───────────────────────────────
  total_video_views     INTEGER DEFAULT 0,
  avg_views_per_video   REAL    DEFAULT 0,
  peak_video_views      INTEGER DEFAULT 0,  -- best single video
  peak_post_likes       INTEGER DEFAULT 0,  -- best single post

  -- ── Content cadence ────────────────────────────────────────
  posts_per_week        REAL    DEFAULT 0,

  -- ── AI intelligence (DeepSeek) ────────────────────────────
  sentiment_score       REAL    DEFAULT 0,              -- 0.0–1.0
  fake_follower_risk    TEXT    DEFAULT 'Unknown',       -- Low | Medium | High
  niche                 TEXT,                            -- e.g. "Sustainable Fashion"
  audience_vibe         TEXT,                            -- e.g. "Highly engaged Gen-Z"
  brand_affinity        TEXT,                            -- comma-separated brands
  top_tags              TEXT,                            -- AI-derived content tags

  -- ── Manual scout tags (added via extension tile) ──────────
  user_tags             TEXT    DEFAULT '',

  -- ── Provenance ────────────────────────────────────────────
  scouted_by            TEXT,
  created_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── Indexes ───────────────────────────────────────────────────
CREATE INDEX idx_talent_platform  ON talent (platform);
CREATE INDEX idx_talent_handle    ON talent (handle);
CREATE INDEX idx_talent_niche     ON talent (niche);
CREATE INDEX idx_talent_followers ON talent (followers DESC);
