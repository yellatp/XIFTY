import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { ListPlus, Send } from 'lucide-react';
import { LogoIcon } from './Logo';
import './index.css';

const IGNORED_IG = ['p', 'reel', 'reels', 'explore', 'stories', 'direct', 'home', 'tv', 'accounts'];
const IGNORED_X  = ['home', 'explore', 'messages', 'i', 'notifications', 'settings'];
const IGNORED_FB = ['watch', 'groups', 'marketplace', 'gaming', 'pages', 'events'];

const getPlatformDetails = (url: string) => {
  try {
    const { hostname, pathname } = new URL(url);
    const parts = pathname.split('/').filter(Boolean);
    if (!parts.length) return null;
    if (hostname.includes('instagram.com') && !IGNORED_IG.includes(parts[0]))
      return { platform: 'instagram', handle: parts[0] };
    if ((hostname.includes('x.com') || hostname.includes('twitter.com')) && !IGNORED_X.includes(parts[0]))
      return { platform: 'x', handle: parts[0] };
    if (hostname.includes('facebook.com') && !IGNORED_FB.includes(parts[0]))
      return { platform: 'facebook', handle: parts[0] };
  } catch (_) {}
  return null;
};

const Sidebar = () => {
  const [isOpen,   setIsOpen]   = useState(false);
  // displayHandle/Platform persist during the slide-out so content
  // doesn't vanish mid-animation
  const [displayHandle,   setDisplayHandle]   = useState<string | null>(null);
  const [displayPlatform, setDisplayPlatform] = useState<string | null>(null);
  const [currentUrl,  setCurrentUrl]  = useState(window.location.href);
  const [queue,   setQueue]   = useState<{ platform: string; handle: string; url: string }[]>([]);
  const [workerUrl, setWorkerUrl] = useState('');
  const [status,   setStatus]   = useState('');
  const [userTags, setUserTags] = useState('');
  const slideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── SPA URL watcher ───────────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      if (window.location.href !== currentUrl) setCurrentUrl(window.location.href);
    }, 600);
    return () => clearInterval(id);
  }, [currentUrl]);

  // ── Auto-slide logic ──────────────────────────────────────────────────────────
  // Mount order:
  //   1. Component renders: isOpen=false → container is translate-x-full (off-screen)
  //   2. Effect fires: content is set immediately (visible in DOM but off-screen)
  //   3. 50 ms tick → setIsOpen(true) → CSS transition fires → slides in smoothly
  useEffect(() => {
    if (slideTimer.current) clearTimeout(slideTimer.current);
    const details = getPlatformDetails(currentUrl);

    if (details) {
      setDisplayHandle(details.handle);
      setDisplayPlatform(details.platform);
      slideTimer.current = setTimeout(() => setIsOpen(true), 50);
    } else {
      setIsOpen(false);
      // Clear display content only AFTER the 500 ms slide-out finishes
      slideTimer.current = setTimeout(() => {
        setDisplayHandle(null);
        setDisplayPlatform(null);
      }, 520);
    }
    return () => { if (slideTimer.current) clearTimeout(slideTimer.current); };
  }, [currentUrl]);

  // ── Chrome storage – real-time cross-tab sync ─────────────────────────────────
  useEffect(() => {
    chrome.storage.local.get(['queue', 'workerUrl'], (res) => {
      if (res.queue)     setQueue(res.queue);
      if (res.workerUrl) setWorkerUrl(res.workerUrl);
    });
    const sync = (changes: { [k: string]: chrome.storage.StorageChange }) => {
      if (changes.queue)     setQueue(changes.queue.newValue      ?? []);
      if (changes.workerUrl) setWorkerUrl(changes.workerUrl.newValue ?? '');
    };
    chrome.storage.onChanged.addListener(sync);
    return () => chrome.storage.onChanged.removeListener(sync);
  }, []);

  const isQueued = !!(displayHandle && displayPlatform &&
    queue.some(q => q.handle === displayHandle && q.platform === displayPlatform));

  const queueProfile = () => {
    if (!displayHandle || !displayPlatform || isQueued) return;
    const next = [...queue, {
      platform: displayPlatform,
      handle: displayHandle,
      url: currentUrl,
      user_tags: userTags.trim(),
    }];
    chrome.storage.local.set({ queue: next }, () => {
      setStatus(`Added @${displayHandle}! ✅`);
      setUserTags('');
      setTimeout(() => setStatus(''), 2000);
    });
  };

  const executeBatch = async () => {
    if (!workerUrl)        return setStatus('❌ Set Worker URL in Popup first');
    if (!queue.length)     return setStatus('⚠️ Queue is empty');
    setStatus(`Uploading ${queue.length} profiles… ⏳`);
    let remaining = [...queue];
    try {
      while (remaining.length) {
        const chunk = remaining.slice(0, 25);
        const res = await fetch(`${workerUrl}/scout-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profiles: chunk, scouted_by: 'XIFTY Flow UI' }),
        });
        if (!res.ok) { setStatus('❌ Cloudflare rejected'); break; }
        remaining = remaining.slice(25);
        chrome.storage.local.set({ queue: remaining });
      }
      if (!remaining.length) setStatus('Batch uploaded ✅');
    } catch { setStatus('❌ Network error'); }
    setTimeout(() => setStatus(''), 3000);
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  // The container is ALWAYS mounted.
  //   Hidden : translate-x-full  (100% of element width → fully off-screen right)
  //   Visible: translate-x-0
  // -translate-y-1/2 + top-1/2 keeps it vertically centered on the right edge.
  // Tailwind composes translateX and translateY via CSS vars so both coexist.
  return (
    <div
      className={[
        'fixed top-1/2 right-0 z-[2147483647]',
        'flex font-sans',
        '-translate-y-1/2',
        'transition-transform duration-500 ease-in-out',
        isOpen ? 'translate-x-0' : 'translate-x-full',
      ].join(' ')}
    >
      {/* ── Pull-tab ── */}
      <button
        type="button"
        onClick={() => setIsOpen(v => !v)}
        className={[
          'flex items-center justify-center',
          'px-1.5 py-5',
          'rounded-l-2xl',
          'border border-r-0 border-white/20',
          // Instagram brand gradient: Royal Blue → Purple → Dark Pink → Bright Red
          'bg-[linear-gradient(to_bottom,#405DE6,#833AB4,#C13584,#FD1D1D)]',
          'shadow-[-4px_0_20px_rgba(193,53,132,0.55)]',
          'hover:brightness-110 transition-[filter]',
        ].join(' ')}
      >
        <span className="-rotate-90 tracking-[0.22em] font-black text-[9px] uppercase text-white select-none whitespace-nowrap drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
          XIFTY
        </span>
      </button>

      {/* ── Panel ── */}
      <div
        className={[
          'w-72 flex flex-col gap-3.5 p-5',
          'bg-slate-950/75 backdrop-blur-2xl',
          'border-l border-y border-white/10',
          'shadow-[0_8px_64px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.06)]',
          'rounded-bl-2xl',
          'text-white',
        ].join(' ')}
      >
        {/* Profile section */}
        {displayHandle ? (
          <>
            {/* Header */}
            <div className="flex items-center gap-2.5">
              <LogoIcon size={34} />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-white/60 font-bold leading-none mb-1">
                  {displayPlatform}
                </p>
                <h2 className="font-bold text-base text-white truncate leading-tight">
                  @{displayHandle}
                </h2>
              </div>
            </div>

            {/* Scout tags input */}
            {!isQueued && (
              <input
                type="text"
                value={userTags}
                onChange={(e) => setUserTags(e.target.value)}
                placeholder="Tags: fitness, tier-1, beauty…"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-indigo-500/50 focus:bg-white/8 transition-all"
              />
            )}

            {/* Queue / Staged */}
            {isQueued ? (
              <div className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-emerald-400 text-xs font-bold uppercase tracking-wider shadow-inner">
                <span>✅</span> Staged in Queue
              </div>
            ) : (
              <button
                type="button"
                onClick={queueProfile}
                className="w-full py-2.5 flex items-center justify-center gap-2 rounded-xl text-sm font-bold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all active:scale-95 shadow-sm"
              >
                <ListPlus className="w-4 h-4 text-indigo-400" />
                Queue Profile
              </button>
            )}

            <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </>
        ) : (
          <p className="text-slate-600 text-xs text-center py-1 font-medium">
            Navigate to a profile to queue
          </p>
        )}

        {/* Execute Batch — always present */}
        <button
          type="button"
          onClick={executeBatch}
          disabled={!queue.length}
          className={[
            'w-full py-2.5 rounded-xl text-sm font-bold',
            'flex items-center justify-center gap-2',
            'transition-all duration-300 active:scale-95',
            queue.length
              ? [
                  'bg-gradient-to-r from-indigo-600 to-purple-600',
                  'hover:from-indigo-500 hover:to-purple-500',
                  'text-white',
                  'shadow-[0_0_24px_rgba(99,102,241,0.45)]',
                  'hover:shadow-[0_0_32px_rgba(168,85,247,0.6)]',
                  'border border-indigo-500/40',
                ].join(' ')
              : 'bg-white/3 text-slate-600 cursor-not-allowed border border-white/5 border-dashed',
          ].join(' ')}
        >
          <Send className={`w-4 h-4 ${queue.length ? 'animate-pulse' : ''}`} />
          Execute Bag ({queue.length})
        </button>

        {status && (
          <div className="text-xs text-center font-semibold text-purple-300 bg-purple-500/10 border border-purple-500/20 rounded-lg px-3 py-2">
            {status}
          </div>
        )}
      </div>
    </div>
  );
};

const mountReact = () => {
  if (document.getElementById('xifty-root')) return;

  // Outer host — zero-size, fixed, no styles leak to/from the page
  const host = document.createElement('div');
  host.id = 'xifty-root';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
  document.body.appendChild(host);

  // Shadow DOM — fully isolates our CSS from Instagram/X/Facebook styles
  const shadow = host.attachShadow({ mode: 'open' });

  // Load content.css into the shadow root instead of injecting it into the page
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = chrome.runtime.getURL('content.css');
  shadow.appendChild(link);

  // React mounts inside the shadow tree
  const mountPoint = document.createElement('div');
  shadow.appendChild(mountPoint);
  createRoot(mountPoint).render(<Sidebar />);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountReact);
} else {
  mountReact();
}
