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
 * XIFTY Brain: The Edge Orchestrator
 */

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { ApifyClient } from 'apify-client'

type Bindings = {
  DB: D1Database
  GEMINI_API_KEY: string
  APIFY_API_KEY: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('*', cors())

app.get('/', (c) => c.text('XIFTY Brain is Online 🌌'))

// Scout endpoint: Receives profile info, scrapes, analyzes, and saves to D1
app.post('/scout', async (c) => {
  const { platform, handle, url, scouted_by } = await c.req.json()
  
  if (!platform || !handle) {
    return c.json({ error: 'Missing platform or handle' }, 400)
  }

  const apifyKey = c.req.header('X-Apify-Key') || c.env.APIFY_API_KEY
  if (!apifyKey) return c.json({ error: 'Apify Key required' }, 401)

  const client = new ApifyClient({ token: apifyKey })

  try {
    console.log(`🚀 Starting Apify Actor for ${handle} on ${platform}...`)
    
    // 1. Determine Actor based on platform
    let actorId = ''
    let input: any = {}

    if (platform === 'x') {
      actorId = 'apidojo/twitter-scraper-lite'
      input = { searchQueries: [handle], maxItems: 1 }
    } else if (platform === 'instagram') {
      actorId = 'apify/instagram-profile-scraper'
      input = { usernames: [handle] }
    } else if (platform === 'facebook') {
      actorId = 'apify/facebook-pages-scraper'
      input = { facebookUrls: [url] }
    } else {
      return c.json({ error: 'Unsupported platform' }, 400)
    }

    // 2. Run Actor and wait for finish (as per user reference)
    const run = await client.actor(actorId).call(input)
    
    // 3. Load data from dataset
    const { items } = await client.dataset(run.defaultDatasetId).listItems()
    const result = items[0] as any // Get first item

    if (!result) return c.json({ error: 'No data returned from scraper' }, 404)

    // 4. Transform into talent schema
    const followers = result.followersCount || result.followers || 0
    const engagement = 0 // Simulating engagement for now
    const sentiment = 0 // Sentiment analysis via Gemini would follow here

    // 5. Save to D1
    await c.env.DB.prepare(`
      INSERT INTO talent (id, platform, handle, followers, avg_engagement, sentiment_score, top_tags, scouted_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        followers = excluded.followers,
        avg_engagement = excluded.avg_engagement,
        sentiment_score = excluded.sentiment_score
    `).bind(
      `${platform}-${handle}`,
      platform,
      handle,
      followers,
      engagement,
      sentiment,
      '', // top_tags
      scouted_by || 'Anonymous'
    ).run()

    return c.json({ success: true, data: result })
  } catch (err: any) {
    console.error('Apify Error:', err)
    return c.json({ error: err.message }, 500)
  }
})

// Fetch all scouted talent
app.get('/talent', async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM talent ORDER BY created_at DESC').all()
    return c.json(results)
  } catch (err: any) {
    return c.json({ error: err.message }, 500)
  }
})

export default app
