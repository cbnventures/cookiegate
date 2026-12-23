---
package: "cookiegate"
category: added
bump: minor
---

The Worker now limits each visitor (one IPv4 address, or one IPv6 /64 network) to 300 requests per minute, counted together across consent records (`POST /v1/consent`) and banner views (`POST /v1/banner-shown`), using a Cloudflare Workers Rate Limiting binding named `CONSENT_RATE_LIMITER` that `npx cookiegate deploy` adds to the generated `wrangler.toml`. Requests from origins no banner allows are refused before they count. Over the limit, the Worker answers `429 Too Many Requests` and saves nothing; the banner keeps working and the visitor's choice still applies on the page, but it isn't added to the consent log. The limit key is a SHA-256 hash of the visitor's IP address. CookieGate never writes the address or the hash to KV or logs. Redeploy to add the limit to an existing Worker. A request is not limited if it has no visitor IP address or the limiter is unavailable.
