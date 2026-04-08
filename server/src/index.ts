/**
 * Copyright 2026 Pavan Yellathakota
 * Licensed under the Apache License, Version 2.0
 *
 * XIFTY Brain — Edge Orchestrator v2
 * Deep talent telemetry: Apify + DeepSeek → Cloudflare D1
 */

import { Hono } from 'hono'
import { cors } from 'hono/cors'

type Bindings = {
  DB: D1Database
  DEEPSEEK_API_KEY: string
  APIFY_API_KEY: string
}

const app = new Hono<{ Bindings: Bindings }>()
app.use('*', cors())

app.get('/', (c) => c.text('XIFTY Brain is Online 🌌 v2 — Full Telemetry'))

// ── Types ─────────────────────────────────────────────────────

interface ApifyPost {
  type?: string
  caption?: string
  likesCount?: number
  commentsCount?: number
  viewsCount?: number   // videos & reels
  savedCount?: number
  timestamp?: string
  hashtags?: string[]
}

interface ApifyProfile {
  username?: string
  fullName?: string
  biography?: string
  profilePicUrl?: string
  externalUrl?: string
  isVerified?: boolean
  isPrivate?: boolean
  isBusinessAccount?: boolean
  businessCategoryName?: string
  followersCount?: number
  followsCount?: number
  postsCount?: number
  latestIgtvVideos?: any[]
  latestPosts?: ApifyPost[]
}

interface TalentRow {
  id: string
  platform: string
  handle: string
  full_name: string | null
  bio: string | null
  profile_pic_url: string | null
  external_url: string | null
  is_verified: number
  is_private: number
  is_business: number
  business_category: string | null
  followers: number
  following: number
  follower_ratio: number
  total_posts: number
  igtv_count: number
  avg_engagement: number
  total_likes: number
  total_comments: number
  total_saves: number
  comments_likes_ratio: number
  total_video_views: number
  avg_views_per_video: number
  peak_video_views: number
  peak_post_likes: number
  posts_per_week: number
  sentiment_score: number
  fake_follower_risk: string
  niche: string | null
  audience_vibe: string | null
  brand_affinity: string | null
  top_tags: string | null
  user_tags: string
  scouted_by: string
}

// ── Analytics helpers ─────────────────────────────────────────

function computeMetrics(profile: ApifyProfile): Omit<TalentRow,
  'id' | 'platform' | 'handle' | 'sentiment_score' | 'fake_follower_risk' |
  'niche' | 'audience_vibe' | 'brand_affinity' | 'top_tags' | 'user_tags' | 'scouted_by'
