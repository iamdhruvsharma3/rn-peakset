# PeakSet AI Nutrition Worker

This Cloudflare Worker holds the NVIDIA API key and proxies only explicit meal-estimation requests from PeakSet. It does not store meals, images, workout history, or request logs.

## One-time deployment

From this directory, run:

```bash
npm install
npx wrangler login
npx wrangler deploy
npx wrangler secret put NVIDIA_API_KEY
```

`wrangler login` opens Cloudflare’s browser sign-in. `NVIDIA_API_KEY` is pasted into Cloudflare’s encrypted secret prompt; do not add it to `.env`, `app.json`, or the app source code.

After deployment, Wrangler prints an address resembling:

```text
https://peakset-ai-nutrition.<your-subdomain>.workers.dev
```

Set the app’s public endpoint for its build environment to:

```text
EXPO_PUBLIC_AI_NUTRITION_ENDPOINT=https://peakset-ai-nutrition.<your-subdomain>.workers.dev/nutrition/estimate
```

## Test it

```bash
curl -X POST 'https://peakset-ai-nutrition.<your-subdomain>.workers.dev/nutrition/estimate' \
  -H 'content-type: application/json' \
  --data '{"description":"banana shake with 2 bananas and 200 ml whole milk"}'
```

The Worker tries `nvidia/nemotron-3-ultra-550b-a55b` for text first, then falls back to `nvidia/nemotron-3-nano-30b-a3b` if the free Ultra queue fails to respond within eight seconds. It uses `nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-NVFP4` for photos. These values can be changed in `wrangler.jsonc` without touching the mobile app.

NVIDIA's free development endpoints may occasionally be throttled or slow. The Worker limits text estimation to 20 seconds total across its primary and fallback models, then returns PeakSet's normal manual-entry fallback rather than leaving the food form loading.

The deployed testing Worker permits 20 AI estimates per hashed IP address each day. This protects the shared free quota, but it is not user authentication; add real account/device authentication before public distribution.

## Before inviting external testers

The development Worker deliberately has no user authentication. Deploying it gives every app installation access to the same API quota. Before a public beta, add app/user authentication plus durable rate limiting, or restrict the Worker to a tightly controlled test build.
