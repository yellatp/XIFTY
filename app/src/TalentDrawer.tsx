/**
 * Copyright 2026 Pavan Yellathakota — Apache 2.0
 * XIFTY — Full Profile Drawer
 */

import React from 'react'
import {
  X, ExternalLink, ShieldCheck, Users, TrendingUp, Play,
  MessageSquare, Heart, Bookmark, BarChart2, Clock, Tag,
  AlertTriangle, CheckCircle, Lock, Briefcase
} from 'lucide-react'
import type { Talent } from './types'

const fmtNum = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M`
  : n >= 1_000   ? `${(n / 1_000).toFixed(1)}K`
  : n.toLocaleString()

const riskStyle = (r: string) =>
  r === 'Low'    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
  r === 'Medium' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
  r === 'High'   ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' :
                   'bg-slate-500/15 text-slate-400 border-slate-500/30'

const Stat = ({ label, value, sub }: { label: string; value: string | number; sub?: string }) => (
  <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800">
    <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">{label}</p>
    <p className="text-white font-bold text-lg leading-tight">{value}</p>
    {sub && <p className="text-slate-500 text-[11px] mt-0.5">{sub}</p>}
  </div>
)

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-3 border-b border-slate-800 pb-2">{title}</p>
    {children}
  </div>
)

interface Props {
  talent: Talent | null
  onClose: () => void
}

export default function TalentDrawer({ talent: t, onClose }: Props) {
  if (!t) return null

  const sentColor = t.sentiment_score >= 0.7 ? 'text-emerald-400'
    : t.sentiment_score >= 0.4 ? 'text-amber-400'
    : 'text-rose-400'

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-[480px] bg-[#0c1424] border-l border-slate-800 z-50 flex flex-col shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center gap-4 p-6 border-b border-slate-800 bg-slate-950/50">
          {t.profile_pic_url ? (
            <img
              src={t.profile_pic_url}
              alt={t.handle}
              loading="lazy"
              className="w-14 h-14 rounded-full object-cover ring-2 ring-indigo-500/40"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-black text-xl">
              {t.handle[0].toUpperCase()}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-white text-lg leading-tight">@{t.handle}</h2>
              {t.is_verified === 1 && <ShieldCheck size={14} className="text-blue-400 shrink-0" />}
              {t.is_private === 1 && <Lock size={14} className="text-slate-500 shrink-0" />}
            </div>
            {t.full_name && <p className="text-slate-400 text-sm">{t.full_name}</p>}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400">{t.platform}</span>
              {t.is_business === 1 && t.business_category && (
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center gap-1">
                  <Briefcase size={10} />{t.business_category}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {t.external_url && (
              <a href={t.external_url} target="_blank" rel="noreferrer" title="Bio link"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                <ExternalLink size={14} />
              </a>
            )}
            <button onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 xifty-scroll">

          {/* Bio */}
          {t.bio && (
            <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800">
              <p className="text-slate-300 text-sm leading-relaxed">{t.bio}</p>
            </div>
          )}

          {/* Risk + Sentiment row */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`rounded-xl p-4 border flex flex-col gap-1 ${riskStyle(t.fake_follower_risk)}`}>
              <p className="text-[10px] uppercase tracking-widest font-bold opacity-70">Fake Follower Risk</p>
              <div className="flex items-center gap-2">
                {t.fake_follower_risk === 'Low' ? <CheckCircle size={16}/> : <AlertTriangle size={16}/>}
                <span className="font-black text-base">{t.fake_follower_risk}</span>
              </div>
            </div>
            <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">Sentiment</p>
              <p className={`font-black text-base ${sentColor}`}>{(t.sentiment_score * 100).toFixed(0)}%</p>
              <div className="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all" style={{ width: `${t.sentiment_score * 100}%` }} />
              </div>
            </div>
          </div>

          {/* Audience */}
          <Section title="Audience">
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Followers"  value={fmtNum(t.followers)} />
              <Stat label="Following"  value={fmtNum(t.following)} />
              <Stat label="F/F Ratio"  value={t.follower_ratio.toFixed(0)} sub="higher = better" />
            </div>
          </Section>

          {/* Engagement */}
          <Section title="Engagement Quality">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Avg ER%" value={`${Number(t.avg_engagement).toFixed(2)}%`} sub="median across posts" />
              <Stat label="Comments/Likes" value={t.comments_likes_ratio.toFixed(3)} sub="0.05–0.10 = healthy" />
              <Stat label="Total Likes"    value={fmtNum(t.total_likes)} />
              <Stat label="Total Comments" value={fmtNum(t.total_comments)} />
              <Stat label="Total Saves"    value={fmtNum(t.total_saves)} />
              <Stat label="Peak Post Likes" value={fmtNum(t.peak_post_likes)} />
            </div>
          </Section>

          {/* Video / Reels */}
          <Section title="Video & Reel Performance">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Total Views"       value={fmtNum(t.total_video_views)} />
              <Stat label="Avg Views/Video"   value={fmtNum(Math.round(t.avg_views_per_video))} />
              <Stat label="Peak Video Views"  value={fmtNum(t.peak_video_views)} />
              <Stat label="Posts/Week"         value={t.posts_per_week.toFixed(1)} sub="posting frequency" />
            </div>
          </Section>

          {/* Content */}
          <Section title="Content Volume">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Total Posts" value={fmtNum(t.total_posts)} />
              <Stat label="IGTV Videos" value={fmtNum(t.igtv_count)} />
            </div>
          </Section>

          {/* AI Intelligence */}
          <Section title="AI Intelligence">
            {t.niche && (
              <div className="mb-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold mb-1">Niche</p>
                <p className="text-white font-semibold">{t.niche}</p>
              </div>
            )}
            {t.audience_vibe && (
              <div className="mb-3 bg-purple-500/10 border border-purple-500/20 rounded-xl p-3">
                <p className="text-[10px] uppercase tracking-widest text-purple-400 font-bold mb-1">Audience Vibe</p>
                <p className="text-slate-300 text-sm">{t.audience_vibe}</p>
              </div>
            )}
            {t.brand_affinity && (
              <div className="mb-3">
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">Brand Affinity</p>
                <div className="flex flex-wrap gap-1.5">
                  {t.brand_affinity.split(',').map(b => (
                    <span key={b} className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-medium">{b.trim()}</span>
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* Tags */}
          <Section title="Tags">
            {t.top_tags && (
              <div className="mb-3">
                <p className="text-[10px] text-slate-500 mb-2">AI Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {t.top_tags.split(',').map(tag => (
                    <span key={tag} className="text-[11px] px-2 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">{tag.trim()}</span>
                  ))}
                </div>
              </div>
            )}
            {t.user_tags && (
              <div>
                <p className="text-[10px] text-slate-500 mb-2">Your Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {t.user_tags.split(',').map(tag => (
                    <span key={tag} className="text-[11px] px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">{tag.trim()}</span>
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* Provenance */}
          <Section title="Scout Info">
            <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
              <div><span className="font-bold text-slate-400">Scouted by:</span><br />{t.scouted_by}</div>
              <div><span className="font-bold text-slate-400">Added:</span><br />{t.created_at?.slice(0, 16)}</div>
            </div>
          </Section>

        </div>
      </div>
    </>
  )
}
