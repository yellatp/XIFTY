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
 * XIFTY Dashboard: The OS Control Layer
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Settings as SettingsIcon, 
  Database, 
  Plus, 
  TrendingUp, 
  Zap, 
  Trash2, 
  FileText,
  Search,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface Talent {
  id: string;
  platform: string;
  handle: string;
  followers: number;
  avg_engagement: number;
  sentiment_score: number;
  top_tags: string;
  created_at: string;
}

const Dashboard = ({ onNavigateToSettings }: { onNavigateToSettings: () => void }) => {
  const [talentList, setTalentList] = useState<Talent[]>([]);
  const [workerUrl, setWorkerUrl] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a Tauri app, we fetch from local storage or eventually Stronghold
    const savedUrl = localStorage.getItem('workerUrl') || '';
    setWorkerUrl(savedUrl);
    if (savedUrl) fetchTalent(savedUrl);
    else setLoading(false);
  }, []);

  const fetchTalent = async (url: string) => {
    try {
      const res = await fetch(`${url}/talent`);
      const data = await res.json();
      setTalentList(data);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#020617] text-slate-100 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0f172a]/50 border-r border-slate-800 p-6 flex flex-col gap-8 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">XIFTY</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem icon={<Users size={18} />} label="Talent Vault" active />
          <NavItem icon={<TrendingUp size={18} />} label="Analytics" />
          <NavItem icon={<FileText size={18} />} label="Reports" />
          <NavItem icon={<Database size={18} />} label="Data Sources" />
        </nav>

        <div className="pt-6 border-t border-slate-800">
          <div onClick={onNavigateToSettings}>
            <NavItem icon={<SettingsIcon size={18} />} label="Settings" />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 border-b border-slate-800 px-8 flex items-center justify-between bg-[#020617]/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-4 bg-slate-900 px-4 py-2 rounded-full border border-slate-800 w-96 transition-all focus-within:ring-2 focus-within:ring-indigo-500/50">
            <Search size={18} className="text-slate-500" />
            <input type="text" placeholder="Search talent..." className="bg-transparent border-none outline-none text-sm w-full" />
          </div>
          
          <div className="flex items-center gap-4">
            <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-all shadow-md active:scale-95">
              <Plus size={18} /> Add Talent
            </button>
            <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 font-bold">P</div>
          </div>
        </header>

        {/* Content Area */}
        <section className="flex-1 p-8 overflow-y-auto bg-grid-slate-900/[0.04]">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-3xl font-bold text-white mb-1">Talent Vault</h2>
                <p className="text-slate-400 text-sm">Managing {talentList.length} scouted creators</p>
              </div>
              <div className="flex gap-2">
                <button className="p-2 rounded-md hover:bg-slate-800 border border-slate-800 text-slate-400 transition-colors"><Trash2 size={18} /></button>
                <button className="p-2 rounded-md hover:bg-slate-800 border border-slate-800 text-slate-400 transition-colors"><FileText size={18} /></button>
              </div>
            </div>

            {/* Table */}
            <div className="bg-[#0f172a] rounded-xl border border-slate-800 shadow-2xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-900/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-800">
                  <tr>
                    <th className="px-6 py-4">Creator</th>
                    <th className="px-6 py-4">Platform</th>
                    <th className="px-6 py-4">Followers</th>
                    <th className="px-6 py-4">Engagement</th>
                    <th className="px-6 py-4">Vibe Check</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-slate-800">
                  {loading ? (
                    <tr><td colSpan={6} className="px-6 py-20 text-center text-slate-500 animate-pulse">Loading talent database...</td></tr>
                  ) : talentList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-20 text-center text-slate-500">
                        No talent scouted yet. Use the Chrome Extension to get started.
                      </td>
                    </tr>
                  ) : talentList.map((talent) => (
                    <tr key={talent.id} className="hover:bg-slate-800/30 transition-colors group">
                      <td className="px-6 py-4 font-bold text-slate-200">@{talent.handle}</td>
                      <td className="px-6 py-4">
                        <span className="capitalize px-2 py-1 rounded bg-slate-800 text-[10px] font-bold text-slate-400 border border-slate-700">
                          {talent.platform}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-300">{(talent.followers / 1000).toFixed(1)}k</td>
                      <td className="px-6 py-4 text-slate-300">{talent.avg_engagement}%</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <SentimentBadge score={talent.sentiment_score} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="text-indigo-400 hover:text-indigo-300 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">View Details</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

const NavItem = ({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) => (
  <div className={`flex items-center gap-3 px-4 py-2 rounded-lg cursor-pointer transition-all ${active ? 'bg-indigo-600/10 text-indigo-400 font-semibold border border-indigo-500/20 shadow-inner shadow-indigo-500/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}>
    {icon}
    <span className="text-sm">{label}</span>
  </div>
);

const SentimentBadge = ({ score }: { score: number }) => {
  const isPositive = score > 0;
  const absScore = Math.abs(score);
  
  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] font-bold ${isPositive ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
      {isPositive ? <CheckCircle size={12} /> : <AlertCircle size={12} />}
      {isPositive ? 'Positive' : 'Negative'} ({absScore.toFixed(2)})
    </div>
  );
}

export default Dashboard;
