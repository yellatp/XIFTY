# XIFTY Architecture and Tech Stack

XIFTY is a three-layer system: a Chrome extension that captures, a Cloudflare Worker that processes, and a Tauri desktop app that displays. Each layer is independently deployable.

---

## Layer Overview

```text
┌─────────────────────────────────────────────────────────┐
│  CAPTURE LAYER — Chrome Extension (MV3)                 │
│  Shadow DOM sidebar · Auto URL detection · Batch queue  │
└────────────────────────┬────────────────────────────────┘
                         │  HTTPS POST /scout-batch
┌────────────────────────▼────────────────────────────────┐
│  INTELLIGENCE LAYER — Cloudflare Worker (Hono.js)       │
│  Apify scraper · DeepSeek AI · D1 upsert · BYOK keys    │
└────────────────────────┬────────────────────────────────┘
                         │  GET /talent
┌────────────────────────▼────────────────────────────────┐
│  CONTROL LAYER — Tauri v2 Desktop App                   │
│  Talent Vault · Drawer · CSV Import · Export · Settings │
└─────────────────────────────────────────────────────────┘
```

---

## Technology Choices

| Layer | Technology | Why |
| :--- | :--- | :--- |
| Desktop app | Tauri v2 (Rust + React) | 30-80 MB RAM vs 300+ MB for Electron |
| Edge API | Cloudflare Workers + Hono.js | Zero cold starts, global edge, free tier |
| Database | Cloudflare D1 (SQLite) | Serverless SQL, no provisioning, private |
| Scraping | Apify actors | Managed proxies, maintained scrapers per platform |
| AI analysis | DeepSeek API | Cost-efficient reasoning, ~$0.001 per profile |
| Extension | Chrome MV3 | Required standard for Chrome Web Store |
| Frontend | React + TypeScript + Tailwind v4 | Type safety, utility-first styling |
| Build | Vite (popup) + IIFE (content script) | MV3 content scripts cannot use ES modules |

---

## Chrome Extension

- **Manifest V3:** service worker background, `scripting` permission for content injection
- **Two-stage Vite build:** popup as ES module, `content.tsx` as IIFE (all deps inlined, ~200KB)
- **Shadow DOM isolation:** sidebar CSS is completely sandboxed with no style conflicts with host pages
- **SPA detection:** polls `window.location.href` at 600ms intervals, lightweight with no MutationObserver overhead
- **Auto-slide:** sidebar mounts hidden, data loads, then a 50ms `setTimeout` triggers CSS transition
- **BYOK per-request:** Apify and DeepSeek keys stored in `chrome.storage.sync`, sent as request headers

## Cloudflare Worker

- **Hono.js** on Cloudflare Workers runtime (no Node.js compatibility flag needed)
- **D1 upsert:** `INSERT OR REPLACE` with a `CASE WHEN` guard that preserves manual `user_tags` on re-scout
- **Batch Instagram:** single Apify actor run for multiple handles, more efficient than N sequential runs
- **`computeMetrics()`:** extracts 15+ engagement signals from `latestPosts` array (median ER, peak views, posts/week, etc.)
- **DeepSeek prompt:** structured JSON output with niche, audience_vibe, brand_affinity, fake_follower_risk, top_tags, sentiment_score

## Desktop App

- **Tauri v2:** Rust backend (`tauri-plugin-shell`), React/TypeScript frontend
- **React `useMemo`:** filtered and sorted talent list and stats bar both memoized, no recomputation on unrelated re-renders
- **CSV parser:** inline tokenizer (no dependency) handles quoted fields, strips @ and URLs, auto-detects handle columns
- **Chunked import:** sends scout-batch requests in groups of 10 with a progress bar per chunk
- **Export:** CSV (30 columns, all fields) and dark-mode HTML report (self-contained, shareable)

---

## Data Flow: Single Scout

```text
1. User visits instagram.com/nasa/
2. content.tsx detects URL match -> sidebar slides open
3. User clicks "Execute Batch"
4. POST /scout-batch -> { profiles: [{handle:"nasa", platform:"instagram"}] }
5. Worker calls Apify instagram-profile-scraper with usernames:["nasa"]
6. Apify returns raw profile JSON (bio, followers, latestPosts, etc.)
7. Worker calls computeMetrics() -> extracts engagement signals
8. Worker calls DeepSeek with structured prompt -> niche, risk, vibe, tags
9. Worker calls buildUpsert() -> D1 INSERT OR REPLACE with 35 bound params
10. Desktop App clicks Refresh -> GET /talent -> renders updated Talent Vault
```

---

## Security Model

- **No server-side key storage:** API keys are encrypted Cloudflare secrets or per-request headers, never in code or `.env`
- **BYOK:** each user supplies their own Apify and DeepSeek keys; XIFTY has zero access to your quota
- **Private D1 vault:** your talent data lives in your own Cloudflare account, not on a shared SaaS database
- **CSP:** Tauri app restricts `connect-src` to `*.workers.dev`, `*.apify.com`, and `api.deepseek.com`
- **Rust backend:** Tauri's Rust layer provides memory safety guarantees not possible with Electron/Node

---

## API Endpoints (v2)

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Health check |
| `POST` | `/scout` | Single profile: scrape + AI + upsert |
| `POST` | `/scout-batch` | Multi-profile batch in one Apify run |
| `GET` | `/talent` | All creators (`?platform=` `?niche=` filters) |
| `GET` | `/talent/:id` | Single creator by ID |
| `PATCH` | `/talent/:id/tags` | Update user tags only |

---

## D1 Schema Highlights (v2, 30+ columns)

Full schema: [`server/schema.sql`](../server/schema.sql)

Key additions over v1:

- `full_name`, `bio`, `profile_pic_url`, `external_url`
- `is_verified`, `is_private`, `is_business`, `business_category`
- `following`, `follower_ratio`, `igtv_count`
- `total_likes`, `total_comments`, `total_saves`, `comments_likes_ratio`
- `total_video_views`, `avg_views_per_video`, `peak_video_views`, `peak_post_likes`
- `posts_per_week`, `avg_engagement`
- `audience_vibe`, `brand_affinity`, `fake_follower_risk` (DeepSeek)
- `user_tags` (manual, preserved on re-scout)
- `scouted_by`, `created_at`, `updated_at`
