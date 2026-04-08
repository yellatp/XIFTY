# Chrome Extension Setup

The XIFTY Chrome Extension injects a glassmorphic sidebar into Instagram, X (Twitter), and Facebook profile pages. When you visit a creator's profile, the sidebar slides open automatically, letting you queue and scout profiles with one click.

---

## Prerequisites

- Google Chrome or Brave Browser
- XIFTY Cloudflare Worker deployed and running (see [cloudflare-worker.md](./cloudflare-worker.md))
- Node.js 18+ (for building from source only)

---

## Option A: Use the Desktop App Setup Wizard (Recommended)

When you first open the XIFTY Desktop App, a setup wizard appears automatically. It:

1. Opens the Extension folder in Windows Explorer for you
2. Guides you to `chrome://extensions/` to load the unpacked extension
3. Saves the "done" state so you never see the wizard again

Run `scripts\setup-extension-shortcut.bat` to also create a Desktop shortcut to the Extension folder for quick access.

---

## Option B: Load from Pre-Built `dist/`

If you have the `extension/dist/` folder (either from source build or the Desktop App installation):

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `extension/dist/` folder
5. Pin the XIFTY extension to your toolbar

The extension files are bundled inside the installed Desktop App at:

```text
C:\Users\<YourName>\AppData\Local\com.xifty.analytics\extension\
```

---

## Option C: Build from Source

```bash
cd extension
npm install
npm run build
```

The compiled output is written to `extension/dist/`. Then follow Option B steps.

---

## Configuration

1. Click the XIFTY icon in your Chrome toolbar to open the popup
2. In the **Worker URL** field, paste your Cloudflare Worker URL:
   - Production: `https://your-worker.workers.dev`
   - Local dev: `http://localhost:8787`
3. Click **Save**

---

## How It Works

### Sidebar Auto-Trigger

When you navigate to a supported profile page, the sidebar automatically slides in from the right edge of the screen. Supported URL patterns:

| Platform | Pattern |
| :--- | :--- |
| Instagram | `instagram.com/[username]/` |
| X (Twitter) | `x.com/[username]` (not `/home`, `/explore`, etc.) |
| Facebook | `facebook.com/[username]` |

The extension polls `window.location.href` every 600ms to detect SPA navigation. No page reload is needed.

### Scouting a Profile

1. Navigate to any creator's Instagram/X/Facebook profile
2. The XIFTY sidebar slides open automatically
3. Optionally add personal tags in the tags field (comma-separated)
4. Click **Queue Profile** to add to the batch queue
5. Click **Execute Batch** to scout all queued profiles

The extension sends a `POST /scout-batch` request to your Worker, which runs Apify and DeepSeek and stores results in D1.

### Shadow DOM Isolation

The sidebar uses Shadow DOM for CSS isolation. XIFTY's Tailwind styles are completely sandboxed and do not affect or conflict with the host page's styles.

---

## Permissions

| Permission | Reason |
| :--- | :--- |
| `storage` | Save Worker URL preference |
| `activeTab` | Read current tab URL to detect profile pages |
| `scripting` | Inject the sidebar content script |
| Host permissions for Instagram, X, Facebook | Inject sidebar into profile pages |

---

## Publishing to Chrome Web Store

To distribute the extension to other users (not just yourself):

1. Build and zip the extension:

   ```bash
   cd extension
   npm run build
   cd dist && zip -r ../xifty-extension.zip .
   ```

2. Go to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Pay the one-time $5 developer registration fee
4. Upload `xifty-extension.zip` and submit for review

---

## Troubleshooting

### Sidebar does not appear on a profile page

- Reload the page after loading the extension for the first time
- Confirm the URL matches the supported patterns (e.g., `instagram.com/nasa/` not `instagram.com/explore/`)

### "Worker URL not set" error

- Click the XIFTY toolbar icon and enter your Worker URL in the popup

### Extension crashes on load

- Check `chrome://extensions/` for error details
- Rebuild from source with `npm run build` in `extension/`

### Scout fails with network error

- Confirm your Cloudflare Worker is deployed and accessible
- The worker allows requests from `chrome-extension://*` by default
