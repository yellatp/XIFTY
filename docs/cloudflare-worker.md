# Cloudflare Worker and D1 Database Setup

The Cloudflare Worker is the brain of XIFTY. It receives scout requests from the Chrome extension, triggers Apify scrapers, runs DeepSeek AI analysis, and stores results in your private D1 database.

---

## Prerequisites

- A [Cloudflare account](https://dash.cloudflare.com/sign-up) (free tier works)
- Node.js 18+ installed
- `wrangler` CLI (installed automatically via `npm install` in the `server/` folder)

---

## Step 1: Create the D1 Database

```bash
cd server
npm install
npx wrangler login          # opens browser to authenticate
npx wrangler d1 create xifty-db
```

Copy the `database_id` from the output. Open `server/wrangler.toml` and paste it:

```toml
[[d1_databases]]
binding = "DB"
database_name = "xifty-db"
database_id = "YOUR_DATABASE_ID_HERE"
```

---

## Step 2: Initialize the Schema

The v2 schema has 30+ columns including full Apify output fields and AI analysis results.

```bash
# Apply to remote (production) database
npx wrangler d1 execute xifty-db --file=schema.sql --remote

# Or reset from scratch (drops and recreates the table)
npm run db:reset
```

---

## Step 3: Set API Key Secrets

Store your Apify and DeepSeek keys as encrypted Cloudflare Worker secrets:

```bash
npx wrangler secret put APIFY_API_KEY
# Paste your Apify Personal API Token when prompted

npx wrangler secret put DEEPSEEK_API_KEY
# Paste your DeepSeek API key when prompted
```

These secrets are encrypted at rest on Cloudflare and injected into the worker at runtime. They are never committed to your repository.

> For local development, create `server/.dev.vars` (gitignored):
>
> ```
> APIFY_API_KEY=your_key_here
> DEEPSEEK_API_KEY=your_key_here
> ```

---

## Step 4: Deploy to Production

```bash
npm run deploy
# or: npx wrangler deploy
```

Wrangler outputs your live worker URL, for example:

```
https://xifty-brain.your-subdomain.workers.dev
```

Save this URL. You will need it in the Chrome extension and Desktop App settings.

---

## Step 5: Verify the Deployment

```bash
# Health check
curl https://your-worker-url.workers.dev/

# Scout a test profile
curl -X POST https://your-worker-url.workers.dev/scout \
  -H "Content-Type: application/json" \
  -d '{"platform":"instagram","handle":"nasa"}'

# Retrieve all talent
curl https://your-worker-url.workers.dev/talent
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Health check |
| `POST` | `/scout` | Scout a single profile |
| `POST` | `/scout-batch` | Scout multiple profiles in one Apify run |
| `GET` | `/talent` | Get all scouted creators |
| `GET` | `/talent/:id` | Get a specific creator by ID |
| `PATCH` | `/talent/:id/tags` | Update user tags without re-scouting |

### POST /scout: Request Body

```json
{
  "platform": "instagram",
  "handle": "nasa",
  "user_tags": "space, science",
  "scouted_by": "Chrome Extension"
}
```

### POST /scout-batch: Request Body

```json
{
  "profiles": [
    { "handle": "nasa", "platform": "instagram" },
    { "handle": "natgeo", "platform": "instagram" }
  ],
  "scouted_by": "CSV Import"
}
```

---

## Local Development

```bash
cd server
npm run dev
# Worker starts at http://localhost:8787
```

Set your Desktop App and Extension to use `http://localhost:8787` during local development.

---

## D1 Schema (v2)

The talent table has 30+ columns. Key fields:

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | TEXT PK | `platform-handle` (e.g., `instagram-nasa`) |
| `platform` | TEXT | `instagram`, `x`, `facebook` |
| `handle` | TEXT | Username without @ |
| `followers` | INTEGER | Follower count |
| `avg_engagement` | REAL | Median engagement rate across recent posts |
| `fake_follower_risk` | TEXT | `Low`, `Medium`, `High` (from DeepSeek) |
| `niche` | TEXT | AI-classified niche description |
| `audience_vibe` | TEXT | AI audience description |
| `brand_affinity` | TEXT | AI-suggested brand matches |
| `top_tags` | TEXT | AI-extracted hashtag themes |
| `user_tags` | TEXT | Manual tags, preserved on re-scout |
| `sentiment_score` | REAL | -1.0 (negative) to +1.0 (positive) |
| `scouted_by` | TEXT | Extension, batch, or import identifier |
| `created_at` | DATETIME | First scouted timestamp |
| `updated_at` | DATETIME | Last updated timestamp |

Full schema: [`server/schema.sql`](../server/schema.sql)
