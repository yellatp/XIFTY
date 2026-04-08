/**
 * XIFTY Brain — v2 local smoke test
 * Run:  node test-run.js
 * Requires: wrangler dev running on port 8787
 */

const BASE = process.env.WORKER_URL || 'https://your-worker.your-subdomain.workers.dev'
const HEADERS = {
  'Content-Type': 'application/json',
  'X-Apify-Key':    process.env.APIFY_API_KEY    || 'apify_api_xxxxxxxxxxxxxxxxxxxx',
  'X-DeepSeek-Key': process.env.DEEPSEEK_API_KEY || 'sk-xxxxxxxxxxxxxxxxxxxxxxxx',
}

const printSection = (label) => console.log(`\n${'─'.repeat(50)}\n🔷 ${label}\n${'─'.repeat(50)}`)

// ── 1. Health check
const testHealth = async () => {
  printSection('Health Check')
  const res = await fetch(`${BASE}/`)
  console.log('Status:', res.status, await res.text())
}

// ── 2. Single scout (Instagram)
const testSingleScout = async () => {
  printSection('Single Scout — humansofny')
  const res = await fetch(`${BASE}/scout`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({
      handle: 'humansofny',
      platform: 'instagram',
      user_tags: 'storytelling, new-york, tier-1',
      scouted_by: 'Test Script v2',
    }),
  })
  const data = await res.json()
  console.log('Status:', res.status)
  if (data.analytics) {
    const a = data.analytics
    console.log(`✅ Handle      : @${a.handle}`)
    console.log(`   Full name   : ${a.full_name}`)
    console.log(`   Followers   : ${a.followers?.toLocaleString()}`)
    console.log(`   Following   : ${a.following}`)
    console.log(`   F/F Ratio   : ${a.follower_ratio}`)
    console.log(`   Total posts : ${a.total_posts}`)
    console.log(`   Avg ER%     : ${a.avg_engagement}`)
    console.log(`   Total likes : ${a.total_likes}`)
    console.log(`   Total views : ${a.total_video_views}`)
    console.log(`   Peak views  : ${a.peak_video_views}`)
    console.log(`   Posts/week  : ${a.posts_per_week}`)
    console.log(`   Niche       : ${a.niche}`)
    console.log(`   Audience    : ${a.audience_vibe}`)
    console.log(`   Brands      : ${a.brand_affinity}`)
    console.log(`   Risk        : ${a.fake_follower_risk}`)
    console.log(`   Tags (AI)   : ${a.top_tags}`)
    console.log(`   Tags (you)  : ${a.user_tags}`)
    console.log(`   Sentiment   : ${a.sentiment_score}`)
    console.log(`   Verified    : ${a.is_verified ? 'Yes' : 'No'}`)
    console.log(`   Business    : ${a.is_business ? 'Yes' : 'No'}`)
  } else {
    console.error('❌ Response:', JSON.stringify(data, null, 2))
  }
}

// ── 3. Batch scout
const testBatch = async () => {
  printSection('Batch Scout — 2 profiles')
  const res = await fetch(`${BASE}/scout-batch`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({
      profiles: [
        { platform: 'instagram', handle: 'natgeo',     user_tags: 'photography, nature' },
        { platform: 'instagram', handle: 'nasa',        user_tags: 'science, space'       },
      ],
      scouted_by: 'Test Script v2 Batch',
    }),
  })
  const data = await res.json()
  console.log('Status:', res.status, `| Processed: ${data.processed ?? 'N/A'}`)
  if (data.error) console.error('❌', data.error)
}

// ── 4. Fetch talent list
const testFetch = async () => {
  printSection('GET /talent')
  const res = await fetch(`${BASE}/talent`)
  const data = await res.json()
  console.log(`Total records: ${Array.isArray(data) ? data.length : 'error'}`)
  if (Array.isArray(data) && data[0]) {
    console.log('First record keys:', Object.keys(data[0]).join(', '))
  }
}

// ── 5. PATCH tags
const testPatchTags = async () => {
  printSection('PATCH /talent/instagram-humansofny/tags')
  const res = await fetch(`${BASE}/talent/instagram-humansofny/tags`, {
    method: 'PATCH',
    headers: HEADERS,
    body: JSON.stringify({ user_tags: 'storytelling, documentary, tier-1, brand-safe' }),
  })
  const data = await res.json()
  console.log('Status:', res.status, JSON.stringify(data))
}

// Run all
;(async () => {
  try {
    await testHealth()
    await testSingleScout()
    await testBatch()
    await testFetch()
    await testPatchTags()
    console.log('\n✅ All tests complete.\n')
  } catch (e) {
    console.error('❌ Fatal:', e.message)
  }
})()
