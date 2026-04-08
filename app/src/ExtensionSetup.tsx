/**
 * Copyright 2026 Pavan Yellathakota — Apache 2.0
 * XIFTY — First-Run Extension Setup Modal
 */

import React, { useState } from 'react'
import { FolderOpen, CheckCircle, ExternalLink, X } from 'lucide-react'
import { open } from '@tauri-apps/plugin-shell'

interface Props {
  onDone: () => void
}

type Step = 0 | 1 | 2

const STEPS = [
  {
    icon: <FolderOpen size={20} />,
    title: 'Open the Extension Folder',
    desc: 'Click below to open the XIFTY Extension folder in Windows Explorer.',
  },
  {
    icon: <ExternalLink size={20} />,
    title: 'Load into Chrome',
    desc: 'In Chrome go to chrome://extensions, enable Developer Mode, click Load unpacked, and select the folder.',
  },
  {
    icon: <CheckCircle size={20} />,
    title: 'Done',
    desc: 'The XIFTY sidebar will now appear automatically on Instagram, X, and Facebook profiles. You never need to do this again.',
  },
]

export default function ExtensionSetup({ onDone }: Props) {
  const [step, setStep] = useState<Step>(0)
  const [folderOpened, setFolderOpened] = useState(false)

  const openExtensionFolder = async () => {
    try {
      // Try to open the bundled extension resource folder
      // resolveResource gives the installed path; fallback to relative path for dev
      const { resolveResource } = await import('@tauri-apps/api/path')
      const resourcePath = await resolveResource('extension')
      await open(resourcePath)
    } catch {
      // Dev fallback: open relative to cwd
      try {
        const { Command } = await import('@tauri-apps/plugin-shell')
        // Try opening via explorer — works in dev mode
        await Command.create('explorer', ['..\\extension\\dist']).execute()
      } catch {
        // Last resort: open chrome extensions page so user can navigate
      }
    }
    setFolderOpened(true)
    setTimeout(() => setStep(1), 600)
  }

  const openChromeExtensions = async () => {
    try {
      // Open Chrome directly to the extensions page
      const { Command } = await import('@tauri-apps/plugin-shell')
      await Command.create('cmd', ['/c', 'start', 'chrome', '--new-tab', 'chrome://extensions/']).execute()
    } catch {
      // If Chrome command fails, user opens it manually
    }
    setTimeout(() => setStep(2), 800)
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50" />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-lg bg-[#0c1424] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-800 flex items-start justify-between">
            <div>
              <h2 className="text-lg font-black text-white">Set Up the Chrome Extension</h2>
              <p className="text-slate-500 text-xs mt-1">One-time setup. Chrome remembers it permanently after this.</p>
            </div>
            {step === 2 && (
              <button type="button" onClick={onDone} title="Close"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Steps */}
          <div className="px-6 py-5 space-y-3">
            {STEPS.map((s, i) => {
              const done = step > i
              const active = step === i
              return (
                <div key={i} className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
                  done   ? 'border-emerald-500/30 bg-emerald-500/5'
                  : active ? 'border-indigo-500/40 bg-indigo-500/5'
                  :          'border-slate-800 bg-slate-900/40 opacity-40'
                }`}>
                  <div className={`p-2 rounded-lg shrink-0 ${
                    done   ? 'bg-emerald-500/15 text-emerald-400'
                    : active ? 'bg-indigo-500/15 text-indigo-400'
                    :          'bg-slate-800 text-slate-600'
                  }`}>
                    {done ? <CheckCircle size={20} /> : s.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-bold text-sm ${done ? 'text-emerald-300' : active ? 'text-white' : 'text-slate-500'}`}>
                      Step {i + 1}: {s.title}
                    </p>
                    <p className={`text-xs mt-0.5 ${done ? 'text-emerald-400/60' : active ? 'text-slate-400' : 'text-slate-600'}`}>
                      {s.desc}
                    </p>

                    {/* Step 0 action */}
                    {active && i === 0 && (
                      <button
                        type="button"
                        onClick={openExtensionFolder}
                        className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all active:scale-95"
                      >
                        <FolderOpen size={13} />
                        Open Extension Folder
                      </button>
                    )}

                    {/* Step 1 action */}
                    {active && i === 1 && (
                      <div className="mt-3 space-y-2">
                        <button
                          type="button"
                          onClick={openChromeExtensions}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all active:scale-95"
                        >
                          <ExternalLink size={13} />
                          Open Chrome Extensions
                        </button>
                        <p className="text-[10px] text-slate-600 leading-relaxed">
                          In Chrome: enable Developer Mode (top right) → Load unpacked → select the XIFTY Extension folder → pin to toolbar
                        </p>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-xs text-slate-500 hover:text-slate-300 underline transition-colors"
                        >
                          I have loaded it, continue
                        </button>
                      </div>
                    )}

                    {/* Step 2 action */}
                    {active && i === 2 && (
                      <button
                        type="button"
                        onClick={onDone}
                        className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all active:scale-95"
                      >
                        <CheckCircle size={13} />
                        Start Using XIFTY
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between">
            <p className="text-[10px] text-slate-600">
              Extension files are inside your XIFTY installation folder under <span className="font-mono text-slate-500">extension\</span>
            </p>
            <button
              type="button"
              onClick={onDone}
              className="text-xs text-slate-600 hover:text-slate-400 transition-colors underline"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
