/**
 * Copyright 2026 Pavan Yellathakota — Apache 2.0
 * XIFTY Dashboard — Talent Vault v2
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  RefreshCw, Download, Search, SlidersHorizontal,
  ChevronUp, ChevronDown, FileText, Table2,
  Users, TrendingUp, Eye, ShieldCheck,
  Upload, Settings as SettingsIcon
} from 'lucide-react'
import type { Talent, SortKey, SortDir, RiskLevel, Platform } from './types'
import { exportCSV, exportHTML } from './export'
import TalentDrawer from './TalentDrawer'
import ImportModal from './ImportModal'

// ── Helpers ───────────────────────────────────────────────────

const fmtNum = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M`
  : n >= 1_000   ? `${(n / 1_000).toFixed(1)}K`
  : n.toLocaleString()

const riskBadge = (r: string) =>
  r === 'Low'    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
  r === 'Medium' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
  r === 'High'   ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' :
                   'bg-slate-700/50 text-slate-400 border-slate-600'

const platformIcon = (p: string) => {
  if (p === 'instagram') return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
  if (p === 'x')         return <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
  if (p === 'facebook')  return <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
  return null
}

const platformColor = (p: string) =>
  p === 'instagram' ? 'bg-pink-500/10 text-pink-400 border-pink-500/20' :
  p === 'x'         ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' :
  p === 'facebook'  ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      'bg-slate-700/50 text-slate-400 border-slate-600'

// ── Sub-components ────────────────────────────────────────────

const StatCard = ({ icon, label, value, sub }: {
  icon: React.ReactNode; label: string; value: string; sub?: string
}) => (
  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex items-start gap-4">
    <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shrink-0">{icon}</div>
    <div>
      <p className="text-[11px] uppercase tracking-widest text-slate-500 font-bold">{label}</p>
      <p className="text-2xl font-black text-white mt-0.5">{value}</p>
      {sub && <p className="text-slate-500 text-xs mt-0.5">{sub}</p>}
    </div>
  </div>
)

const SortTh = ({ col, label, sort, onSort }: {
  col: SortKey; label: string; sort: { key: SortKey; dir: SortDir }; onSort: (k: SortKey) => void
}) => {
  const active = sort.key === col
  return (
    <th
      className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer select-none hover:text-slate-300 transition-colors whitespace-nowrap"
      onClick={() => onSort(col)}
    >
      <span className="flex items-center gap-1">
        {label}
        {active ? (sort.dir === 'asc' ? <ChevronUp size={12} className="text-indigo-400" /> : <ChevronDown size={12} className="text-indigo-400" />) : null}
      </span>
    </th>
  )
}

// ── Main Component ────────────────────────────────────────────

interface Props { onNavigateToSettings: () => void }

export default function Dashboard({ onNavigateToSettings }: Props) {
  const [talent, setTalent]         = useState<Talent[]>([])
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState('')
  const [workerUrl, setWorkerUrl]   = useState('')
  const [search, setSearch]         = useState('')
  const [platform, setPlatform]     = useState<Platform>('all')
  const [risk, setRisk]             = useState<RiskLevel>('All')
  const [sort, setSort]             = useState<{ key: SortKey; dir: SortDir }>({ key: 'followers', dir: 'desc' })
  const [selected, setSelected]     = useState<Talent | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [showImport,  setShowImport]  = useState(false)

  useEffect(() => {
    const url = localStorage.getItem('workerUrl') || ''
    setWorkerUrl(url)
    if (url) fetchTalent(url)
  }, [])

  const fetchTalent = useCallback(async (url: string) => {
    if (!url) { setError('No Worker URL configured. Go to Settings.'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch(`${url}/talent`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: Talent[] = await res.json()
      setTalent(data)
      setLastRefresh(new Date())
    } catch (e: any) {
      setError(`Connection failed: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSort = (key: SortKey) =>
    setSort(s => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' }))

  // ── Filtered + sorted (memoized — no re-compute on every render)
  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return talent
      .filter(t => {
        if (platform !== 'all' && t.platform !== platform) return false
        if (risk !== 'All' && t.fake_follower_risk !== risk) return false
        if (q && !t.handle.toLowerCase().includes(q) &&
                 !(t.full_name?.toLowerCase().includes(q)) &&
                 !(t.niche?.toLowerCase().includes(q)) &&
                 !(t.user_tags?.toLowerCase().includes(q))) return false
        return true
      })
      .sort((a, b) => {
        const av = a[sort.key] ?? ''
        const bv = b[sort.key] ?? ''
        const cmp = av < bv ? -1 : av > bv ? 1 : 0
        return sort.dir === 'asc' ? cmp : -cmp
      })
  }, [talent, search, platform, risk, sort])

  // ── Stats (memoized)
  const stats = useMemo(() => {
    if (!talent.length) return null
    const totalFollowers = talent.reduce((s, t) => s + t.followers, 0)
    const avgER = talent.reduce((s, t) => s + t.avg_engagement, 0) / talent.length
    const totalViews = talent.reduce((s, t) => s + t.total_video_views, 0)
    const lowRisk = talent.filter(t => t.fake_follower_risk === 'Low').length
    return { totalFollowers, avgER, totalViews, lowRisk }
  }, [talent])

  return (
    <div className="flex h-screen bg-[#060d1a] text-slate-100 overflow-hidden">

      {/* ── Sidebar ── */}
      <aside className="w-56 shrink-0 bg-[#0a1628]/80 border-r border-slate-800/70 flex flex-col py-6 px-4 gap-6">
        <div className="px-2">
          <span className="text-xl font-black tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">XIFTY</span>
          <p className="text-[10px] text-slate-600 uppercase tracking-widest font-bold mt-0.5">Talent OS</p>
        </div>

        <nav className="flex-1 space-y-1">
          <SideItem icon={<Users size={15}/>} label="Talent Vault" active />
        </nav>

        <div className="border-t border-slate-800 pt-4">
          <SideItem icon={<SettingsIcon size={15}/>} label="Settings" onClick={onNavigateToSettings} />
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Header */}
        <header className="h-16 shrink-0 border-b border-slate-800/70 px-6 flex items-center justify-between bg-[#060d1a]/90 backdrop-blur-sm z-10">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-white">Talent Vault</h1>
            <span className="text-[11px] text-slate-500 font-medium">{talent.length} creators</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Refresh */}
            <button
              type="button"
              onClick={() => fetchTalent(workerUrl)}
              disabled={loading}
              title={lastRefresh ? `Last: ${lastRefresh.toLocaleTimeString()}` : 'Refresh'}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-white transition-all disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>

            {/* Import CSV */}
            <button
              type="button"
              onClick={() => setShowImport(true)}
              disabled={!workerUrl}
              title="Import creator leads from CSV"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 text-indigo-300 hover:text-indigo-100 text-xs font-semibold transition-all disabled:opacity-40"
            >
              <Upload size={13} /> Import
            </button>

            {/* Separator */}
            <div className="h-5 w-px bg-slate-700/60" />

            {/* Export CSV */}
            <button
              type="button"
              onClick={() => exportCSV(filtered)}
              disabled={!filtered.length}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-all disabled:opacity-40"
            >
              <Table2 size={13} /> CSV
            </button>

            {/* Export HTML */}
            <button
              type="button"
              onClick={() => exportHTML(filtered)}
              disabled={!filtered.length}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-all disabled:opacity-40"
            >
              <FileText size={13} /> Report
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto xifty-scroll p-6 space-y-5">

          {/* Stats Bar */}
          {stats && (
            <div className="grid grid-cols-4 gap-4">
              <StatCard icon={<Users size={18}/>}       label="Total Reach"      value={fmtNum(stats.totalFollowers)} sub="combined followers" />
              <StatCard icon={<TrendingUp size={18}/>}  label="Avg Engagement"   value={`${stats.avgER.toFixed(2)}%`} sub="median ER across all" />
              <StatCard icon={<Eye size={18}/>}          label="Total Video Views" value={fmtNum(stats.totalViews)} sub="combined views" />
              <StatCard icon={<ShieldCheck size={18}/>}  label="Low Risk"          value={`${stats.lowRisk}/${talent.length}`} sub="verified authentic" />
            </div>
          )}

          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Search */}
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex-1 min-w-48 max-w-80">
              <Search size={14} className="text-slate-500 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search handle, niche, tags…"
                className="bg-transparent outline-none text-sm text-slate-200 placeholder:text-slate-600 w-full"
              />
            </div>

            {/* Platform filter */}
            <Select title="Filter by platform" value={platform} onChange={v => setPlatform(v as Platform)} options={[
              { value: 'all', label: 'All Platforms' },
              { value: 'instagram', label: 'Instagram' },
              { value: 'x', label: 'X / Twitter' },
              { value: 'facebook', label: 'Facebook' },
            ]} />

            {/* Risk filter */}
            <Select title="Filter by fake follower risk" value={risk} onChange={v => setRisk(v as RiskLevel)} options={[
              { value: 'All',     label: 'All Risk Levels' },
              { value: 'Low',     label: 'Low Risk' },
              { value: 'Medium',  label: 'Medium Risk' },
              { value: 'High',    label: 'High Risk' },
              { value: 'Unknown', label: 'Unknown' },
            ]} />

            <span className="text-slate-600 text-xs ml-auto">{filtered.length} shown</span>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl px-4 py-3 text-sm font-medium">
              {error}
              {!workerUrl && (
                <button type="button" onClick={onNavigateToSettings} className="ml-3 underline text-rose-300 hover:text-white">
                  Open Settings →
                </button>
              )}
            </div>
          )}

          {/* Table */}
          <div className="bg-[#0a1628] rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-950/60 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 w-10">#</th>
                    <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Creator</th>
                    <SortTh col="platform"        label="Platform"   sort={sort} onSort={handleSort} />
                    <SortTh col="followers"        label="Followers"  sort={sort} onSort={handleSort} />
                    <SortTh col="avg_engagement"   label="Avg ER%"    sort={sort} onSort={handleSort} />
                    <SortTh col="total_video_views" label="Views"     sort={sort} onSort={handleSort} />
                    <SortTh col="posts_per_week"   label="Posts/wk"   sort={sort} onSort={handleSort} />
                    <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Niche</th>
                    <SortTh col="fake_follower_risk" label="Risk"     sort={sort} onSort={handleSort} />
                    <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Tags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {loading && (
                    <tr><td colSpan={10} className="px-4 py-16 text-center text-slate-500">
                      <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-500" />
                      Fetching talent database…
                    </td></tr>
                  )}
                  {!loading && !error && filtered.length === 0 && (
                    <tr><td colSpan={10} className="px-4 py-16 text-center text-slate-600">
                      {talent.length === 0 ? 'No talent yet — use the extension to scout creators' : 'No results match your filters'}
                    </td></tr>
                  )}
                  {!loading && filtered.map((t, i) => (
                    <tr
                      key={t.id}
                      onClick={() => setSelected(t)}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors group"
                    >
                      <td className="px-4 py-3 text-slate-600 text-xs">{i + 1}</td>

                      {/* Creator cell */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {t.profile_pic_url ? (
                            <img src={t.profile_pic_url} alt={t.handle} loading="lazy"
                              className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-700 shrink-0"
                              onError={e => { (e.target as HTMLImageElement).style.display='none' }} />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-xs shrink-0">
                              {t.handle[0].toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-200 text-sm leading-tight truncate">@{t.handle}</p>
                            {t.full_name && <p className="text-slate-500 text-xs truncate">{t.full_name}</p>}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-1 rounded-lg border ${platformColor(t.platform)}`}>
                          {platformIcon(t.platform)} {t.platform}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-slate-300 text-sm font-semibold tabular-nums">{fmtNum(t.followers)}</td>
                      <td className="px-4 py-3 text-slate-300 text-sm tabular-nums">{Number(t.avg_engagement).toFixed(2)}%</td>
                      <td className="px-4 py-3 text-slate-400 text-sm tabular-nums">{fmtNum(t.total_video_views)}</td>
                      <td className="px-4 py-3 text-slate-400 text-sm tabular-nums">{t.posts_per_week.toFixed(1)}</td>

                      <td className="px-4 py-3 max-w-[160px]">
                        {t.niche && <p className="text-slate-300 text-xs leading-tight truncate" title={t.niche}>{t.niche}</p>}
                      </td>

                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-lg border ${riskBadge(t.fake_follower_risk)}`}>
                          {t.fake_follower_risk}
                        </span>
                      </td>

                      <td className="px-4 py-3 max-w-[140px]">
                        {t.user_tags && (
                          <div className="flex flex-wrap gap-1">
                            {t.user_tags.split(',').slice(0, 2).map(tag => (
                              <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">{tag.trim()}</span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-slate-700 text-xs pb-2">
            XIFTY Talent OS · Cloudflare D1 · {talent.length} records
          </p>
        </div>
      </div>

      {/* Drawer */}
      {selected && <TalentDrawer talent={selected} onClose={() => setSelected(null)} />}

      {/* Import Modal */}
      {showImport && (
        <ImportModal
          workerUrl={workerUrl}
          onClose={() => setShowImport(false)}
          onScouted={() => fetchTalent(workerUrl)}
        />
      )}
    </div>
  )
}

const SideItem = ({ icon, label, active = false, onClick }: {
  icon: React.ReactNode; label: string; active?: boolean; onClick?: () => void
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all text-left
      ${active
        ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
        : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/60'}`}
  >
    {icon} {label}
  </button>
)

const Select = ({ value, onChange, options, title }: {
  value: string; onChange: (v: string) => void
  options: { value: string; label: string }[]
  title: string
}) => (
  <select
    value={value}
    title={title}
    aria-label={title}
    onChange={e => onChange(e.target.value)}
    className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-300 outline-none hover:border-slate-600 transition-colors cursor-pointer"
  >
    {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
)
