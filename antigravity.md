# 🌌 Antigravity: XIFTY Context

This file serves as a memory bridge for **Antigravity** (and other AI agents) to understand the technical nuances, current status, and strategic goals of the **XIFTY Analytics** project.

---

### 🚀 Vision: The Talent OS
**XIFTY** (X-I-G-F-T-Y) is an edge-native, premium dashboard suite built on a "Bring Your Own Key" (BYOK) paradigm. The goal is to eliminate the manual overhead of creator scouting for talent agencies.

---

### 🧩 Current status: Alpha (V.0.1)
- **Server**: Hono.js on Cloudflare Workers. Integrates `apify-client` (browser-bundled) with `nodejs_compat`.
- **Extension**: Manifest V3. Uses `MutationObserver` on `document.body` for SPA-friendly injection.
- **Desktop**: Tauri v2. Initial boilerplate with `tauri-plugin-stronghold` (Rust) and React dashboard.

---

### 🛡️ Secret Storage Strategy
- **Worker**: Persistent secrets (e.g., shared keys) are stored via `wrangler secret`.
- **App**: User-specific BYOK keys are stored in the local **Stronghold vault** (Tauri).
- **Communication**: Keys are passed as custom headers (`X-Apify-Key`, etc.) from the App to the Worker for high-trust, low-latency processing.

---

### 🗺️ Project Roadmap
- [ ] Finalize `apidojo/twitter-scraper-lite` input mapping for X.
- [ ] Implement Gemini sentiment analysis (via Workers AI or external API).
- [ ] Complete the "Talent Vault" table with real-time sync from D1.
- [ ] Enable CSV/PDF report generation from the Desktop dashboard.

---

### 🔧 Architecture Map
- `server/`: Edge-native Brain (Hono/D1).
- `extension/`: Scouting Capture (Content Scripts/SPA).
- `app/`: Desktop Dashboard (Tauri/Rust).

---

### ⚠️ Technical Gotchas
- **Platform Selectors**: Platforms (X, IG, FB) use unstable, obfuscated selectors. Always look for stable `aria-label` or `data-testid`.
- **Worker Limits**: Cloudflare D1 has a 100k daily read/write limit on free tiers. Cache results for handles scouted within the last 24 hours.
- **BYOK Logic**: Headers take precedence over Worker-level secrets.