> {
  const followers  = profile.followersCount  ?? 0
  const following  = profile.followsCount    ?? 0
  const posts      = profile.latestPosts     ?? []

  // ── Per-post signals
  let totalLikes    = 0
  let totalComments = 0
  let totalSaves    = 0
  let totalViews    = 0
  let peakViews     = 0
  let peakLikes     = 0
  const engRates:   number[] = []
  const timestamps: Date[]   = []
  let videoCount    = 0

  for (const p of posts) {
    const likes    = p.likesCount    ?? 0
    const comments = p.commentsCount ?? 0
    const saves    = p.savedCount    ?? 0
    const views    = p.viewsCount    ?? 0

    totalLikes    += likes
    totalComments += comments
    totalSaves    += saves

    if (likes > peakLikes) peakLikes = likes

    if (views > 0) {
      totalViews += views
      videoCount++
      if (views > peakViews) peakViews = views
    }

    if (followers > 0) {
      engRates.push(((likes + comments) / followers) * 100)
    }

    if (p.timestamp) {
      try { timestamps.push(new Date(p.timestamp)) } catch (_) {}
    }
  }

  // Median engagement rate
  engRates.sort((a, b) => a - b)
  const medianEng = engRates.length
    ? engRates[Math.floor(engRates.length / 2)]
    : 0

  // Comments/likes ratio — closer to 0.05–0.10 = healthy authentic
  const commentsLikesRatio = totalLikes > 0
    ? totalComments / totalLikes
    : 0

  // Avg views per video post
  const avgViewsPerVideo = videoCount > 0 ? totalViews / videoCount : 0

  // Posting frequency: span between oldest and newest sampled post
  let postsPerWeek = 0
  if (timestamps.length > 1) {
    timestamps.sort((a, b) => a.getTime() - b.getTime())
    const spanMs  = timestamps[timestamps.length - 1].getTime() - timestamps[0].getTime()
    const spanWks = spanMs / (7 * 24 * 60 * 60 * 1000)
    if (spanWks > 0) postsPerWeek = (timestamps.length - 1) / spanWks
  }

  return {
    full_name:            profile.fullName           ?? null,
    bio:                  profile.biography           ?? null,
    profile_pic_url:      profile.profilePicUrl       ?? null,
    external_url:         profile.externalUrl         ?? null,
    is_verified:          profile.isVerified          ? 1 : 0,
    is_private:           profile.isPrivate           ? 1 : 0,
    is_business:          profile.isBusinessAccount   ? 1 : 0,
    business_category:    profile.businessCategoryName ?? null,
    followers,
    following,
    follower_ratio:       following > 0 ? +(followers / following).toFixed(2) : 0,
    total_posts:          profile.postsCount          ?? 0,
    igtv_count:           profile.latestIgtvVideos?.length ?? 0,
    avg_engagement:       +medianEng.toFixed(4),
    total_likes:          totalLikes,
    total_comments:       totalComments,
    total_saves:          totalSaves,
    comments_likes_ratio: +commentsLikesRatio.toFixed(4),
    total_video_views:    totalViews,
    avg_views_per_video:  +avgViewsPerVideo.toFixed(0),
    peak_video_views:     peakViews,
    peak_post_likes:      peakLikes,
    posts_per_week:       +postsPerWeek.toFixed(2),
  }
}

// ── DeepSeek AI ───────────────────────────────────────────────

async function callDeepSeek(apiKey: string, profile: ApifyProfile, posts: ApifyPost[]) {
  const topPosts = posts.slice(0, 5).map(p => ({
    caption:  p.caption,
    likes:    p.likesCount,
    comments: p.commentsCount,
    views:    p.viewsCount,
  }))

  const prompt = `
You are a senior Influencer Marketing analyst. Perform a comprehensive audit on this Instagram creator for brand partnership suitability.

Profile:
${JSON.stringify({
  bio: profile.biography,
  followers: profile.followersCount,
  following: profile.followsCount,
  verified: profile.isVerified,
  business_category: profile.businessCategoryName,
})}

Top Posts (sample):
${JSON.stringify(topPosts)}

Return ONLY a valid JSON object — no markdown, no explanation:
{
  "sentiment": <0.0–1.0 positivity score>,
  "niche": "<specific content niche, e.g. Sustainable Fashion>",
  "audience_vibe": "<demographic + behavior summary, e.g. Highly engaged South Asian Gen-Z>",
  "brand_affinity": ["<brand1>", "<brand2>", "<brand3>"],
  "top_tags": ["<tag1>", "<tag2>", "<tag3>", "<tag4>", "<tag5>"],
  "fake_follower_risk": "<Low | Medium | High>"
}
`

  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: 'You are an advanced Social Media Auditor. Respond only in JSON.' },
        { role: 'user',   content: prompt },
      ],
      response_format: { type: 'json_object' },
    }),
  })

  const data = await res.json() as any
  try {
    return JSON.parse(data.choices[0].message.content)
  } catch (_) {
    return { sentiment: 0.5, niche: 'Unknown', audience_vibe: '', brand_affinity: [], top_tags: [], fake_follower_risk: 'Unknown' }
  }
}

// ── D1 upsert ─────────────────────────────────────────────────

