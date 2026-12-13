# cookiegate

## 1.0.2 - 2026-12-13

### UPDATED
- Use `npx cookiegate` across CLI guidance, generated worker comments, and documentation examples while keeping global installation optional.
- Align dependency pins, TypeScript project configs, Vitest settings, and ESLint ignores with Nova conventions.

### ADDED
- Fail-closed CookieGate consent gating for documentation analytics when the CookieGate endpoint and banner ID are configured.

## 1.0.1 - 2026-12-13

### UPDATED
- Align package metadata, TypeScript project configs, and GitHub publish workflows with Nova conventions for OIDC Trusted Publishing and Cloudflare Pages docs deployment.

### ADDED
- Include the MIT LICENSE file and package verification script in the published npm package.

## 1.0.0 - 2026-12-13

### ADDED
- Use the cookiegate or cg CLI to configure, validate and deploy multiple Workers.
- Serve configurable cookie banners from Cloudflare Workers with regional consent rules, Global Privacy Control support and consent logs.
- Enable optional tags on eligible fresh opt-out visits with `opt_out_default_on` (off by default). Return a cleanup function from `onConsent` to stop active integrations on revocation.
