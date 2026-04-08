/**
 * Copyright 2026 Pavan Yellathakota — Apache 2.0
 * XIFTY — CSV Import & Auto-Scout
 */

import React, { useState, useCallback, useRef } from 'react'
import {
  X, Upload, FileText, ChevronDown, CheckCircle,
  AlertTriangle, Loader2, Users, Trash2
} from 'lucide-react'

// ── CSV Parser ────────────────────────────────────────────────
function parseCSV(raw: string): { headers: string[]; rows: string[][] } {
  const lines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
  const result: string[][] = []

  for (const line of lines) {
    if (!line.trim()) continue
    const cols: string[] = []
    let cur = ''
    let inQ = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++ }
        else inQ = !inQ
      } else if (ch === ',' && !inQ) {
        cols.push(cur.trim())
        cur = ''
      } else {
        cur += ch
      }
    }
    cols.push(cur.trim())
    result.push(cols)
  }

  if (result.length < 2) return { headers: [], rows: [] }
  const headers = result[0].map(h => h.replace(/^["']|["']$/g, ''))
  const rows = result.slice(1).filter(r => r.some(c => c.length > 0))
  return { headers, rows }
}

// Clean handle (strip @, URLs, whitespace)
const cleanHandle = (s: string) =>
  s.replace(/^@/, '')
   .replace(/https?:\/\/[^\s/]*instagram\.com\//i, '')
   .replace(/https?:\/\/[^\s/]*x\.com\//i, '')
   .replace(/https?:\/\/[^\s/]*twitter\.com\//i, '')
   .replace(/[/?#].*$/, '')
   .replace(/[^a-zA-Z0-9._]/g, '')
   .trim()

const HANDLE_HINTS = ['handle', 'username', 'creator', 'account', 'profile', 'influencer', 'user', 'name', 'instagram', 'ig']
const PLATFORM_HINTS = ['platform', 'network', 'channel', 'source', 'social']
const CHUNK = 10

type Phase = 'drop' | 'map' | 'scout'

interface Props {
  onClose: () => void
  onScouted: () => void
  workerUrl: string
}

export default function ImportModal({ onClose, onScouted, workerUrl }: Props) {
  const [phase,        setPhase]        = useState<Phase>('drop')
  const [dragging,     setDragging]     = useState(false)
  const [headers,      setHeaders]      = useState<string[]>([])
  const [rows,         setRows]         = useState<string[][]>([])
  const [handleCol,    setHandleCol]    = useState('')
  const [platformCol,  setPlatformCol]  = useState('__fixed__')
  const [fixedPlatform,setFixedPlatform]= useState<'instagram'|'x'|'facebook'>('instagram')
  const [removed,      setRemoved]      = useState<Set<number>>(new Set())
  const [progress,     setProgress]     = useState({ done: 0, total: 0 })
  const [scoutError,   setScoutError]   = useState('')
  const [doneCount,    setDoneCount]    = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)

  // ── File handling ────────────────────────────────────────────

  const loadFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.tsv')) return
    const reader = new FileReader()
    reader.onload = e => {
      const text = e.target?.result as string
      const { headers, rows } = parseCSV(text)
      if (!headers.length) return
      setHeaders(headers)
      setRows(rows)
      setRemoved(new Set())

      // Auto-detect handle column
      const hIdx = headers.findIndex(h =>
        HANDLE_HINTS.some(hint => h.toLowerCase().includes(hint))
      )
      setHandleCol(hIdx >= 0 ? headers[hIdx] : headers[0])

      // Auto-detect platform column
      const pIdx = headers.findIndex(h =>
        PLATFORM_HINTS.some(hint => h.toLowerCase().includes(hint))
      )
      setPlatformCol(pIdx >= 0 ? headers[pIdx] : '__fixed__')

      setPhase('map')
    }
    reader.readAsText(file)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) loadFile(file)
  }, [loadFile])

  // ── Preview rows (excluding removed) ────────────────────────

  const activeRows = rows.filter((_, i) => !removed.has(i))
  const hColIdx = headers.indexOf(handleCol)
  const pColIdx = headers.indexOf(platformCol)

  const profiles = activeRows
    .map((r, origIdx) => {
      const handle = cleanHandle(r[hColIdx] ?? '')
      const platform = pColIdx >= 0
        ? (r[pColIdx] ?? fixedPlatform).toLowerCase().trim()
        : fixedPlatform
      return { handle, platform: platform || fixedPlatform, _orig: origIdx }
    })
    .filter(p => p.handle.length > 0)

  // ── Scout ────────────────────────────────────────────────────

  const scout = async () => {
    if (!profiles.length || !workerUrl) return
    setPhase('scout')
    setScoutError('')
    setProgress({ done: 0, total: profiles.length })

    let totalDone = 0
    for (let i = 0; i < profiles.length; i += CHUNK) {
      const chunk = profiles.slice(i, i + CHUNK).map(({ handle, platform }) => ({
        handle, platform, user_tags: ''
      }))
      try {
        const res = await fetch(`${workerUrl}/scout-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profiles: chunk, scouted_by: 'CSV Import' })
        })
        if (!res.ok) throw new Error(await res.text())
        const data: { processed?: number } = await res.json()
        totalDone += data.processed ?? chunk.length
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        setScoutError(`Chunk ${i / CHUNK + 1} failed: ${msg}`)
        setProgress(p => ({ ...p, done: p.done + chunk.length }))
        totalDone += chunk.length
      }
      setProgress({ done: i + CHUNK < profiles.length ? i + CHUNK : profiles.length, total: profiles.length })
    }
    setDoneCount(totalDone)
    onScouted()
  }

  // ── UI ───────────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={phase === 'scout' ? undefined : onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-2xl bg-[#0c1424] border border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800">
            <div>
              <h2 className="text-lg font-black text-white">Import Creator Leads</h2>
              <p className="text-slate-500 text-xs mt-0.5">Upload a CSV with handles — XIFTY scouts them automatically</p>
            </div>
            {phase !== 'scout' && (
              <button type="button" onClick={onClose} title="Close"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                <X size={16} />
              </button>
            )}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto xifty-scroll">

            {/* ── Phase: drop ── */}
            {phase === 'drop' && (
              <div className="p-6">
                <div
                  onDragOver={e => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  onClick={() => fileRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center gap-4 cursor-pointer transition-all ${
                    dragging
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-slate-700 hover:border-indigo-500/50 hover:bg-slate-800/30'
                  }`}
                >
                  <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                    <Upload size={28} />
                  </div>
                  <div className="text-center">
                    <p className="text-white font-bold">Drop your CSV here</p>
                    <p className="text-slate-500 text-sm mt-1">or click to browse — .csv / .tsv files</p>
                  </div>
                  <p className="text-xs text-slate-600 text-center max-w-xs">
                    Any CSV with creator handles works — XIFTY auto-detects the column.
                    You can also re-import a previous XIFTY export.
                  </p>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.tsv"
                  className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) loadFile(f) }}
                />

                {/* Format hints */}
                <div className="mt-4 grid grid-cols-3 gap-3 text-xs text-slate-500">
                  {[
                    { label: 'Simple list', ex: 'handle\nnatgeo\nnasa\nhumansofny' },
                    { label: 'With platform', ex: 'handle,platform\nnatgeo,instagram\nelonmusk,x' },
                    { label: 'XIFTY export', ex: 'Re-import a previous\nCSV export directly' },
                  ].map(({ label, ex }) => (
                    <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
                      <p className="font-bold text-slate-400 mb-1">{label}</p>
                      <pre className="text-slate-600 text-[10px] leading-relaxed">{ex}</pre>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Phase: map ── */}
            {phase === 'map' && (
              <div className="p-6 space-y-5">
                {/* Stats */}
                <div className="flex items-center gap-3">
                  <FileText size={16} className="text-indigo-400" />
                  <span className="text-slate-300 text-sm">
                    <span className="font-bold text-white">{rows.length}</span> rows detected ·{' '}
                    <span className="font-bold text-white">{headers.length}</span> columns ·{' '}
                    <span className="font-bold text-indigo-400">{profiles.length}</span> valid handles
                  </span>
                </div>

                {/* Column mapping */}
                <div className="bg-[#060d1a] rounded-xl border border-slate-800 p-4 space-y-4">
                  <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Column Mapping</p>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Handle column */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-400">Handle Column</label>
                      <div className="relative">
                        <select
                          title="Select handle column"
                          value={handleCol}
                          onChange={e => setHandleCol(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 px-3 py-2 pr-8 rounded-lg outline-none text-sm text-slate-200 appearance-none transition-colors"
                        >
                          {headers.map(h => <option key={h} value={h}>{h}</option>)}
                        </select>
                        <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                      </div>
                    </div>

                    {/* Platform source */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-400">Platform</label>
                      <div className="relative">
                        <select
                          title="Select platform column or fixed value"
                          value={platformCol}
                          onChange={e => setPlatformCol(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 px-3 py-2 pr-8 rounded-lg outline-none text-sm text-slate-200 appearance-none transition-colors"
                        >
                          <option value="__fixed__">— fixed value —</option>
                          {headers.filter(h => h !== handleCol).map(h => (
                            <option key={h} value={h}>from column: {h}</option>
                          ))}
                        </select>
                        <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {platformCol === '__fixed__' && (
                    <div className="flex gap-2">
                      {(['instagram', 'x', 'facebook'] as const).map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setFixedPlatform(p)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                            fixedPlatform === p
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Preview table */}
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">
                    Preview — {profiles.length} handles to scout
                  </p>
                  <div className="bg-[#060d1a] rounded-xl border border-slate-800 overflow-hidden">
                    <div className="max-h-64 overflow-y-auto xifty-scroll">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-slate-900/90">
                          <tr>
                            <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-slate-500 font-bold">Handle</th>
                            <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-slate-500 font-bold">Platform</th>
                            <th className="w-10" />
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r, i) => {
                            if (removed.has(i)) return null
                            const handle = cleanHandle(r[hColIdx] ?? '')
                            const platform = pColIdx >= 0
                              ? (r[pColIdx] ?? fixedPlatform).toLowerCase()
                              : fixedPlatform
                            if (!handle) return null
                            return (
                              <tr key={i} className="border-t border-slate-800/60 hover:bg-slate-800/30">
                                <td className="px-4 py-2.5 text-slate-300 font-mono">@{handle}</td>
                                <td className="px-4 py-2.5">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                    platform === 'instagram' ? 'bg-pink-500/10 text-pink-400 border-pink-500/20'
                                    : platform === 'x'       ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                                    :                          'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                  }`}>{platform}</span>
                                </td>
                                <td className="px-2 py-2.5">
                                  <button type="button" title="Remove"
                                    onClick={() => setRemoved(s => new Set([...s, i]))}
                                    className="p-1 rounded text-slate-600 hover:text-rose-400 transition-colors">
                                    <Trash2 size={11} />
                                  </button>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Phase: scout ── */}
            {phase === 'scout' && (
              <div className="p-8 flex flex-col items-center gap-6">
                {progress.done < progress.total ? (
                  <>
                    <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 animate-pulse">
                      <Loader2 size={32} className="animate-spin" />
                    </div>
                    <div className="text-center">
                      <p className="text-white font-bold text-lg">Scouting creators…</p>
                      <p className="text-slate-500 text-sm mt-1">Running Apify + DeepSeek AI on each handle</p>
                    </div>
                    <div className="w-full max-w-sm space-y-2">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>{progress.done} / {progress.total} scouted</span>
                        <span>{Math.round((progress.done / progress.total) * 100)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
                          style={{ width: `${(progress.done / progress.total) * 100}%` }}
                        />
                      </div>
                    </div>
                    {scoutError && (
                      <p className="text-amber-400 text-xs flex items-center gap-1.5">
                        <AlertTriangle size={12} /> {scoutError}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      <CheckCircle size={32} />
                    </div>
                    <div className="text-center">
                      <p className="text-white font-bold text-xl">{doneCount} creators scouted</p>
                      <p className="text-slate-400 text-sm mt-1">Added to your Talent Vault — refresh the dashboard to see them</p>
                    </div>
                    {scoutError && (
                      <p className="text-amber-400 text-xs flex items-center gap-1.5 text-center max-w-sm">
                        <AlertTriangle size={12} className="shrink-0" /> Some handles failed: {scoutError}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-8 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
                    >
                      View in Dashboard
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Footer (only in map phase) */}
          {phase === 'map' && (
            <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPhase('drop')}
                className="text-sm text-slate-500 hover:text-slate-300 transition-colors"
              >
                ← Change file
              </button>
              <button
                type="button"
                onClick={scout}
                disabled={profiles.length === 0}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
              >
                <Users size={15} />
                Scout {profiles.length} Creator{profiles.length !== 1 ? 's' : ''}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