function buildUpsert(db: D1Database, r: TalentRow) {
  return db.prepare(`
    INSERT INTO talent (
      id, platform, handle,
      full_name, bio, profile_pic_url, external_url,
      is_verified, is_private, is_business, business_category,
      followers, following, follower_ratio,
      total_posts, igtv_count,
      avg_engagement, total_likes, total_comments, total_saves, comments_likes_ratio,
      total_video_views, avg_views_per_video, peak_video_views, peak_post_likes,
      posts_per_week,
      sentiment_score, fake_follower_risk, niche, audience_vibe, brand_affinity, top_tags,
      user_tags, scouted_by, updated_at
    ) VALUES (
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, CURRENT_TIMESTAMP
    )
    ON CONFLICT(id) DO UPDATE SET
      full_name            = excluded.full_name,
      bio                  = excluded.bio,
      profile_pic_url      = excluded.profile_pic_url,
      external_url         = excluded.external_url,
      is_verified          = excluded.is_verified,
      is_private           = excluded.is_private,
      is_business          = excluded.is_business,
      business_category    = excluded.business_category,
      followers            = excluded.followers,
      following            = excluded.following,
      follower_ratio       = excluded.follower_ratio,
      total_posts          = excluded.total_posts,
      igtv_count           = excluded.igtv_count,
      avg_engagement       = excluded.avg_engagement,
      total_likes          = excluded.total_likes,
      total_comments       = excluded.total_comments,
      total_saves          = excluded.total_saves,
      comments_likes_ratio = excluded.comments_likes_ratio,
      total_video_views    = excluded.total_video_views,
      avg_views_per_video  = excluded.avg_views_per_video,
      peak_video_views     = excluded.peak_video_views,
      peak_post_likes      = excluded.peak_post_likes,
      posts_per_week       = excluded.posts_per_week,
      sentiment_score      = excluded.sentiment_score,
      fake_follower_risk   = excluded.fake_follower_risk,
      niche                = excluded.niche,
      audience_vibe        = excluded.audience_vibe,
      brand_affinity       = excluded.brand_affinity,
      top_tags             = excluded.top_tags,
      user_tags            = CASE WHEN excluded.user_tags != '' THEN excluded.user_tags ELSE talent.user_tags END,
      updated_at           = CURRENT_TIMESTAMP
  `).bind(
    r.id, r.platform, r.handle,
    r.full_name, r.bio, r.profile_pic_url, r.external_url,
    r.is_verified, r.is_private, r.is_business, r.business_category,
    r.followers, r.following, r.follower_ratio,
    r.total_posts, r.igtv_count,
    r.avg_engagement, r.total_likes, r.total_comments, r.total_saves, r.comments_likes_ratio,
    r.total_video_views, r.avg_views_per_video, r.peak_video_views, r.peak_post_likes,
    r.posts_per_week,
    r.sentiment_score, r.fake_follower_risk, r.niche, r.audience_vibe, r.brand_affinity, r.top_tags,
    r.user_tags, r.scouted_by
  )
}

// ── Routes ────────────────────────────────────────────────────

