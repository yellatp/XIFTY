/**
 * Copyright 2026 Pavan Yellathakota — Apache 2.0
 * XIFTY Export Engine — CSV + HTML
 */

import type { Talent } from './types'

const fmt = (v: unknown) => (v == null ? '' : String(v))
const fmtNum = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M`
  : n >= 1_000   ? `${(n / 1_000).toFixed(1)}K`
  : String(n)

// ── CSV ───────────────────────────────────────────────────────
const CSV_COLS: (keyof Talent)[] = [
  'id', 'platform', 'handle', 'full_name',
  'followers', 'following', 'follower_ratio',
  'total_posts', 'avg_engagement',
  'total_likes', 'total_comments', 'total_saves', 'comments_likes_ratio',
  'total_video_views', 'avg_views_per_video', 'peak_video_views', 'peak_post_likes',
  'posts_per_week',
  'sentiment_score', 'fake_follower_risk', 'niche', 'audience_vibe',
  'brand_affinity', 'top_tags', 'user_tags',
  'is_verified', 'is_business', 'business_category',
  'scouted_by', 'created_at', 'updated_at',
]

export function exportCSV(data: Talent[], filename = 'xifty-talent') {
  const escape = (s: string) => `"${s.replace(/"/g, '""')}"`
  const header = CSV_COLS.join(',')
  const rows = data.map(t =>
    CSV_COLS.map(k => escape(fmt(t[k]))).join(',')
  )
  trigger([header, ...rows].join('\n'), `${filename}.csv`, 'text/csv')
}

// ── HTML ──────────────────────────────────────────────────────
export function exportHTML(data: Talent[], filename = 'xifty-talent-report') {
  const riskColor = (r: string) =>
    r === 'Low' ? '#22c55e' : r === 'Medium' ? '#f59e0b' : r === 'High' ? '#ef4444' : '#94a3b8'

  const rows = data.map(t => `
  <tr>
    <td>${fmt(t.handle)}</td>
    <td>${fmt(t.platform)}</td>
    <td>${fmtNum(t.followers)}</td>
    <td>${Number(t.avg_engagement).toFixed(2)}%</td>
    <td>${fmt(t.niche)}</td>
    <td style="color:${riskColor(t.fake_follower_risk)};font-weight:700">${fmt(t.fake_follower_risk)}</td>
    <td>${fmtNum(t.total_video_views)}</td>
    <td>${fmt(t.brand_affinity)}</td>
    <td>${fmt(t.user_tags)}</td>
    <td>${fmt(t.created_at).slice(0, 10)}</td>
  </tr>`).join('')

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>XIFTY Talent Report — ${new Date().toLocaleDateString()}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;padding:32px}
    h1{font-size:28px;font-weight:900;background:linear-gradient(135deg,#6366f1,#a855f7,#ec4899);
       -webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:4px}
    .meta{color:#64748b;font-size:13px;margin-bottom:32px}
    table{width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px;overflow:hidden}
    thead{background:#0f172a}
    th{padding:12px 16px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;
       letter-spacing:.1em;color:#64748b;border-bottom:1px solid #334155}
    td{padding:12px 16px;font-size:13px;border-bottom:1px solid #1e293b;vertical-align:top}
    tr:hover td{background:#334155}
    .footer{margin-top:32px;font-size:11px;color:#475569;text-align:center}
  </style>
</head>
<body>
  <h1>XIFTY Talent Report</h1>
  <p class="meta">Generated ${new Date().toUTCString()} · ${data.length} creators</p>
  <table>
    <thead>
      <tr>
        <th>Handle</th><th>Platform</th><th>Followers</th><th>Avg ER%</th>
        <th>Niche</th><th>Risk</th><th>Video Views</th>
        <th>Brand Affinity</th><th>Your Tags</th><th>Scouted</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="footer">XIFTY Talent OS · xifty-brain.pavan-yellathakota-ds.workers.dev · Apache 2.0</p>
</body>
</html>`

  trigger(html, `${filename}.html`, 'text/html')
}

function trigger(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
