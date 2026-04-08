/**
 * Copyright 2026 Pavan Yellathakota — Apache 2.0
 * XIFTY Talent OS — Shared Types
 */

export interface Talent {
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
  created_at: string
  updated_at: string
}

export type SortKey = keyof Talent
export type SortDir = 'asc' | 'desc'
export type RiskLevel = 'All' | 'Low' | 'Medium' | 'High' | 'Unknown'
export type Platform  = 'all' | 'instagram' | 'x' | 'facebook'
export type View      = 'vault' | 'settings'