// Single scout
app.post('/scout', async (c) => {
  const { platform, handle, user_tags, scouted_by } = await c.req.json()
  const targetPlatform = (platform || 'instagram') as string

  if (!handle) return c.json({ error: 'Missing handle' }, 400)

  const apifyKey    = c.req.header('X-Apify-Key')    || c.env.APIFY_API_KEY
  const deepseekKey = c.req.header('X-DeepSeek-Key') || c.env.DEEPSEEK_API_KEY

  if (!apifyKey) return c.json({ error: 'Apify Key required' }, 401)

  try {
    let actorId = 'apify~instagram-profile-scraper'
    let input: any = { usernames: [handle] }

    if (targetPlatform === 'x') {
      actorId = 'apidojo~twitter-scraper-lite'
      input = { searchQueries: [handle], maxItems: 1 }
    }

    const apifyUrl = `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${apifyKey}`
    const apifyRes = await fetch(apifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    if (!apifyRes.ok) throw new Error(`Apify: ${await apifyRes.text()}`)

    const items = await apifyRes.json() as ApifyProfile[]
    const profile = items[0]
    if (!profile) return c.json({ error: 'Profile not found' }, 404)

    const metrics = computeMetrics(profile)

    let ai = { sentiment: 0.5, niche: '', audience_vibe: '', brand_affinity: [] as string[], top_tags: [] as string[], fake_follower_risk: 'Unknown' }
    if (deepseekKey) ai = await callDeepSeek(deepseekKey, profile, profile.latestPosts ?? [])

    const row: TalentRow = {
      id: `${targetPlatform}-${handle}`,
      platform: targetPlatform,
      handle,
      ...metrics,
      sentiment_score:    ai.sentiment,
      fake_follower_risk: ai.fake_follower_risk,
      niche:              ai.niche     || null,
      audience_vibe:      ai.audience_vibe || null,
      brand_affinity:     ai.brand_affinity?.join(', ') || null,
      top_tags:           ai.top_tags?.join(', ')       || null,
      user_tags:          user_tags || '',
      scouted_by:         scouted_by || 'Anonymous',
    }

    await buildUpsert(c.env.DB, row).run()

    return c.json({ success: true, analytics: row })
  } catch (err: any) {
    return c.json({ error: err.message }, 500)
  }
})

// Batch scout
app.post('/scout-batch', async (c) => {
  const { profiles, scouted_by } = await c.req.json()

  if (!Array.isArray(profiles) || !profiles.length)
    return c.json({ error: 'Missing or empty profiles array' }, 400)

  const apifyKey    = c.req.header('X-Apify-Key')    || c.env.APIFY_API_KEY
  const deepseekKey = c.req.header('X-DeepSeek-Key') || c.env.DEEPSEEK_API_KEY

  if (!apifyKey) return c.json({ error: 'Apify Key required' }, 401)

  try {
    const igProfiles = profiles.filter((p: any) => p.platform === 'instagram')
    const xProfiles  = profiles.filter((p: any) => p.platform === 'x')
    const rows: TalentRow[] = []

    // ── Instagram batch (single Apify run for all handles)
    if (igProfiles.length > 0) {
      const handles  = igProfiles.map((p: any) => p.handle as string)
      const userTagsMap: Record<string, string> = {}
      for (const p of igProfiles) userTagsMap[p.handle] = p.user_tags || ''

      const apifyRes = await fetch(
        `https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?token=${apifyKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usernames: handles }) }
      )

      if (apifyRes.ok) {
        const items = await apifyRes.json() as ApifyProfile[]

        await Promise.all(items.map(async (profile) => {
          if (!profile?.username) return
          const handle  = profile.username
          const metrics = computeMetrics(profile)

          let ai = { sentiment: 0.5, niche: '', audience_vibe: '', brand_affinity: [] as string[], top_tags: [] as string[], fake_follower_risk: 'Unknown' }
          if (deepseekKey) ai = await callDeepSeek(deepseekKey, profile, profile.latestPosts ?? [])

          rows.push({
            id: `instagram-${handle}`,
            platform: 'instagram',
            handle,
            ...metrics,
            sentiment_score:    ai.sentiment,
            fake_follower_risk: ai.fake_follower_risk,
            niche:              ai.niche         || null,
            audience_vibe:      ai.audience_vibe || null,
            brand_affinity:     ai.brand_affinity?.join(', ') || null,
            top_tags:           ai.top_tags?.join(', ')       || null,
            user_tags:          userTagsMap[handle] || '',
            scouted_by:         scouted_by || 'Batch',
          })
        }))
      }
    }

    // ── X/Twitter (individual runs)
    if (xProfiles.length > 0) {
      await Promise.all(xProfiles.map(async (prof: any) => {
        const res = await fetch(
          `https://api.apify.com/v2/acts/apidojo~twitter-scraper-lite/run-sync-get-dataset-items?token=${apifyKey}`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ searchQueries: [prof.handle], maxItems: 1 }) }
        )
        if (!res.ok) return
        const items = await res.json() as any[]
        const result = items[0]
        if (!result) return

        rows.push({
          id: `x-${prof.handle}`,
          platform: 'x',
          handle: prof.handle,
          full_name: result.fullName ?? null,
          bio: result.description ?? null,
          profile_pic_url: result.profilePicUrl ?? null,
          external_url: null,
          is_verified: result.isBlueVerified ? 1 : 0,
          is_private: 0,
          is_business: 0,
          business_category: null,
          followers: result.followersCount ?? 0,
          following: result.followingCount ?? 0,
          follower_ratio: result.followingCount > 0 ? +(result.followersCount / result.followingCount).toFixed(2) : 0,
          total_posts: result.statusesCount ?? 0,
          igtv_count: 0,
          avg_engagement: 0,
          total_likes: 0,
          total_comments: 0,
          total_saves: 0,
          comments_likes_ratio: 0,
          total_video_views: 0,
          avg_views_per_video: 0,
          peak_video_views: 0,
          peak_post_likes: 0,
          posts_per_week: 0,
          sentiment_score: 0,
          fake_follower_risk: 'Unknown',
          niche: null,
          audience_vibe: null,
          brand_affinity: null,
          top_tags: null,
          user_tags: prof.user_tags || '',
          scouted_by: scouted_by || 'Batch',
        })
      }))
    }

    // ── Bulk upsert
    if (rows.length > 0) {
      await c.env.DB.batch(rows.map(r => buildUpsert(c.env.DB, r)))
    }

    return c.json({ success: true, processed: rows.length })
  } catch (err: any) {
    return c.json({ error: err.message }, 500)
  }
})

