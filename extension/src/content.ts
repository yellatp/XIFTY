/**
 * Copyright 2026 Pavan Yellathakota
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * XIFTY Scout: The Capture Engine (Content Script)
 */

const PLATFORMS = {
  X: {
    match: /x\.com|twitter\.com/,
    selector: '[data-testid="UserProfileHeader_Items"]',
    getHandle: () => window.location.pathname.split('/')[1],
  },
  INSTAGRAM: {
    match: /instagram\.com/,
    selector: 'header section',
    getHandle: () => window.location.pathname.split('/')[1],
  },
  FACEBOOK: {
    match: /facebook\.com/,
    selector: '[aria-label="Action buttons"]',
    getHandle: () => window.location.pathname.split('/')[1] || 'Facebook Profile',
  }
};

function getActivePlatform() {
  const url = window.location.href;
  if (PLATFORMS.X.match.test(url)) return PLATFORMS.X;
  if (PLATFORMS.INSTAGRAM.match.test(url)) return PLATFORMS.INSTAGRAM;
  if (PLATFORMS.FACEBOOK.match.test(url)) return PLATFORMS.FACEBOOK;
  return null;
}

async function scoutProfile(platform: any, handle: string) {
  console.log(`[XIFTY] Scouting ${handle} on ${platform}...`);
  
  // 1. Get Worker URL from storage
  const { workerUrl } = await chrome.storage.local.get('workerUrl');
  if (!workerUrl) {
    alert('Please set your Cloudflare Worker URL in the XIFTY extension settings.');
    return;
  }

  // 2. Send to Worker
  try {
    const response = await fetch(`${workerUrl}/scout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform,
        handle,
        url: window.location.href,
        scouted_by: 'Chrome Extension'
      })
    });
    
    if (response.ok) {
      alert(`Successfully scouted ${handle} to XIFTY! 🌌`);
    } else {
      alert('Error scouting profile. Check your Worker URL or API keys.');
    }
  } catch (err) {
    console.error('[XIFTY] Error:', err);
    alert('Connection failed. Is your Worker URL correct?');
  }
}

function injectButton() {
  const platform = getActivePlatform();
  if (!platform) return;

  const target = document.querySelector(platform.selector);
  if (target && !document.getElementById('xifty-scout-btn')) {
    const btn = document.createElement('button');
    btn.id = 'xifty-scout-btn';
    btn.innerText = '✨ Scout to XIFTY';
    
    // Sleek "Modash" inspired styling
    Object.assign(btn.style, {
      background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
      color: 'white',
      border: 'none',
      padding: '8px 16px',
      borderRadius: '20px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer',
      marginLeft: '10px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
      transition: 'transform 0.2s',
      zIndex: '10000'
    });

    btn.onmouseover = () => btn.style.transform = 'scale(1.05)';
    btn.onmouseout = () => btn.style.transform = 'scale(1)';
    
    btn.onclick = () => {
      const handle = platform.getHandle();
      scoutProfile(platform === PLATFORMS.X ? 'x' : platform === PLATFORMS.INSTAGRAM ? 'instagram' : 'facebook', handle);
    };

    target.appendChild(btn);
  }
}

// 1. Initial injection
injectButton();

// 2. MutationObserver for SPA navigation (X, IG, FB)
const observer = new MutationObserver(() => {
  injectButton();
});

observer.observe(document.body, { childList: true, subtree: true });
