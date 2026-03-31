# 🛠️ XIFTY Technical Documentation

XIFTY is built on a **Low-RAM, High-Performance** stack using Rust (Desktop) and TypeScript (Edge). This document outlines the developer setup and security protocols.

---

## 🏛️ Technology Stack

- **Edge Layer**: Cloudflare Workers (Hono.js) + D1 SQL.
- **Capture Layer**: Chrome extension (Manifest V3 + React).
- **Control Layer**: Tauri v2 (Rust + React + Tailwind).
- **AI Intelligence**: Gemini 1.5 Flash (Sentiment/Reasoning).

---

## 🛡️ Bring Your Own Key (BYOK) Security

XIFTY uses a unique approach to key management:

- **Client Side (Tauri)**: User-provided API keys (Apify, Gemini) are stored in an encrypted local vault (`tauri-plugin-stronghold`) on their disk.
- **Worker Side**: Keys are passed from the app to the worker as request headers (`X-Apify-Key`).
- **Persistence**: Your keys are **never** hardcoded into your `.env` or permanently stored on Cloudflare.

---

## 🧩 Database Setup (Cloudflare D1)

Execute the following to initialize your "Talent Vault" in the Cloudflare D1 console:

```sql
CREATE TABLE IF NOT EXISTS talent (
  id TEXT PRIMARY KEY,           -- format: platform-handle
  platform TEXT NOT NULL,         -- 'x', 'instagram', 'facebook'
  handle TEXT NOT NULL,
  followers INTEGER,
  avg_engagement REAL,
  sentiment_score REAL,           -- Range: 1.0 to -1.0
  top_tags TEXT,
  scouted_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

### 📦 Development Workflow

#### 1. The Worker (The Brain)
```bash
cd server
npm install
npx wrangler d1 create xifty-db
# Update wrangler.toml with the database_id
npx wrangler d1 execute xifty-db --file=schema.sql --remote
npx wrangler deploy
```

#### 2. The Extension (The Capture)
- Load the `extension/` directory as an **Unpacked Extension** in Chrome.
- Configure your **Worker URL** in the extension popup.

#### 3. The Desktop App (The OS)
```bash
cd app
npm install
npm run tauri dev   # Launch the dev dashboard
npm run tauri build # Generate the .exe production build
```

---

### 🔌 API Endpoints
- `POST /scout`: Receive handle/url, trigger Apify Actor, analyze with Gemini, save to D1.
- `GET /talent`: Fetch all current talent from the D1 database.
