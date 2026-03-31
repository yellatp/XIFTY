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
 * XIFTY Settings: BYOK Configuration
 */

import React, { useState, useEffect } from 'react';
import { 
  Key, 
  Database, 
  Cpu, 
  Save, 
  Info,
  ShieldCheck,
  Eye,
  EyeOff
} from 'lucide-react';

const Settings = ({ onBack }: { onBack: () => void }) => {
  const [apifyKey, setApifyKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [workerUrl, setWorkerUrl] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    // Load from local storage (eventually migrate to Tauri Sec Storage)
    setApifyKey(localStorage.getItem('apifyKey') || '');
    setGeminiKey(localStorage.getItem('geminiKey') || '');
    setWorkerUrl(localStorage.getItem('workerUrl') || '');
  }, []);

  const handleSave = () => {
    localStorage.setItem('apifyKey', apifyKey);
    localStorage.setItem('geminiKey', geminiKey);
    localStorage.setItem('workerUrl', workerUrl);
    
    setStatus('Configuration Secured! 🔒');
    setTimeout(() => {
      setStatus('');
      onBack(); // Return to dashboard after saving
    }, 1500);
  };

  return (
    <div className="flex-1 p-12 bg-[#020617] text-slate-100 font-sans overflow-y-auto">
      <div className="max-w-3xl mx-auto space-y-10">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Setup Wizard</h1>
            <p className="text-slate-400">Initialize your Talent OS environment with your own API credentials.</p>
          </div>
          <button 
            onClick={onBack}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-semibold transition-colors border border-slate-700"
          >
            ← Back to Vault
          </button>
        </div>

        <div className="grid gap-8">
          {/* Apify Section */}
          <div className="bg-[#0f172a] rounded-xl border border-slate-800 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
                  <Database size={24} />
                </div>
                <h3 className="text-lg font-semibold">Apify Scraper Engine</h3>
              </div>
              <a href="https://console.apify.com/account#/integrations" target="_blank" rel="noreferrer" className="text-xs text-indigo-400 hover:underline">Get Key →</a>
            </div>
            <div className="relative">
              <input 
                type={showKeys ? 'text' : 'password'}
                value={apifyKey}
                onChange={(e) => setApifyKey(e.target.value)}
                placeholder="apify_api_..."
                className="w-full bg-[#020617] border border-slate-800 px-4 py-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              />
              <button 
                onClick={() => setShowKeys(!showKeys)}
                className="absolute right-4 top-3 text-slate-500 hover:text-slate-300"
              >
                {showKeys ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* AI Engine Section */}
          <div className="bg-[#0f172a] rounded-xl border border-slate-800 p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
                <Cpu size={24} />
              </div>
              <h3 className="text-lg font-semibold">Gemini AI Engine</h3>
            </div>
            <input 
              type={showKeys ? 'text' : 'password'}
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-[#020617] border border-slate-800 px-4 py-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>

          {/* Cloudflare DB Section */}
          <div className="bg-[#0f172a] rounded-xl border border-slate-800 p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-500">
                <Key size={24} />
              </div>
              <h3 className="text-lg font-semibold">Cloudflare Worker Bridge</h3>
            </div>
            <input 
              type="text"
              value={workerUrl}
              onChange={(e) => setWorkerUrl(e.target.value)}
              placeholder="https://your-worker.cloudflare.dev"
              className="w-full bg-[#020617] border border-slate-800 px-4 py-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="flex items-center justify-between bg-indigo-600/5 border border-indigo-500/20 p-6 rounded-xl">
          <div className="flex gap-4">
            <ShieldCheck className="text-indigo-400 shrink-0" size={32} />
            <div>
              <h4 className="font-bold text-white">Local-First Privacy</h4>
              <p className="text-xs text-slate-400 max-w-sm">Keys are never sent to our servers. They are stored locally on your machine and passed only to your own Cloudflare Worker.</p>
            </div>
          </div>
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-lg font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
          >
            <Save size={18} /> Save Settings
          </button>
        </div>

        {status && <p className="text-indigo-400 text-center font-bold animate-bounce">{status}</p>}

        <div className="flex items-start gap-3 text-slate-500 border-t border-slate-800 pt-8">
          <Info size={18} className="shrink-0 mt-1" />
          <p className="text-xs leading-relaxed">
            Note: After saving, please ensure your Cloudflare Worker environment variables are configured in the `wrangler.toml` or via the Cloudflare Dashboard to enable the automated analysis pipeline.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Settings;
