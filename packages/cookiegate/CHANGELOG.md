# cookiegate

## 1.0.0 - 2026-12-13

### ADDED
- Use the cookiegate or cg CLI to configure, validate and deploy multiple Workers.
- Serve configurable cookie banners from Cloudflare Workers with regional consent rules, Global Privacy Control support and consent logs.
- Enable optional tags on eligible fresh opt-out visits with `opt_out_default_on` (off by default). Return a cleanup function from `onConsent` to stop active integrations on revocation.