// Fetch all talent (with optional filters)
app.get('/talent', async (c) => {
  const platform = c.req.query('platform')
  const niche    = c.req.query('niche')

  let sql = 'SELECT * FROM talent WHERE 1=1'
  const binds: string[] = []

  if (platform) { sql += ' AND platform = ?'; binds.push(platform) }
  if (niche)    { sql += ' AND niche LIKE ?';  binds.push(`%${niche}%`) }

  sql += ' ORDER BY followers DESC'

  try {
    const stmt = binds.length
      ? c.env.DB.prepare(sql).bind(...binds)
      : c.env.DB.prepare(sql)
    const { results } = await stmt.all()
    return c.json(results)
  } catch (err: any) {
    return c.json({ error: err.message }, 500)
  }
})

// Fetch single talent profile
app.get('/talent/:id', async (c) => {
  const id = c.req.param('id')
  try {
    const row = await c.env.DB.prepare('SELECT * FROM talent WHERE id = ?').bind(id).first()
    if (!row) return c.json({ error: 'Not found' }, 404)
    return c.json(row)
  } catch (err: any) {
    return c.json({ error: err.message }, 500)
  }
})

// Update user_tags only — without re-scouting
// PATCH /talent/:id/tags  { "user_tags": "fitness, tier-1, beauty" }
app.patch('/talent/:id/tags', async (c) => {
  const id = c.req.param('id')
  const { user_tags } = await c.req.json()

  if (typeof user_tags !== 'string')
    return c.json({ error: 'user_tags must be a string' }, 400)

  try {
    const existing = await c.env.DB.prepare('SELECT id FROM talent WHERE id = ?').bind(id).first()
    if (!existing) return c.json({ error: 'Profile not found' }, 404)

    await c.env.DB.prepare(
      'UPDATE talent SET user_tags = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).bind(user_tags.trim(), id).run()

    return c.json({ success: true, id, user_tags: user_tags.trim() })
  } catch (err: any) {
    return c.json({ error: err.message }, 500)
  }
})

export default app
