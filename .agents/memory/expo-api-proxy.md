---
name: Expo API proxy architecture
description: How the FaceIt Expo app reaches the api-server at runtime (dev and production)
---

## Rule
The Replit proxy routes ALL external browser/native traffic to the Expo artifact's `$PORT`. The api-server is NOT externally accessible by URL path — it only listens on localhost:8080 internally.

**Fix used:** A thin Node.js proxy (`server/dev-proxy.mjs`) runs on `$PORT` and:
- Routes `/api/*` → localhost:8080 (api-server)
- Routes everything else → Expo Metro on `PORT+1`
- Proxies WebSocket upgrades to Metro (for HMR)
- Strips `origin`/`referer` headers forwarded to Metro (Expo's CorsMiddleware rejects unknown origins)

`server/start-dev.js` spawns both the proxy and Expo Metro as child processes, handles SIGTERM forwarding.

**Why:** The Expo web bundle (browser) fetches `https://{REPLIT_DEV_DOMAIN}/api/...` — this goes through Replit proxy → our proxy server → api-server. Same URL works for native iOS (Expo Go), since the native client makes real HTTP requests to the same domain.

**How to apply:** Whenever the Expo app needs to reach the api-server from the browser or native client, use `https://${process.env.EXPO_PUBLIC_DOMAIN}/api` as the base URL. Do NOT use `/api-server/api` — the proxy handles stripping the prefix.
