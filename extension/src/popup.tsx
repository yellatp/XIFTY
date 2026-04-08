import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Settings, Globe, Shield, Save, ListPlus, Send, Edit2, Lock } from 'lucide-react';
import { LogoLockup } from './Logo';
import './index.css';

const Popup = () => {
  const [workerUrl, setWorkerUrl] = useState('');
  const [isLocked, setIsLocked] = useState(true);
  const [status, setStatus] = useState('');
  const [queue, setQueue] = useState<{ platform: string, handle: string, url: string }[]>([]);

  useEffect(() => {
    chrome.storage.local.get(['workerUrl', 'queue'], (result) => {
      if (result.workerUrl) {
        setWorkerUrl(result.workerUrl);
        setIsLocked(true);
      } else {
        setIsLocked(false);
      }
      if (result.queue) setQueue(result.queue);
    });
  }, []);


  const saveSettings = () => {
    chrome.storage.local.set({ workerUrl }, () => {
      setStatus('Credentials Secured! 🔐');
      setIsLocked(true);
      setTimeout(() => setStatus(''), 2000);
    });
  };


  const queueCurrentPage = async () => {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentUrl = tabs[0].url || '';
      
      let platform = 'instagram';
      if (currentUrl.includes('x.com') || currentUrl.includes('twitter.com')) platform = 'x';
      if (currentUrl.includes('facebook.com')) platform = 'facebook';
      
      const urlObj = new URL(currentUrl);
      const handle = urlObj.pathname.split('/')[1];

      if (!handle || handle.length < 2) {
        setStatus('❌ Could not parse handle from URL');
        setTimeout(() => setStatus(''), 2000);
        return;
      }

      // Check for duplicates
      if (queue.some(q => q.handle === handle && q.platform === platform)) {
        setStatus('⚠️ Already in queue!');
        setTimeout(() => setStatus(''), 2000);
        return;
      }

      const newQueue = [...queue, { platform, handle, url: currentUrl }];
      setQueue(newQueue);
      chrome.storage.local.set({ queue: newQueue });
      setStatus(`Added @${handle} to Batch! 📦`);
      setTimeout(() => setStatus(''), 2000);

    } catch (err) {
      setStatus('❌ Connection Error');
      setTimeout(() => setStatus(''), 2000);
    }
  };

  const executeBatch = async () => {
    if (!workerUrl) return setStatus('❌ Save Worker URL first!');
    if (queue.length === 0) return setStatus('⚠️ Queue is empty!');

    setStatus(`Processing Batch (${queue.length})... ⏳`);
    
    // Process chunks of 25 to evade Edge execution limits
    const CHUNK_SIZE = 25;
    let remainingQueue = [...queue];

    try {
      while (remainingQueue.length > 0) {
        const chunk = remainingQueue.slice(0, CHUNK_SIZE);
        
        const res = await fetch(`${workerUrl}/scout-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profiles: chunk, scouted_by: 'Chrome Extension Batch' })
        });

        if (res.ok) {
           remainingQueue = remainingQueue.slice(CHUNK_SIZE);
           setQueue(remainingQueue);
           chrome.storage.local.set({ queue: remainingQueue });
           setStatus(`Batch Chunk Executed! ✅`);
        } else {
           setStatus(`❌ Worker API Failed on Chunk`);
           break; // Stop processing if error
        }
      }
    } catch (err) {
      setStatus('❌ Network/Connection Error');
    }
    setTimeout(() => setStatus(''), 4000);
  };

  const clearQueue = () => {
    setQueue([]);
    chrome.storage.local.set({ queue: [] });
    setStatus('Queue Cleared! 🗑️');
    setTimeout(() => setStatus(''), 2000);
  };


  return (
    <div className="w-80 bg-[#0f172a] text-white p-6 rounded-lg font-sans shadow-2xl border border-indigo-500/20">
      <div className="flex items-center justify-between mb-6">
        <LogoLockup iconSize={30} />
        <button type="button" title="Settings" onClick={() => setIsLocked(false)} className="text-slate-500 hover:text-slate-300 transition-colors">
          <Settings className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-400 flex justify-between items-center">
            <span className="flex items-center gap-2"><Globe className="w-4 h-4" /> Edge Worker URL</span>
            {isLocked && workerUrl && (
               <button onClick={() => setIsLocked(false)} className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 text-[10px]">
                 <Edit2 className="w-3 h-3" /> Edit
               </button>
            )}
          </label>
          <div className="relative">
             <input
               type={isLocked ? "password" : "text"}
               value={workerUrl}
               disabled={isLocked}
               onCopy={(e) => { if(isLocked) e.preventDefault(); }}
               onChange={(e) => setWorkerUrl(e.target.value)}
               placeholder="https://xifty-worker.dev"
               className={`w-full bg-slate-800 border p-2 pl-9 rounded outline-none text-sm transition-all
                 ${isLocked ? 'border-slate-700/50 text-slate-500 cursor-not-allowed select-none' : 'border-indigo-500 ring-2 ring-indigo-500/20 text-white'}
               `}
             />
             <Lock className={`absolute left-3 top-2.5 w-4 h-4 ${isLocked ? 'text-green-500' : 'text-slate-500'}`} />
          </div>
        </div>


        <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-md">
          <p className="text-xs text-indigo-300 leading-relaxed">
            <Shield className="w-4 h-4 inline mr-1 mb-1" />
            <b>Privacy First:</b> Your API keys stay in your OS Keyring via the Tauri Desktop App. The extension only needs your Worker URL to bridge the data.
          </p>
        </div>

        <div className="flex gap-2">
          {!isLocked && (
            <button
              onClick={saveSettings}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/50 py-3 rounded-md font-semibold transition-all active:scale-95 shadow-[0_4px_15px_rgba(99,102,241,0.2)]"
            >
              <Save className="w-4 h-4" /> Save
            </button>
          )}

          {isLocked && (
            <button
              onClick={queueCurrentPage}
              className="flex-[2] flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 py-3 rounded-md font-semibold transition-all active:scale-95 shadow-[0_4px_15px_rgba(0,0,0,0.2)]"
            >
              <ListPlus className="w-4 h-4 text-indigo-400" /> Queue Current
            </button>
          )}

          <button
            onClick={executeBatch}
            disabled={queue.length === 0}
            className={`flex-[3] flex items-center justify-center gap-2 py-3 rounded-md font-bold transition-all ${
              queue.length > 0 
              ? 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)] hover:shadow-[0_0_20px_rgba(168,85,247,0.6)] cursor-pointer active:scale-95'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed border-2 border-slate-700 border-dashed'
            }`}
          >
            <Send className="w-4 h-4" /> 
            {queue.length > 0 ? `Execute Batch (${queue.length})` : 'Empty Queue'}
          </button>
        </div>
        
        {queue.length > 0 && (
          <div className="text-right mt-1">
             <button onClick={clearQueue} className="text-[10px] text-slate-500 hover:text-red-400 underline decoration-red-400/50 transition-colors">
               Clear Batch 🗑️
             </button>
          </div>
        )}
        
        {status && <p className="text-purple-400 font-bold bg-slate-900 border border-purple-500/30 p-2 rounded text-center text-xs mt-2 animate-pulse">{status}</p>}
      </div>

      <div className="mt-6 pt-4 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-500">
        <span>XIFTY v1.0.0</span>
        <button onClick={saveSettings} className="flex items-center gap-1 hover:text-indigo-400 transition-colors">
          <Settings className="w-3 h-3" /> Config
        </button>
      </div>
    </div>
  );
};

export default Popup;

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(<Popup />);
}
