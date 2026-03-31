import React, { useState, useEffect } from 'react';
import { Settings, Globe, Shield, Save } from 'lucide-react';

const Popup = () => {
  const [workerUrl, setWorkerUrl] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    chrome.storage.local.get(['workerUrl'], (result) => {
      if (result.workerUrl) setWorkerUrl(result.workerUrl);
    });
  }, []);

  const saveSettings = () => {
    chrome.storage.local.set({ workerUrl }, () => {
      setStatus('Settings Saved! 🌌');
      setTimeout(() => setStatus(''), 2000);
    });
  };

  return (
    <div className="w-80 bg-[#0f172a] text-white p-6 rounded-lg font-sans shadow-2xl border border-indigo-500/20">
      <div className="flex items-center gap-2 mb-6">
        <Settings className="w-6 h-6 text-indigo-400" />
        <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
          XIFTY Analytics
        </h1>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
            <Globe className="w-4 h-4" /> Cloudflare Worker URL
          </label>
          <input
            type="text"
            value={workerUrl}
            onChange={(e) => setWorkerUrl(e.target.value)}
            placeholder="https://xifty-worker.dev"
            className="bg-slate-800 border border-slate-700 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none text-sm transition-all"
          />
        </div>

        <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-md">
          <p className="text-xs text-indigo-300 leading-relaxed">
            <Shield className="w-4 h-4 inline mr-1 mb-1" />
            <b>Privacy First:</b> Your API keys stay in your OS Keyring via the Tauri Desktop App. The extension only needs your Worker URL to bridge the data.
          </p>
        </div>

        <button
          onClick={saveSettings}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 py-3 rounded-md font-semibold transition-all active:scale-95"
        >
          <Save className="w-4 h-4" /> Save Configuration
        </button>
        
        {status && <p className="text-green-400 text-center text-xs mt-2 animate-pulse">{status}</p>}
      </div>
      
      <div className="mt-6 pt-4 border-t border-slate-800 text-center text-[10px] text-slate-500">
        XIFTY v1.0.0 — Modern Talent Scouting OS
      </div>
    </div>
  );
};

export default Popup;
