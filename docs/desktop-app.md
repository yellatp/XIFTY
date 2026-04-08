# Desktop App: Installation and Usage

The XIFTY Desktop App is the Talent Vault. It is a native Windows application built with Tauri v2 (Rust + React) for viewing, filtering, analyzing, and exporting your scouted creators.

---

## System Requirements

- Windows 10 or Windows 11 (x64)
- [Microsoft Visual C++ Redistributable](https://aka.ms/vs/17/release/vc_redist.x64.exe) (usually already installed)
- A deployed XIFTY Cloudflare Worker (see [cloudflare-worker.md](./cloudflare-worker.md))

---

## Download the Installer

After running `npm run tauri:build`, the installer files are generated at these exact paths:

```text
app\src-tauri\target\release\bundle\nsis\XIFTY_Analytics_1.0.0_x64-setup.exe
app\src-tauri\target\release\bundle\msi\XIFTY_Analytics_1.0.0_x64_en-US.msi
```

| File | Description |
| :--- | :--- |
| `XIFTY_Analytics_1.0.0_x64-setup.exe` | NSIS installer. Recommended for personal use. Double-click to install. |
| `XIFTY_Analytics_1.0.0_x64_en-US.msi` | MSI installer. Suitable for silent or enterprise deployment. |

### NSIS Installer

Double-click `XIFTY_Analytics_1.0.0_x64-setup.exe` and follow the prompts.

Default install location: `C:\Program Files\XIFTY Analytics\`

### MSI Silent Install

```powershell
msiexec /i XIFTY_Analytics_1.0.0_x64_en-US.msi /quiet
```

---

## First-Time Setup

1. Launch **XIFTY Analytics** from the Start Menu or desktop shortcut
2. A setup wizard appears automatically to guide you through loading the Chrome Extension (one-time step)
3. After completing the extension setup, go to **Settings** (gear icon in the sidebar)
4. Enter your **Worker URL** (e.g., `https://xifty-brain.your-subdomain.workers.dev`)
5. Click **Test Connection** to verify it responds
6. Click **Save**

The Talent Vault is now ready. Scout profiles via the Chrome Extension and they appear here after clicking **Refresh**.

---

## Talent Vault

The main dashboard showing all scouted creators.

### Columns

| Column | Description |
| :--- | :--- |
| Creator | Profile picture, handle, full name, platform badge |
| Niche | AI-classified content niche |
| Tags | User-assigned tags |
| Followers | Total follower count |
| Avg ER | Median engagement rate across recent posts |
| Video Views | Total video view count |
| Posts/wk | Average posting frequency |
| Risk | Fake follower risk (Low / Medium / High) |

### Filtering and Sorting

- **Search:** filters by handle, full name, niche, and tags simultaneously
- **Platform:** filter by Instagram, X, or Facebook
- **Risk:** filter by fake follower risk level
- **Sort:** click any column header to sort ascending or descending

### Profile Detail Drawer

Click any row to open the full profile detail drawer, which shows:

- Avatar, verification/business/private badges
- Risk badge with sentiment bar
- Audience stats (followers, following, follower ratio)
- Engagement metrics (avg ER, total likes/comments, peak post performance)
- Video metrics (total views, avg views per video, peak video views)
- Content signals (posts/week, total posts, IGTV count)
- AI Intelligence (niche, audience vibe, brand affinity, top tags, fake follower risk)
- User tags and provenance (scouted by, scouted date)

---

## Importing Creator Leads from CSV

You can bulk-import a list of creator handles from any CSV or spreadsheet:

1. Click the **Import** button (indigo, top-right of the dashboard)
2. Drop or browse to your CSV file
3. XIFTY auto-detects the handle column (looks for columns named `handle`, `username`, `creator`, `profile`, etc.)
4. Use the column mapper to confirm which column has handles and which has the platform
5. Review the preview table and remove any rows you do not want
6. Click **Scout N Creators**. XIFTY sends them to your Worker in batches of 10.
7. A progress bar shows scouting status in real time
8. On completion, the Talent Vault refreshes automatically

### Supported CSV Formats

Any of these formats work:

```csv
# Simple single-column list
handle
natgeo
nasa
humansofny
```

```csv
# With platform column
handle,platform
natgeo,instagram
elonmusk,x
meta,facebook
```

You can also re-import a previous XIFTY CSV export. XIFTY auto-detects the handle column.

---

## Exporting

### CSV Export

Click **CSV** in the header to download the current filtered view as a CSV file with 30 columns, suitable for spreadsheet analysis or client sharing.

### HTML Report

Click **Report** in the header to download a styled, dark-mode HTML report. It is a self-contained file with no external dependencies, shareable without an internet connection.

---

## Building from Source

If you want to compile the app yourself:

### Prerequisites

1. Install [Rust](https://rustup.rs/). Run the installer and restart your terminal.
2. Install [Node.js 18+](https://nodejs.org/)
3. Verify installation:

   ```bash
   cargo --version
   node --version
   ```

### Build Command

```bash
cd app
npm install
npm run tauri:build
```

Build output location:

```text
app\src-tauri\target\release\bundle\nsis\XIFTY_Analytics_1.0.0_x64-setup.exe
app\src-tauri\target\release\bundle\msi\XIFTY_Analytics_1.0.0_x64_en-US.msi
```

The first build takes 5-15 minutes while Rust compiles all dependencies. Subsequent builds are much faster due to caching.

### Dev Mode

```bash
cd app
npm run tauri dev
# Opens the app window with hot-reload enabled
```

---

## Why Tauri Instead of Electron?

| | Electron | Tauri |
| :--- | :--- | :--- |
| RAM usage | 300-600 MB | 30-80 MB |
| Installer size | ~120 MB | ~5-10 MB |
| Backend | Node.js | Rust (native) |
| Security | Node sandbox | Rust memory safety |
