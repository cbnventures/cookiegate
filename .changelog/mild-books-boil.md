---
package: "cookiegate"
category: added
bump: minor
---

Count visitors who see the banner and leave without choosing. Turn on `log_banner_shown` for a banner (`npx cookiegate banner edit --id <id> --log-banner-shown`, off by default) and the banner sends a `banner_shown` event the first time it appears to a visitor without a saved choice, at most once per page load. It is not sent after a choice, when Global Privacy Control applies, on `disabledUrls` pages, or from automated browsers. The event carries the same random ID the visitor's choice on that page will use, the policy version, the page path (no query string or fragment) and coarse country and region, with no IP address, user agent or cookies. The event sets no cookie and adds nothing to browser storage. `npx cookiegate logs shown` and the interactive menu (Consent Logs → Banner Views by Week) show views, choices and views with no choice by week. Each counted view is one KV write and shares the KV write quota with consent records.
