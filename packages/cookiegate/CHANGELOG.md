# cookiegate

## 2.3.3 - 2027-01-02

### FIXED
- Store each consent log record under its own KV key to prevent concurrent write races while keeping legacy bucket records readable.
- Cap /v1/consent request bodies at 16 KiB and reject larger payloads with HTTP 413.

## 2.3.2 - 2027-01-01

### UPDATED
- Nova and Docusaurus Preset Nova to 0.71.1.
- The documentation site uses refreshed logos, favicons, and brand artwork.

## 2.3.1 - 2026-12-26

### UPDATED
- Nova and Docusaurus Preset Nova to 0.70.2.
- The documentation site now publishes unified Terms of Use (/terms/) and Privacy Policy (/privacy/) addendum pages, links to them from the footer and cookie banner, and redirects /website-privacy/ to /privacy/.

## 2.3.0 - 2026-12-25

### FIXED
- Render safe same-origin root-relative Markdown links (such as `[App Privacy Policy Addendum](/privacy-policy/)`) inside the embedded privacy policy modal instead of leaving them as raw text. Links resolve against the host site's origin and open in a new tab like `https://` links. Protocol-relative paths (`//...`), backslashes, whitespace, control characters, and opaque or non-HTTP(S) origins stay plain text, and the standalone Worker policy page at `/v1/banners/:id/privacy-policy` keeps root-relative links as plain text so they never point at the Worker origin.

### ADDED
- Honor Global Privacy Control (GPC) only in the regions you list. Set `honor_gpc_regions` on a banner to ISO country or country-region codes such as `US-CT` and turn `honor_gpc` off (`npx cookiegate banner edit --id <id> --no-honor-gpc --honor-gpc-regions US-CT`, or the interactive menu). Visitors in those regions whose browser sends GPC get the same handling as `honor_gpc: true`: every optional tag stays off with its switch locked, an earlier Accept is set aside until GPC is turned off, and a visitor without a saved choice is logged as `method: "default"`, `reason: "gpc"`. Other visitors are not affected. A country code such as `US` also covers `US-CT`. When the location is unknown, `unknown_region_mode` decides: `"opt-in"` honors GPC and `"opt-out"` doesn't. With `honor_gpc: true`, GPC still applies everywhere and the CLI warns that the list is ignored. The list is empty by default, and setting it doesn't ask returning visitors again.

## 2.2.0 - 2026-12-24

### ADDED
- Count visitors who see the banner and leave without choosing. Turn on `log_banner_shown` for a banner (`npx cookiegate banner edit --id <id> --log-banner-shown`, off by default) and the banner sends a `banner_shown` event the first time it appears to a visitor without a saved choice, at most once per page load. It is only sent where the banner runs in opt-out mode: never to visitors who must opt in, including unknown locations that fall back to opt-in, and the Worker drops any that arrive from them. It is also not sent after a choice, when Global Privacy Control applies (the Worker drops those too), on `disabledUrls` pages, or from automated browsers, and the CLI warns when a banner turns it on but asks every visitor to opt in. The event carries the policy version, coarse country and region, and a random ID made in memory that a choice on the same page reuses. It has no IP address, user agent or cookies, so the data is pseudonymous. The page path (no query string or fragment) is stored only when you also turn on `log_banner_shown_path` (`--log-banner-shown-path`, off by default). Turning it off later hides paths already stored. Views expire after `settings.banner_shown_retention_days` (`--banner-shown-retention-days`, default 90 days, at most 395), separate from consent records. The event sets no cookie and adds nothing to browser storage. `npx cookiegate logs shown` and the interactive menu (Consent Logs → Banner Views by Week) show views, choices and views with no choice by week. Each counted view is one KV write and shares the KV write quota with consent records.
- The Worker now limits each visitor (one IPv4 address, or one IPv6 /64 network) to 300 requests per minute, counted together across consent records (`POST /v1/consent`) and banner views (`POST /v1/banner-shown`), using a Cloudflare Workers Rate Limiting binding named `CONSENT_RATE_LIMITER` that `npx cookiegate deploy` adds to the generated `wrangler.toml`. Requests from origins no banner allows are refused before they count. Over the limit, the Worker answers `429 Too Many Requests` and saves nothing; the banner keeps working and the visitor's choice still applies on the page, but it isn't added to the consent log. The limit key is a SHA-256 hash of the visitor's IP address. CookieGate never writes the address or the hash to KV or logs. Redeploy to add the limit to an existing Worker. A request is not limited if it has no visitor IP address or the limiter is unavailable.

