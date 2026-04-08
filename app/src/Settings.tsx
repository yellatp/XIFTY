/**
 * Copyright 2026 Pavan Yellathakota — Apache 2.0
 * XIFTY Settings — BYOK Configuration
 */

import React, { useState, useEffect } from 'react'
import { Key, Database, Cpu, Save, Info, ShieldCheck, Eye, EyeOff, ArrowLeft, CheckCircle } from 'lucide-react'

const WORKER_URL = 'https://xifty-brain.pavan-yellathakota-ds.workers.dev'

export default function Settings({ onBack }: { onBack: () => void }) {
  const [workerUrl,    setWorkerUrl]    = useState('')
  const [showKeys,     setShowKeys]     = useState(false)
  const [status,       setStatus]       = useState('')
  const [testing,      setTesting]      = useState(false)
  const [testResult,   setTestResult]   = useState<'ok' | 'fail' | null>(null)

  useEffect(() => {
    setWorkerUrl(localStorage.getItem('workerUrl') || WORKER_URL)
  }, [])

  const handleSave = () => {
    localStorage.setItem('workerUrl', workerUrl.trim())
    setStatus('Saved!')
    setTimeout(() => { setStatus(''); onBack() }, 1200)
  }

  const handleTest = async () => {
    if (!workerUrl) return
    setTesting(true); setTestResult(null)
    try {
      const res = await fetch(`${workerUrl.trim()}/`)
      setTestResult(res.ok ? 'ok' : 'fail')
    } catch {
      setTestResult('fail')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="h-screen bg-[#060d1a] text-slate-100 overflow-y-auto xifty-scroll">
      <div className="max-w-2xl mx-auto px-8 py-10 space-y-8">

        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            title="Back to dashboard"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-2xl font-black text-white">Settings</h1>
            <p className="text-slate-500 text-sm">Configure your Talent OS environment</p>
          </div>
        </div>

        {/* Worker URL */}
        <div className="bg-[#0a1628] rounded-2xl border border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400">
              <Key size={20} />
            </div>
            <div>
              <h3 className="font-bold text-white">Cloudflare Worker URL</h3>
              <p className="text-slate-500 text-xs">Your deployed XIFTY Brain endpoint</p>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={workerUrl}
              onChange={e => setWorkerUrl(e.target.value)}
              placeholder="https://xifty-brain.*.workers.dev"
              className="flex-1 bg-[#060d1a] border border-slate-800 focus:border-indigo-500 px-4 py-2.5 rounded-xl outline-none text-sm text-slate-200 transition-colors"
            />
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || !workerUrl}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-sm font-semibold transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {testing ? 'Testing…' : 'Test'}
              {testResult === 'ok'   && <CheckCircle size={14} className="text-emerald-400" />}
              {testResult === 'fail' && <span className="text-rose-400 text-xs">✕</span>}
            </button>
          </div>

          {testResult === 'ok' && (
            <p className="text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
              <CheckCircle size={12} /> Worker is reachable
            </p>
          )}
          {testResult === 'fail' && (
            <p className="text-rose-400 text-xs font-semibold">Connection failed — check the URL</p>
          )}
        </div>

        {/* API Keys info — managed via wrangler secrets, not stored in app */}
        <div className="bg-[#0a1628] rounded-2xl border border-slate-800 p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400">
              <Database size={20} />
            </div>
            <div>
              <h3 className="font-bold text-white">Apify + DeepSeek Keys</h3>
              <p className="text-slate-500 text-xs">Managed securely on your Cloudflare Worker</p>
            </div>
          </div>
          <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 text-xs text-slate-400 leading-relaxed space-y-1">
            <p>API keys are stored as <span className="text-indigo-300 font-mono">wrangler secret</span> environment variables on Cloudflare — never in this app or transmitted from your device.</p>
            <p className="mt-2">To rotate them:</p>
            <pre className="text-slate-300 font-mono bg-slate-950 rounded-lg p-3 mt-1 overflow-x-auto text-[11px]">
{`cd server
npx wrangler secret put APIFY_API_KEY
npx wrangler secret put DEEPSEEK_API_KEY`}
            </pre>
          </div>
        </div>

        {/* Privacy notice */}
        <div className="flex gap-4 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl p-5">
          <ShieldCheck size={28} className="text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-white mb-1">Local-First Privacy</h4>
            <p className="text-slate-400 text-sm leading-relaxed">
              The only value stored in this app is your Worker URL. All API keys live exclusively in Cloudflare's encrypted secret store, never on your device.
            </p>
          </div>
        </div>

        {/* Save */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
          >
            <Save size={16} />
            {status || 'Save Settings'}
          </button>
        </div>

        {/* Build info */}
        <p className="text-center text-slate-700 text-xs pb-4">
          XIFTY Talent OS v2 · Tauri + React + Cloudflare D1 · Apache 2.0
        </p>
      </div>
    </div>
  )
}
