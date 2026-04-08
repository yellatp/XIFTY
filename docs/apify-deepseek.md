# API Keys: Apify and DeepSeek

XIFTY uses two external APIs for its intelligence pipeline. Both follow a BYOK (Bring Your Own Key) model. Your keys are never stored by XIFTY or shared with third parties.

---

## Apify: The Scraper

Apify provides the social media scraping actors that fetch raw profile data.

### Get Your API Key

1. Sign up at [apify.com](https://apify.com) (free plan available)
2. Go to **Settings -> Integrations**
3. Copy your **Personal API Token**

### Integrated Actors

| Platform | Actor | What It Fetches |
| :--- | :--- | :--- |
| Instagram | `apify/instagram-profile-scraper` | Bio, followers, following, post count, latest posts, engagement data |
| X (Twitter) | `apidojo/twitter-scraper-lite` | Profile info, tweet metrics, follower/following counts |
| Facebook | `apify/facebook-pages-scraper` | Page analytics, engagement, post data |

### What XIFTY Extracts from Apify Output

From the `latestPosts` array, XIFTY computes:

- Median engagement rate (likes + comments / followers)
- Comments-to-likes ratio
- Total video views across recent posts
- Average views per video
- Peak video views (single post)
- Peak post likes
- Posts per week (posting frequency)

### Free Tier Limitations

On Apify's free plan:

- Actors have limited compute units per month
- Some fields (e.g., reel viewsCount, savedCount) may return `0` when scraping large public accounts. This is a platform-level restriction, not a XIFTY bug.
- For high-volume production use, upgrade to an Apify paid plan

---

## DeepSeek: The AI Analyst

DeepSeek provides the AI reasoning layer that transforms raw scraped data into actionable intelligence.

### Get Your API Key

1. Sign up at [platform.deepseek.com](https://platform.deepseek.com)
2. Go to **API Keys** in the dashboard
3. Create a new key and copy it

### What DeepSeek Analyzes

For each scouted profile, XIFTY sends a structured prompt containing the creator's bio, follower count, engagement metrics, recent hashtags, and post frequency. DeepSeek returns:

| Field | Description |
| :--- | :--- |
| `niche` | Primary content category (e.g., "Space Exploration and Government Science Communication") |
| `audience_vibe` | Audience persona description |
| `brand_affinity` | 4-6 brand suggestions that align with the creator's audience |
| `fake_follower_risk` | `Low`, `Medium`, or `High` based on engagement patterns |
| `top_tags` | Core content themes extracted from post data |
| `sentiment_score` | Float from -1.0 to +1.0 representing overall content positivity |

### Cost

DeepSeek is significantly cheaper than OpenAI for equivalent tasks. A full profile analysis typically costs less than $0.001 per call. See [DeepSeek pricing](https://platform.deepseek.com/docs/pricing) for current rates.

---

## Key Management

### Production (Recommended)

Store keys as Cloudflare Worker secrets. They are encrypted at rest and injected at runtime:

```bash
cd server
npx wrangler secret put APIFY_API_KEY
npx wrangler secret put DEEPSEEK_API_KEY
```

### Local Development

Create `server/.dev.vars` (this file is gitignored):

```
APIFY_API_KEY=apify_api_xxxxxxxxxxxxxxxxxxxx
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx
```

### BYOK via Desktop App

Keys can also be entered in the XIFTY Desktop App under **Settings**. When provided this way, they are passed as request headers (`X-Apify-Key`, `X-DeepSeek-Key`) per request, rather than stored on the worker.

---

## Testing the Pipeline

Once keys are configured, verify the full pipeline:

```bash
# From server/
node test-run.js
```

Expected output: 5 passing tests covering health check, single scout, batch scout, talent retrieval, and tag update.
