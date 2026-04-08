# Running XIFTY Locally (Dev Mode)

This guide starts the full XIFTY stack on your local machine. Use this for development and testing before deploying to production.

---

## Prerequisites

- Node.js 18+
- Rust and Cargo from [rustup.rs](https://rustup.rs/), required for the Tauri desktop app
- A Cloudflare account with a D1 database created (see [cloudflare-worker.md](./cloudflare-worker.md))
- Apify and DeepSeek API keys (see [apify-deepseek.md](./apify-deepseek.md))

---

## Step 1: Configure the Worker

Open `server/wrangler.toml` and update `database_id` with your D1 database ID:

```toml
[[d1_databases]]
binding = "DB"
database_name = "xifty-db"
database_id = "YOUR_D1_DATABASE_ID"
```

Create `server/.dev.vars` for local secrets (this file is gitignored):

```
APIFY_API_KEY=apify_api_xxxxxxxxxxxxxxxxxxxx
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx
```

---

## Step 2: Start the Worker

Open a terminal and run:

```bash
cd server
npm install
npm run dev
# Worker starts at http://localhost:8787
```

Leave this terminal running.

---

## Step 3: Build and Load the Extension

Open a second terminal:

```bash
cd extension
npm install
npm run build
```

Then in Chrome:

1. Go to `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** and select `extension/dist/`
4. Click the XIFTY icon in the toolbar
5. Set Worker URL to `http://localhost:8787`
6. Click **Save**

---

## Step 4: Start the Desktop App

Open a third terminal:

```bash
cd app
npm install
npm run tauri dev
```

The app opens a window. On first launch, the extension setup wizard appears. Dismiss it (you already loaded the extension above). Then go to **Settings**, set Worker URL to `http://localhost:8787`, and click **Test Connection**.

---

## End-to-End Test

1. In Chrome, go to `instagram.com/nasa/`
2. The XIFTY sidebar slides open automatically
3. Click **Execute Batch**
4. Switch to the Desktop App and go to **Talent Vault**
5. Click **Refresh** to see the NASA profile with AI analysis

---

## Useful Scripts

| Command | Location | Description |
| :--- | :--- | :--- |
| `npm run dev` | `server/` | Start local Worker at port 8787 |
| `npm run deploy` | `server/` | Deploy Worker to Cloudflare production |
| `npm run db:reset` | `server/` | Drop and recreate D1 table (destructive) |
| `node test-run.js` | `server/` | Run 5-test suite against the deployed worker |
| `npm run build` | `extension/` | Compile extension to `dist/` |
| `npm run tauri dev` | `app/` | Launch desktop app with hot-reload |
| `npm run tauri:build` | `app/` | Build production MSI and NSIS installers |