## 2.1.0 - 2026-12-22

### ADDED
- Show the banner in the middle of the page with `position: "center"`. It opens as a centered card over a dimmed backdrop. On a dismissible banner, clicking the backdrop or pressing Escape closes it without saving a choice, the same as Dismiss; with `dismissible: false` it stays open until the visitor makes a choice. Change the card width with the `--cg-center-max-width` CSS variable (default `576px`). `npx cookiegate init`, `banner add`, `banner edit` (`--position center`) and the interactive menu now offer Center, and `#cookiegate-root` carries `data-cg-position="center"`.
- Embedded privacy policies now render Markdown tables and inline code in the policy popup instead of raw Markdown. Pipe tables with a header row and a `| --- |` row show as real tables (up to 32 columns and 300 rows), with `:---:`-style column alignment, `\|` for a pipe inside a cell, and bold, links and code working inside cells. Email links such as `[privacy@example.com](mailto:privacy@example.com)` now work too, in text and in tables, and open the visitor's email app; a link with `?subject=` or other extras shows as plain text. The policy page at `/v1/banners/:id/privacy-policy` now renders the same Markdown as the popup instead of plain paragraphs when the policy has a `last_updated` date. Wide tables scroll sideways on narrow screens. Text in backticks shows as code, exactly as written. HTML in tables and code still shows as plain text.

## 2.0.0 - 2026-12-17

### UPDATED
- Banner description and blocking metadata to omit the entity_name prefix and Required suffix

### ADDED
- Same-domain blocking banner warning in validate and deploy, plus declarative data-policy-element JSON script pass-through with optional lastUpdated

### REMOVED
- Banner terms_url, the --terms-url CLI flag, terms_link, and required_label from the schema, Worker, CLI, built-in locales, and docs

## 1.2.0 - 2026-12-17

### FIXED
- A blocking banner (`dismissible: false`) now stays open until the visitor makes a choice. Before, Chrome closed it after a few presses of Escape, which let visitors use the page without choosing; no choice was recorded. Accept all, Reject all and Save preferences also now record a choice only for a real visitor click or key press, so a page script or automation tool calling `.click()` on them no longer saves a choice for the visitor.
- Blocking banners (`dismissible: false`) now open with keyboard focus on the banner title instead of the Privacy Policy link, so the link no longer shows a focus outline before anyone presses a key. When the banner redraws, for example after opening Preferences or changing the page language, focus returns to the same button or toggle, or to the title if that control is gone.
- Banners using the default description no longer say "You can reject all" when Reject all is hidden on both the first screen and inside Preferences for that visitor. Instead, the banner shows "You can turn each one on or off in Preferences." (localized across all 36 built-in languages). Custom descriptions are left unchanged.
- A banner reopened from your site's privacy choices link no longer disappears when someone presses Preferences to close the settings list. Before, it vanished whenever a choice was already saved. It now stays open until the visitor makes a choice (or presses Dismiss on a dismissible banner).

### ADDED
- Choose where Reject all appears on the first screen and inside Preferences separately. `reject_all` now takes an object, for example `{ "first_screen": "as-required", "preferences": "never" }`, where each key is `"always"`, `"as-required"` (only in regions that need it) or `"never"`. A missing key comes from the preset. The older values `"always"`, `"as-required"` and `"preferences-only"` still work and mean exactly what they did, so existing banners look the same. `npx cookiegate banner add` and `banner edit` take `--reject-all-first-screen` and `--reject-all-preferences`, `--reject-all` still works as a shorthand for both, and the interactive menu asks about each one. Configs written by the CLI now use the object form. `validate` and `deploy` warn when both keys are `"never"`, and when `first_screen` is `"never"` while `reject_all_regions` is set.

