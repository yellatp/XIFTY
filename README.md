# XIFTY Analytics: The Talent OS

**XIFTY** is an edge-native, desktop-first intelligence suite for scouting, analyzing, and managing social media creators at scale. It runs on a **Bring Your Own Key (BYOK)** model. Your data lives in your private Cloudflare D1 vault, not on anyone else's servers.

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-indigo)](./CHANGELOG.md)
[![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)](./docs/desktop-app.md)
[![Stack](https://img.shields.io/badge/stack-Tauri_·_Cloudflare_·_Apify_·_DeepSeek-purple)](#architecture)

---

## What is XIFTY?

Modern talent scouting is manual and expensive. Agencies spend hours "vibe-checking" creator profiles and copying data into spreadsheets. XIFTY turns that into a one-click workflow:

> Browse a creator's Instagram, X, or Facebook profile, click Scout, and get a full AI-analyzed report in your private dashboard in under 30 seconds.

| Feature | Legacy Tools (e.g., Modash) | XIFTY Analytics |
| :--- | :--- | :--- |
| Pricing model | SaaS subscription (high cost) | **BYOK, zero platform fees** |
| Scouting method | Search within their database | **Scout directly from the social feed** |
| Data ownership | Stored on their servers | **Your private Cloudflare D1 vault** |
| Interface | Web-based (slow) | **Native desktop app (.exe / .msi)** |
| AI intelligence | Generic engagement metrics | **DeepSeek: niche, audience vibe, brand affinity, fake follower risk** |
| Import | Manual CSV upload | **One-click CSV import + auto-scout** |

---

## Architecture

```text
Chrome Extension  ──── scout click ────▶  Cloudflare Worker (Hono.js)
                                               │
                                    ┌──────────┴──────────┐
                                    ▼                      ▼
                              Apify Scraper           DeepSeek AI
                            (raw profile data)     (niche · risk · vibe)
                                    │                      │
                                    └──────────┬───────────┘
                                               ▼
                                    Cloudflare D1 Vault
                                               │
                                    ┌──────────┘
                                    ▼
                           Tauri Desktop App
                     (Talent Vault · CSV Import · Export)
```

**Stack:** Tauri v2 (Rust + React) · Cloudflare Workers (Hono.js) · D1 SQLite · Apify · DeepSeek API · Chrome MV3 Extension

---

## Download

> Windows installer. Requires the Cloudflare Worker to be deployed first (see [Setup Guide](#setup-guide)).

| File | Description |
| :--- | :--- |
| `XIFTY_Analytics_1.0.0_x64-setup.exe` | NSIS installer (recommended) |
| `XIFTY_Analytics_1.0.0_x64_en-US.msi` | MSI installer (enterprise / silent install) |

After running `npm run tauri:build`, both files are in:

```text
app\src-tauri\target\release\bundle\nsis\XIFTY_Analytics_1.0.0_x64-setup.exe
app\src-tauri\target\release\bundle\msi\XIFTY_Analytics_1.0.0_x64_en-US.msi
```

See [docs/desktop-app.md](./docs/desktop-app.md) for full build instructions.

---

## Setup Guide

XIFTY has three components. Set them up in this order:

### Step 1: Cloudflare Worker and D1 Database

The brain that stores all your talent data on the edge.

[docs/cloudflare-worker.md](./docs/cloudflare-worker.md)

### Step 2: API Keys (Apify and DeepSeek)

The scrapers and AI that power the analysis.

[docs/apify-deepseek.md](./docs/apify-deepseek.md)

### Step 3: Chrome Extension

The scout sidebar injected into Instagram, X, and Facebook profile pages.

[docs/extension-setup.md](./docs/extension-setup.md)

### Step 4: Desktop App

The Talent Vault dashboard for viewing, filtering, exporting, and importing creators.

[docs/desktop-app.md](./docs/desktop-app.md)

### Running Everything Locally (Dev Mode)

[docs/local-dev.md](./docs/local-dev.md)

### Architecture and Tech Stack

Full system design, data flow, and security model.

[docs/architecture.md](./docs/architecture.md)

---

## Features

### Chrome Extension

- Auto-detects Instagram, X, and Facebook profile pages via URL polling
- Glassmorphic slide-in sidebar with Instagram gradient pull-tab
- Queue multiple profiles for batch scouting
- Add personal tags before queuing
- Works with a deployed Cloudflare Worker URL (no local server needed)

### Cloudflare Worker

- `POST /scout`: single profile, Apify scrape + DeepSeek AI + D1 upsert
- `POST /scout-batch`: batch profiles in one Apify run
- `GET /talent`: full vault retrieval with optional `?platform=` and `?niche=` filters
- `PATCH /talent/:id/tags`: update user tags without re-scouting
- BYOK: Apify and DeepSeek keys passed per-request, never stored on the worker

### Desktop App (Tauri v2)

- Sortable, filterable Talent Vault table (followers, engagement, risk, niche)
- Profile detail drawer with 30+ data points
- Stats bar: total reach, avg ER%, total video views, low-risk count
- CSV Import: drop any spreadsheet, auto-detect handle column, batch scout
- Export to CSV (30 columns) or styled dark-mode HTML report
- Settings: worker URL configuration with live connectivity test

### AI Intelligence (per profile)

- Niche classification
- Audience vibe description
- Brand affinity suggestions
- Fake follower risk: Low / Medium / High
- Sentiment score (-1.0 to +1.0)
- Engagement rate, comments-to-likes ratio, peak post performance

---

## Project Structure

```text
XIFTY/
├── app/                    # Tauri desktop app (React + TypeScript)
│   ├── src/                # Dashboard, Settings, TalentDrawer, ImportModal
│   └── src-tauri/          # Rust backend and build config
├── extension/              # Chrome MV3 extension
│   ├── src/                # content.tsx (sidebar), popup.tsx, Logo.tsx
│   └── dist/               # compiled; load this in Chrome
├── server/                 # Cloudflare Worker (Hono.js)
│   ├── src/index.ts        # all API routes and D1 logic
│   └── schema.sql          # D1 table schema (v2, 30+ columns)
├── docs/                   # detailed setup guides
└── assets/                 # shared logo and icons
```

---

## Developer

**Pavan Yellathakota**
Data Scientist · Part-time SWE · Ghost (Screen) Writer

- LinkedIn: [yellatp](https://linkedin.com/in/yellatp)
- GitHub: [yellatp](https://github.com/yellatp)
- Email: [pavan.yellathakota.ds@gmail.com](mailto:pavan.yellathakota.ds@gmail.com)
- Portfolio: [pye.pages.dev](https://pye.pages.dev)

---

## License

Licensed under the **Apache License 2.0**. See [LICENSE](./LICENSE) for details.