## 1.1.0 - 2026-12-15

### UPDATED
- Action needed: move `CLOUDFLARE_API_TOKEN`, `COOKIEGATE_ADMIN_TOKEN`, and other secrets into the `.env` next to each worker's `config.json`. CookieGate now reads and saves `CLOUDFLARE_API_TOKEN`, `COOKIEGATE_ADMIN_TOKEN`, and other secrets only in the `.env` next to the active `config.json`, then the shell. Tokens in a project folder `.env`, a project root `.env`, or the shared `~/.config/cookiegate/.env` are no longer used for a worker. When the shared `.env` still has a key that the worker's `.env` lacks, CookieGate prints a one-line reminder with both file paths (never the value).
- Read `COOKIEGATE_ADMIN_TOKEN` for `npx cookiegate logs` from the `.env` next to `config.json` before the shell, so an exported variable no longer overrides that `.env` value. To use a different token, change it in that `.env`.
- New setups now keep consent logs for 365 days instead of 1,095, matching the common 12-month period for consent logs. Raise `settings.log_retention_days` if you need proof of consent for longer, such as a 2- to 3-year legal claims window. Banners also ask again once a saved choice is older than the new per-banner `consent_max_age_days` (default 365, the common 12-month renewal period). Choices saved before this release have no date, so those visitors are asked again once. An expired choice is removed from the visitor's browser when the banner finds it. `validate` and `deploy` now warn when `settings.log_retention_days` is shorter than a banner's `consent_max_age_days`, because consent records can then be deleted before the consent they prove has expired. Set it with `--consent-max-age-days <days>` on `npx cookiegate banner add` or `banner edit`, or in the interactive menu. The default `opt_in_regions` list now also includes `CH` (Switzerland), since Google's and Microsoft Clarity's consent rules cover the EEA, the UK and Switzerland. Configs that already set `log_retention_days` or `opt_in_regions` keep their values.
- The `npx cookiegate` menu now uses the same wording as the other CBN Ventures Worker apps. The main menu is Manage Banners, Consent Logs, Settings, Deploy, Switch Worker Folder, Manage Worker Folders and Exit. Validate Config and Generate wrangler.toml are no longer separate menu items, because Deploy already checks `config.json`, prints every banner and config warning, and generates `wrangler.toml` before it uploads. Run `npx cookiegate validate` or `npx cookiegate generate` to do either on its own. Manage Banners now lists Add, List, Edit, Remove and Show Embed Snippet. Its banner pickers, and the menus, end with Go back. Prompts end with a colon. The worker folder picker names each worker folder, shows the full path for other folders, marks the current one, and lets you go back without switching. Moving old config files into a worker folder now uses the same wording as the menu item.
- The page at the Worker's root address now uses the same card layout as Mailmask, Reverse Proxy for ntfy and Branded Short Links. It shows the CookieGate logo, a line saying this Worker serves the consent banner for your sites, a "Serving banners" badge, a Documentation link to https://cookiegate.cbnventures.io/, a GitHub link and the "A CBN Ventures project" footer, in CookieGate's rose colors. The page no longer lists the Worker's API addresses. Like the other apps, the page is always dark and no longer follows the visitor's light or dark setting. The security headers are unchanged, and the page still loads nothing from other sites.

### FIXED
- `npx cookiegate deploy` now accepts account API tokens (made under **Manage account > Account API tokens** in the Cloudflare dashboard). Before, it only checked user tokens and called every account token invalid. A token also has to be active now: a disabled or expired token is rejected before deploy starts.
- Wrangler now runs from the folder that holds each worker's `wrangler.toml`, so a `.env` or `.env.local` in the folder you run CookieGate from can no longer redirect your Cloudflare API token or mix another worker's values in. CookieGate ignores `NODE_OPTIONS` and other `NODE_*` keys in a worker's `.env` when loading it, and prints the key and file path (never the value). New worker folders, the first-run `default` folder, migrated folders and `~/.config/cookiegate/` are created readable only by you. Folders made by older versions keep their permissions. Leftover temp files from an interrupted save are cleaned up. `.env` values are now read exactly the way they are loaded: a value in quotes can contain `#` and be followed by a `# comment`, while `export KEY=value` lines are ignored.

### ADDED
- Style each banner design or position from your site: the `#cookiegate-root` host element now carries `data-cg-design` (`docs-native`, `minimal-bar`, `floating-card`, or `frosted-glass`) and `data-cg-position` (`bottom-right`, `bottom-left`, or `bottom-bar`), set to the values the banner uses and kept current when it redraws. For example, target `[id="cookiegate-root"][data-cg-design="frosted-glass"]::part(card)`.
- You can deploy CookieGate without a domain of your own. Leave `settings.base_domain` empty and `npx cookiegate deploy` publishes the Worker at your free `https://<worker_name>.<your-subdomain>.workers.dev` address and prints the live URL when it finishes. CookieGate finds your Cloudflare account through the API token. To choose the account yourself, set `CLOUDFLARE_ACCOUNT_ID` in the `.env` next to `config.json`; otherwise deploy uses the only account the token reaches or lets you pick one from a list in the interactive menu. If your account has no workers.dev subdomain yet, deploy stops before uploading anything and links to the page where you register one. `npx cookiegate snippet` and `npx cookiegate logs` use the saved workers.dev URL when no custom domain is set, and `npx cookiegate settings edit --base-domain ""` clears a custom domain. Deploys with a custom domain now write `workers_dev = false`, so a Worker that also answered on its workers.dev address stops doing so after the next deploy.
- Limit the first-screen Reject all button to some opt-in regions with the optional banner setting `reject_all_regions` (`--reject-all-regions` on `npx cookiegate banner add` and `banner edit`, or the interactive menu). It works with `reject_all: "as-required"`, and every code must also be in `opt_in_regions`. Visitors in other opt-in regions see Accept all and Preferences, where they can still reject everything. Banners without the setting work as before.
- Pick a privacy preset (`strict` by default, `balanced`, `permissive`, or `custom`) with `--preset` on `npx cookiegate banner add` and `banner edit`, or with `npx cookiegate init -p <preset>` (add `-y` to skip the prompts). New banner settings: `unknown_region_mode` (`--unknown-region-mode`) sets consent for visitors whose location is unknown, `reject_all: "preferences-only"` shows Reject All only inside Preferences, and `theme` (`--theme auto|light|dark`) sets the default color theme. Banners now include built-in text in 34 languages.
- Manage worker folders with `npx cookiegate worker migrate`, `rename`, and `delete` (each keeps a folder's `.env` with its `config.json`). `migrate` leaves every old file in place when the target folder already has a `config.json` or `.env`, and `delete` warns that the folder's `.env` secrets go too. Bad folder names now explain the naming rule.
- Style more of the banner from your site: new CSS variables `--cg-toggle-off-bg`, `--cg-toggle-knob`, `--cg-toggle-border`, `--cg-btn-hover-border`, `--cg-focus-width`, and `--cg-focus-offset`, and new `::part()` names `policy-version`, `link` (with `link-policy`, `link-privacy`, `link-terms`, and `link-dismiss`), and `modal-title`. Hover and focus states read these variables. The default look is unchanged.

### REMOVED
- The banner `mask` setting; the dimmed backdrop now follows `dismissible`. Configs that still have `mask` load normally, and CookieGate prints a notice that it was ignored and can be removed from `config.json`. The `--mask` and `--no-mask` flags on `npx cookiegate banner add` and `banner edit` are gone, so scripts that still pass them will now fail; remove those flags.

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
