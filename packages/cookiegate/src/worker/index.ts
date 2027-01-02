import {
  bannerShownRecordSchema,
  computeBannerShownWeekly,
  filterBannerShownRecords,
  parseBannerShownSubmission,
} from '../lib/banner-shown.js';
import {
  computeConsentSummary,
  consentRecordSchema,
  exportConsentRecordsCsv,
  filterConsentRecords,
  parseConsentSubmission,
  pruneConsentRecords,
  resolveRecordedAt,
} from '../lib/consent-log.js';
import {
  isRtlLocale,
  normalizeLocaleTag,
  resolveBuiltinLocale,
} from '../lib/locales.js';
import {
  createDefaultConfig,
  findBannerById,
  honorsGpc,
  isValidBannerId,
  parseConfig,
  requiresOptIn,
  requiresRejectAll,
  resolveRejectAll,
  toLegacyRejectAllMode,
} from '../lib/schema.js';
import { renderBannerScript } from './banner-script.js';
import { landingPage } from './landing/page.js';
import { policyMarkdownRendererSource } from './policy-markdown.js';

import type {
  Worker_Index_ArrayBuffer,
  Worker_Index_Banner,
  Worker_Index_BodyReader,
  Worker_Index_BodyReadResult,
  Worker_Index_Boolean,
  Worker_Index_BuiltinLocale,
  Worker_Index_Cf,
  Worker_Index_Config,
  Worker_Index_ConsentRecordParse,
  Worker_Index_Date,
  Worker_Index_EmbeddedPolicy,
  Worker_Index_Env,
  Worker_Index_Filters,
  Worker_Index_Geo,
  Worker_Index_Handler,
  Worker_Index_Headers,
  Worker_Index_KvListResult,
  Worker_Index_KvNamespace,
  Worker_Index_KvReads,
  Worker_Index_Method,
  Worker_Index_Number,
  Worker_Index_OptionalBanner,
  Worker_Index_OptionalConfig,
  Worker_Index_OptionalKvNamespace,
  Worker_Index_OptionalRateLimiter,
  Worker_Index_OptionalRateLimitOutcome,
  Worker_Index_OptionalResponse,
  Worker_Index_OptionalResponsePromise,
  Worker_Index_OptionalShownSubmission,
  Worker_Index_OptionalString,
  Worker_Index_OptionalStringPromise,
  Worker_Index_OptionalSubmission,
  Worker_Index_OptionalTranslation,
  Worker_Index_Origin,
  Worker_Index_PruneOptions,
  Worker_Index_Reason,
  Worker_Index_Record,
  Worker_Index_Records,
  Worker_Index_RecordsByBanner,
  Worker_Index_RecordsPromise,
  Worker_Index_RejectAllResponse,
  Worker_Index_Request,
  Worker_Index_Response,
  Worker_Index_ResponsePromise,
  Worker_Index_ShownFilters,
  Worker_Index_ShownRecord,
  Worker_Index_ShownRecordParse,
  Worker_Index_ShownRecords,
  Worker_Index_ShownRecordsPromise,
  Worker_Index_State,
  Worker_Index_String,
  Worker_Index_StringList,
  Worker_Index_StringPromise,
  Worker_Index_StringSet,
  Worker_Index_Summary,
  Worker_Index_TextEncoder,
  Worker_Index_Uint8Array,
  Worker_Index_Uint8ArrayList,
  Worker_Index_Unknown,
  Worker_Index_Url,
  Worker_Index_Void,
} from '../types/worker/index.d.ts';

/**
 * Index - Match Banner Route.
 *
 * Parses /v1/banners/:bannerId/<suffix> paths without regex literals and
 * validates the extracted banner slug before returning it.
 *
 * @param {Worker_Index_String} pathname - Pathname.
 * @param {Worker_Index_String} suffix   - Suffix.
 *
 * @returns {Worker_Index_OptionalString}
 *
 * @since 1.0.0
 */
function matchBannerRoute(pathname: Worker_Index_String, suffix: Worker_Index_String): Worker_Index_OptionalString {
  const prefix: Worker_Index_String = '/v1/banners/';
  const ending: Worker_Index_String = `/${suffix}`;

  if (pathname.startsWith(prefix) === false || pathname.endsWith(ending) === false) {
    return undefined;
  }

  const candidate: Worker_Index_String = pathname.slice(prefix.length, pathname.length - ending.length);

  if (candidate.includes('/') === true || isValidBannerId(candidate) === false) {
    return undefined;
  }

  return candidate;
}

/**
 * Index - Resolve Bundled Config.
 *
 * Validates the bundled multi-banner CookieGate configuration passed into
 * createWorker, falling back to generic defaults when omitted.
 *
 * @param {Worker_Index_Unknown} rawConfig - Raw config.
 *
 * @returns {Worker_Index_Config}
 *
 * @since 1.0.0
 */
function resolveBundledConfig(rawConfig: Worker_Index_Unknown): Worker_Index_Config {
  if (rawConfig === undefined) {
    return createDefaultConfig();
  }

  return parseConfig(rawConfig);
}

/**
 * Index - Detect Geo.
 *
 * Extracts coarse ISO country and region codes from Cloudflare request
 * metadata without ever reading IP addresses or user-agent headers.
 *
 * @param {Worker_Index_Request} request - Request.
 *
 * @returns {Worker_Index_Geo}
 *
 * @since 1.0.0
 */
function detectGeo(request: Worker_Index_Request): Worker_Index_Geo {
  const cf: Worker_Index_Cf = Reflect.get(request, 'cf') as Worker_Index_Cf;
  const country: Worker_Index_String = (cf !== undefined && typeof cf['country'] === 'string') ? cf['country'].trim().toUpperCase() : '';
  const region: Worker_Index_String = (cf !== undefined && typeof cf['regionCode'] === 'string') ? cf['regionCode'].trim().toUpperCase() : '';

  return {
    country,
    region,
  };
}

/**
 * Index - Is Allowed Origin For Banner.
 *
 * Performs exact-match origin verification against a banner's allowed_origins.
 * Missing or empty origins are always rejected to enforce strict CORS.
 *
 * @param {Worker_Index_Origin} origin - Origin.
 * @param {Worker_Index_Banner} banner - Banner.
 *
 * @returns {Worker_Index_Boolean}
 *
 * @since 1.0.0
 */
function isAllowedOriginForBanner(origin: Worker_Index_Origin, banner: Worker_Index_Banner): Worker_Index_Boolean {
  if (origin === null || origin === '') {
    return false;
  }

  return banner['allowed_origins'].includes(origin);
}

/**
 * Index - Is Allowed Origin Any Banner.
 *
 * Checks whether an origin is listed in any configured banner for CORS
 * preflight requests where the request body is not yet present.
 *
 * @param {Worker_Index_Origin} origin - Origin.
 * @param {Worker_Index_Config} config - Config.
 *
 * @returns {Worker_Index_Boolean}
 *
 * @since 1.0.0
 */
function isAllowedOriginAnyBanner(origin: Worker_Index_Origin, config: Worker_Index_Config): Worker_Index_Boolean {
  if (origin === null || origin === '') {
    return false;
  }

  return config['banners'].some((banner) => banner['allowed_origins'].includes(origin));
}

/**
 * Index - Constant Time Equal.
 *
 * Compares two UTF-8 strings over their full length without short-circuiting.
 * Protects admin Bearer token authentication against timing side channels.
 *
 * @param {Worker_Index_String} left  - Left.
 * @param {Worker_Index_String} right - Right.
 *
 * @returns {Worker_Index_Boolean}
 *
 * @since 1.0.0
 */
function constantTimeEqual(left: Worker_Index_String, right: Worker_Index_String): Worker_Index_Boolean {
  const encoder: Worker_Index_TextEncoder = new TextEncoder();
  const leftBytes: Worker_Index_Uint8Array = encoder.encode(left);
  const rightBytes: Worker_Index_Uint8Array = encoder.encode(right);
  const maxLength: Worker_Index_Number = Math.max(leftBytes.length, rightBytes.length);

  let mismatch: Worker_Index_Number = (leftBytes.length === rightBytes.length) ? 0 : 1;

  for (let i: Worker_Index_Number = 0; i < maxLength; i += 1) {
    const a: Worker_Index_Number = leftBytes[i] ?? 0;
    const b: Worker_Index_Number = rightBytes[i] ?? 0;

    if (a !== b) {
      mismatch += 1;
    }
  }

  return mismatch === 0;
}

/**
 * Index - Escape HTML.
 *
 * Escapes HTML special characters to prevent XSS in rendered policy pages.
 * Ensures user-authored policy titles and bodies render strictly as text.
 *
 * @param {Worker_Index_String} value - Value.
 *
 * @returns {Worker_Index_String}
 *
 * @since 1.0.0
 */
function escapeHtml(value: Worker_Index_String): Worker_Index_String {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&#39;');
}

/**
 * Index - Strip Front Matter.
 *
 * Normalizes line endings and drops a leading YAML front matter block, matching
 * the shared renderer, so the no-JavaScript fallback never shows policy metadata.
 *
 * @param {Worker_Index_String} body - Body.
 *
 * @returns {Worker_Index_String}
 *
 * @since 2.1.0
 */
function stripFrontMatter(body: Worker_Index_String): Worker_Index_String {
  const lines: Worker_Index_StringList = body.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');

  if (lines[0] === undefined || lines[0].replace('\uFEFF', '').trimEnd() !== '---') {
    return lines.join('\n');
  }

  const end: Worker_Index_Number = lines.findIndex((line, index) => {
    if (index === 0) {
      return false;
    }

    return line.trimEnd() === '---' || line.trimEnd() === '...';
  });

  return (end < 0) ? lines.join('\n') : lines.slice(end + 1).join('\n');
}

/**
 * Index - Create Script Nonce.
 *
 * Generates a fresh base64 Content-Security-Policy nonce from 16 random bytes so
 * only the policy page's own inline script can run.
 *
 * @returns {Worker_Index_String}
 *
 * @since 2.1.0
 */
function createScriptNonce(): Worker_Index_String {
  const bytes: Worker_Index_Uint8Array = crypto.getRandomValues(new Uint8Array(16));

  return btoa(String.fromCharCode(...bytes));
}

/**
 * Index - Serialize Script JSON.
 *
 * Serializes a value as JSON that is safe inside an HTML script element by
 * escaping characters that could close the element or start a comment.
 *
 * @param {Worker_Index_String} value - Value.
 *
 * @returns {Worker_Index_String}
 *
 * @since 2.1.0
 */
function serializeScriptJson(value: Worker_Index_String): Worker_Index_String {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

/**
 * Index - Resolve Policy Translation.
 *
 * Looks up a banner's per-locale translation entry by normalized exact tag
 * first, falling back to the primary language subtag when present.
 *
 * @param {Worker_Index_Banner} banner - Banner.
 * @param {Worker_Index_String} locale - Locale.
 *
 * @returns {Worker_Index_OptionalTranslation}
 *
 * @since 1.1.0
 */
function resolvePolicyTranslation(banner: Worker_Index_Banner, locale: Worker_Index_String): Worker_Index_OptionalTranslation {
  if (banner['translations'] === undefined) {
    return undefined;
  }

  const primary: Worker_Index_String = locale.split('-')[0] ?? locale;
  let primaryMatch: Worker_Index_OptionalTranslation = undefined;

  for (const pair of Object.entries(banner['translations'])) {
    const normalizedKey: Worker_Index_OptionalString = normalizeLocaleTag(pair[0]);

    if (normalizedKey === locale) {
      return pair[1];
    }

    if (normalizedKey === primary) {
      primaryMatch = pair[1];
    }
  }

  return primaryMatch;
}

/**
 * Index - Render Embedded Policy Page.
 *
 * Renders a standalone, light/dark-mode-aware HTML page for a banner's
 * embedded privacy policy with strict CSP, locale-aware metadata, and escaping.
 *
 * @param {Worker_Index_Banner}         banner          - Banner.
 * @param {Worker_Index_OptionalString} requestedLocale - Requested locale.
 *
 * @returns {Worker_Index_Response}
 *
 * @since 1.0.0
 */
function renderEmbeddedPolicyPage(banner: Worker_Index_Banner, requestedLocale?: Worker_Index_OptionalString): Worker_Index_Response {
  const effectiveLocale: Worker_Index_String = (
    normalizeLocaleTag(requestedLocale)
    ?? normalizeLocaleTag(banner['default_locale'])
    ?? 'en'
  );
  const translation: Worker_Index_OptionalTranslation = resolvePolicyTranslation(banner, effectiveLocale);
  const embedded: Worker_Index_EmbeddedPolicy = (translation !== undefined && translation['embedded_privacy_policy'] !== undefined) ? translation['embedded_privacy_policy'] : banner['embedded_privacy_policy'];

  if (embedded === undefined) {
    if (banner['privacy_policy_url'] !== undefined) {
      return Response.redirect(banner['privacy_policy_url'], 302);
    }

    return Response.json({
      status: 'error',
      message: 'Privacy policy not found',
    }, {
      status: 404,
    });
  }

  const builtinLocale: Worker_Index_BuiltinLocale = resolveBuiltinLocale(effectiveLocale);
  const policyVersionPrefix: Worker_Index_String = (
    translation !== undefined
    && translation['ui'] !== undefined
    && translation['ui']['policy_version_prefix'] !== undefined
  ) ? translation['ui']['policy_version_prefix'] : builtinLocale['ui']['policy_version_prefix'];
  const lastUpdatedPrefix: Worker_Index_String = (
    translation !== undefined
    && translation['ui'] !== undefined
    && translation['ui']['last_updated_prefix'] !== undefined
  ) ? translation['ui']['last_updated_prefix'] : builtinLocale['ui']['last_updated_prefix'];
  const updatedLabel: Worker_Index_String = (embedded['last_updated'] === undefined) ? '' : ` · ${escapeHtml(lastUpdatedPrefix)} ${escapeHtml(embedded['last_updated'])}`;
  const safeTitle: Worker_Index_String = escapeHtml(embedded['title']);
  const safeEntity: Worker_Index_String = escapeHtml(banner['entity_name']);
  const safeVersionPrefix: Worker_Index_String = escapeHtml(policyVersionPrefix);
  const safeVersion: Worker_Index_String = escapeHtml(banner['policy_version']);
  const renderMarkdown: Worker_Index_Boolean = embedded['last_updated'] !== undefined;
  const pageBody: Worker_Index_String = (renderMarkdown === true) ? stripFrontMatter(embedded['body']) : embedded['body'];
  const safeBody: Worker_Index_String = escapeHtml(pageBody)
    .split('\n\n')
    .map((paragraph) => `<p>${paragraph.replaceAll('\n', '<br />')}</p>`)
    .join('\n');

  const nonce: Worker_Index_String = (renderMarkdown === true) ? createScriptNonce() : '';
  const markdownScripts: Worker_Index_StringList = (renderMarkdown === true) ? [
    `  <script type="application/json" id="cg-policy-source">${serializeScriptJson(embedded['body'])}</script>`,
    `  <script nonce="${nonce}">${[
      '(function () {',
      '  \'use strict\';',
      policyMarkdownRendererSource,
      '  var source = document.getElementById(\'cg-policy-source\');',
      '  var article = document.getElementById(\'cg-policy\');',
      '  if (!source || !article) return;',
      '  var body;',
      '  try {',
      '    body = JSON.parse(source.textContent);',
      '  } catch (_err) {',
      '    return;',
      '  }',
      '  if (typeof body !== \'string\') return;',
      '  body = normalizePolicyMarkdown(body);',
      '  if (body === null) return;',
      '  while (article.firstChild) article.removeChild(article.firstChild);',
      '  appendMarkdown(article, body, 1);',
      '})();',
    ].join('\n')}</script>`,
  ] : [];
  const scriptPolicy: Worker_Index_String = (renderMarkdown === true) ? `; script-src 'nonce-${nonce}'` : '';

  const safeLang: Worker_Index_String = escapeHtml(effectiveLocale);
  const dir: Worker_Index_String = (isRtlLocale(effectiveLocale) === true) ? 'rtl' : 'ltr';
  const html: Worker_Index_String = [
    '<!doctype html>',
    `<html lang="${safeLang}" dir="${dir}">`,
    '<head>',
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <title>${safeTitle}</title>`,
    '  <style>',
    '    :root { color-scheme: light dark; --bg: #ffffff; --fg: #0f172a; --muted: #475569; --border: #e2e8f0; --surface: #f8fafc; --link: #1d4ed8; --focus: #2563eb; }',
    '    @media (prefers-color-scheme: dark) { :root { --bg: #0f172a; --fg: #f8fafc; --muted: #94a3b8; --border: #334155; --surface: #1e293b; --link: #93c5fd; --focus: #60a5fa; } }',
    '    body { margin: 0; padding: 32px 20px; background: var(--bg); color: var(--fg); font-family: system-ui, -apple-system, Segoe UI, sans-serif; line-height: 1.6; }',
    '    main { max-width: 720px; margin: 0 auto; }',
    '    header { padding-bottom: 16px; margin-bottom: 24px; border-bottom: 1px solid var(--border); }',
    '    h1 { margin: 0 0 8px; font-size: 28px; line-height: 1.25; }',
    '    h1, .meta, article h2, article h3, article h4, article h5, article h6 { overflow-wrap: anywhere; }',
    '    .meta { margin: 0; font-size: 14px; color: var(--muted); }',
    '    p { margin: 0 0 16px; font-size: 16px; }',
    '    article p, article li { overflow-wrap: anywhere; }',
    '    article h2, article h3, article h4, article h5, article h6 { margin: 28px 0 10px; line-height: 1.3; }',
    '    article h2 { font-size: 22px; } article h3 { font-size: 19px; } article h4 { font-size: 17px; } article h5, article h6 { font-size: 16px; }',
    '    article ul { margin: 0 0 16px; padding-inline-start: 24px; }',
    '    article li { margin: 0 0 6px; font-size: 16px; }',
    '    article a { color: var(--link); text-underline-offset: 2px; }',
    '    article a:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; border-radius: 2px; }',
    '    article code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 0.9em; padding: 0.1em 0.35em; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); overflow-wrap: anywhere; }',
    '    .cg-table-wrap { overflow-x: auto; overscroll-behavior-x: contain; margin: 0 0 16px; border: 1px solid var(--border); border-radius: 8px; }',
    '    .cg-table-wrap:focus-visible { outline: 3px solid var(--focus); outline-offset: -3px; }',
    '    table { width: 100%; border-collapse: collapse; font-size: 15px; line-height: 1.5; }',
    '    th, td { min-width: 7em; padding: 8px 12px; text-align: start; vertical-align: top; overflow-wrap: break-word; border-bottom: 1px solid var(--border); border-inline-end: 1px solid var(--border); }',
    '    th:last-child, td:last-child { border-inline-end: 0; } tbody tr:last-child td { border-bottom: 0; }',
    '    th { font-weight: 600; background: var(--surface); }',
    '    th code { background: var(--bg); }',
    '    .cg-align-left { text-align: start; } .cg-align-center { text-align: center; } .cg-align-right { text-align: end; }',
    '  </style>',
    '</head>',
    '<body>',
    '  <main>',
    '    <header>',
    `      <h1>${safeTitle}</h1>`,
    `      <p class="meta">${safeEntity} · ${safeVersionPrefix} ${safeVersion}${updatedLabel}</p>`,
    '    </header>',
    `    <article id="cg-policy">${safeBody}</article>`,
    '  </main>',
    ...markdownScripts,
    '</body>',
    '</html>',
  ].join('\n');

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; style-src 'unsafe-inline'${scriptPolicy}`,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    },
  });
}

/**
 * Index - Handle Banner Config Get.
 *
 * Returns the public configuration for a single banner along with coarse geo
 * detection and strict per-banner CORS headers.
 *
 * @param {Worker_Index_Request} request  - Request.
 * @param {Worker_Index_Config}  config   - Config.
 * @param {Worker_Index_String}  bannerId - Banner id.
 * @param {Worker_Index_Origin}  origin   - Origin.
 *
 * @returns {Worker_Index_Response}
 *
 * @since 1.0.0
 */
function handleBannerConfigGet(
  request: Worker_Index_Request,
  config: Worker_Index_Config,
  bannerId: Worker_Index_String,
  origin: Worker_Index_Origin,
): Worker_Index_Response {
  const banner: Worker_Index_OptionalBanner = findBannerById(config, bannerId);

  if (banner === undefined) {
    return Response.json({
      status: 'error',
      message: 'Banner not found',
    }, {
      status: 404,
      headers: {
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  const geo: Worker_Index_Geo = detectGeo(request);
  const headers: Worker_Index_Headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };

  if (isAllowedOriginForBanner(origin, banner) === true && origin !== null) {
    Reflect.set(headers, 'Access-Control-Allow-Origin', origin);
    Reflect.set(headers, 'Vary', 'Origin');
  }

  // Banner scripts cached from before the object form ask without v=2 and only understand the string.
  const rejectAll: Worker_Index_RejectAllResponse = (new URL(request['url']).searchParams.get('v') === '2') ? resolveRejectAll(banner['reject_all'], banner['preset']) : toLegacyRejectAllMode(resolveRejectAll(banner['reject_all'], banner['preset']));

  return Response.json({
    id: banner['id'],
    name: banner['name'],
    entity_name: banner['entity_name'],
    ...((banner['privacy_policy_url'] !== undefined) ? { privacy_policy_url: banner['privacy_policy_url'] } : {}),
    ...((banner['embedded_privacy_policy'] !== undefined) ? { embedded_privacy_policy: banner['embedded_privacy_policy'] } : {}),
    policy_version: banner['policy_version'],
    dismissible: banner['dismissible'],
    show_location: banner['show_location'],
    log_banner_shown: banner['log_banner_shown'],
    log_banner_shown_path: banner['log_banner_shown_path'],
    consent_max_age_days: banner['consent_max_age_days'],
    reject_all: rejectAll,
    default_mode: banner['default_mode'],
    unknown_region_mode: banner['unknown_region_mode'],
    opt_out_default_on: banner['opt_out_default_on'],
    gpc_detected: request['headers'].get('Sec-GPC') === '1',
    honor_gpc: honorsGpc(geo['country'], geo['region'], banner),
    theme: banner['theme'],
    design: banner['design'],
    position: banner['position'],
    tags: banner['tags'],
    banner: banner['banner'],
    default_locale: banner['default_locale'] ?? 'en',
    ...((banner['translations'] !== undefined) ? { translations: banner['translations'] } : {}),
    country: geo['country'],
    region: geo['region'],
    requires_opt_in: requiresOptIn(geo['country'], geo['region'], banner),
    requires_reject_all: requiresRejectAll(geo['country'], geo['region'], banner),
  }, {
    status: 200,
    headers,
  });
}

/**
 * Index - Max Consent Body Bytes.
 *
 * Bounds reads before parsing. Consent submissions contain identifiers
 * and a small mapping of tag keys to choices.
 *
 * @since 2.3.3
 */
const MAX_CONSENT_BODY_BYTES: Worker_Index_Number = 16384;

/**
 * Index - Consent Record Key Prefix.
 *
 * Separates individually stored consent records from legacy banner buckets
 * and the banner view counters in the same KV namespace.
 *
 * @since 2.3.3
 */
const CONSENT_RECORD_KEY_PREFIX: Worker_Index_String = 'consent_record:';

/**
 * Index - Max Consent Metadata Bytes.
 *
 * Ordinary consent records fit in the KV metadata returned by list calls.
 * Larger records keep their full content in the value alone.
 *
 * @since 2.3.3
 */
const MAX_CONSENT_METADATA_BYTES: Worker_Index_Number = 1024;

/**
 * Index - Handle Consent Post.
 *
 * Validates banner_id, per-banner origin, and strict consent payload, then
 * persists a privacy-safe ConsentRecord to KV when CONSENT_LOGS is bound.
 *
 * @param {Worker_Index_Request} request - Request.
 * @param {Worker_Index_Env}     env     - Env.
 * @param {Worker_Index_Config}  config  - Config.
 * @param {Worker_Index_Origin}  origin  - Origin.
 *
 * @returns {Worker_Index_ResponsePromise}
 *
 * @since 1.0.0
 */
async function handleConsentPost(
  request: Worker_Index_Request,
  env: Worker_Index_Env,
  config: Worker_Index_Config,
  origin: Worker_Index_Origin,
): Worker_Index_ResponsePromise {
  let rawBody: Worker_Index_Unknown = undefined;

  try {
    const declaredLength: Worker_Index_Number = Number(request['headers'].get('Content-Length') ?? '0');
    const rawText: Worker_Index_OptionalString = (declaredLength > MAX_CONSENT_BODY_BYTES) ? undefined : await readBodyWithLimit(request, MAX_CONSENT_BODY_BYTES);

    if (rawText === undefined) {
      return Response.json({
        status: 'error',
        message: 'Payload too large',
      }, {
        status: 413,
        headers: (origin === null) ? {} : {
          'Access-Control-Allow-Origin': origin,
          'Vary': 'Origin',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    rawBody = JSON.parse(rawText);
  } catch {
    return Response.json({
      status: 'error',
      message: 'Invalid JSON payload',
    }, {
      status: 400,
    });
  }

  const rawBannerId: Worker_Index_Unknown = (
    rawBody !== null
    && typeof rawBody === 'object'
  ) ? Reflect.get(rawBody, 'banner_id') : undefined;

  if (typeof rawBannerId !== 'string' || rawBannerId.trim() === '') {
    return Response.json({
      status: 'error',
      message: 'Missing banner_id',
    }, {
      status: 400,
    });
  }

  const banner: Worker_Index_OptionalBanner = findBannerById(config, rawBannerId);

  if (banner === undefined) {
    return Response.json({
      status: 'error',
      message: 'Banner not found',
    }, {
      status: 404,
    });
  }

  if (isAllowedOriginForBanner(origin, banner) === false || origin === null) {
    return Response.json({
      status: 'error',
      message: 'Origin not allowed',
    }, {
      status: 403,
    });
  }

  let payload: Worker_Index_OptionalSubmission = undefined;

  try {
    const allowedKeys: Worker_Index_StringList = banner['tags'].map((tag) => tag['key']);

    payload = parseConsentSubmission(rawBody, allowedKeys);
  } catch {
    return Response.json({
      status: 'error',
      message: 'Invalid consent payload',
    }, {
      status: 400,
    });
  }

  if (payload['policy_version'] !== banner['policy_version']) {
    return Response.json({
      status: 'error',
      message: 'Policy version mismatch',
    }, {
      status: 400,
    });
  }

  const geo: Worker_Index_Geo = detectGeo(request);

  if (
    honorsGpc(geo['country'], geo['region'], banner) === true
    && request['headers'].get('Sec-GPC') === '1'
    && (
      payload['method'] === 'accept-all'
      || Object.values(payload['choices']).some((value) => value === true) === true
    )
  ) {
    return Response.json({
      status: 'error',
      message: 'Affirmative consent rejected while Global Privacy Control is active',
    }, {
      status: 400,
    });
  }

  const now: Worker_Index_Date = new Date();
  const recordedAt: Worker_Index_String = resolveRecordedAt(payload['recorded_at'], now);
  const id: Worker_Index_String = crypto.randomUUID();
  const record: Worker_Index_Record = {
    id,
    banner_id: payload['banner_id'],
    consent_id: payload['consent_id'],
    recorded_at: recordedAt,
    method: payload['method'],
    reason: payload['reason'],
    policy_version: payload['policy_version'],
    country: geo['country'],
    region: geo['region'],
    choices: payload['choices'],
  };

  let logged: Worker_Index_Boolean = false;

  if (env !== undefined && env['CONSENT_LOGS'] !== undefined) {
    const ttlSeconds: Worker_Index_Number = config['settings']['log_retention_days'] * 86400;
    const recordJson: Worker_Index_String = JSON.stringify(record);
    const fitsMetadata: Worker_Index_Boolean = new TextEncoder().encode(recordJson).byteLength <= MAX_CONSENT_METADATA_BYTES;

    await env['CONSENT_LOGS'].put(`${CONSENT_RECORD_KEY_PREFIX}${record['banner_id']}:${id}`, (fitsMetadata === true) ? '' : recordJson, {
      expirationTtl: ttlSeconds,
      ...((fitsMetadata === true) ? { metadata: record } : {}),
    });
    logged = true;
  }

  return Response.json({
    ok: true,
    logged,
    record,
  }, {
    status: 201,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Vary': 'Origin',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Index - Hash Visitor Key.
 *
 * Hashes the visitor's IP address with SHA-256 so the rate limiter never sees,
 * logs, or stores the raw address.
 *
 * @param {Worker_Index_String} value - Value.
 *
 * @returns {Worker_Index_StringPromise}
 *
 * @since 2.2.0
 */
async function hashVisitorKey(value: Worker_Index_String): Worker_Index_StringPromise {
  const digest: Worker_Index_ArrayBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));

  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Index - Normalize Visitor IP.
 *
 * Keeps IPv4 addresses whole and reduces IPv6 addresses to their /64 network,
 * because one device can rotate through many addresses inside its own /64.
 *
 * @param {Worker_Index_String} ip - Ip.
 *
 * @returns {Worker_Index_String}
 *
 * @since 2.2.0
 */
function normalizeVisitorIp(ip: Worker_Index_String): Worker_Index_String {
  const lower: Worker_Index_String = ip.trim().toLowerCase();

  if (lower.includes(':') === false || lower.includes('.') === true) {
    return lower;
  }

  const halves: Worker_Index_StringList = lower.split('::');
  const head: Worker_Index_StringList = (halves[0] !== undefined && halves[0] !== '') ? halves[0].split(':') : [];
  const tail: Worker_Index_StringList = (halves[1] !== undefined && halves[1] !== '') ? halves[1].split(':') : [];
  const missing: Worker_Index_Number = Math.max(0, 8 - head.length - tail.length);
  const groups: Worker_Index_StringList = (halves.length > 1) ? [
    ...head,
    ...Array.from({ length: missing }, () => '0'),
    ...tail,
  ] : head;

  return groups
    .slice(0, 4)
    .map((group) => Number.parseInt(group, 16).toString(16))
    .join(':')
    .concat('::/64');
}

/**
 * Index - Guard Consent Post.
 *
 * Refuses origins no banner allows, then applies the shared CONSENT_RATE_LIMITER
 * and returns a 429 when the visitor is over the limit. Fails open when the
 * binding, the visitor IP, or the limiter is unavailable.
 *
 * @param {Worker_Index_Request} request - Request.
 * @param {Worker_Index_Env}     env     - Env.
 * @param {Worker_Index_Config}  config  - Config.
 * @param {Worker_Index_Origin}  origin  - Origin.
 *
 * @returns {Worker_Index_OptionalResponsePromise}
 *
 * @since 2.2.0
 */
async function guardConsentPost(
  request: Worker_Index_Request,
  env: Worker_Index_Env,
  config: Worker_Index_Config,
  origin: Worker_Index_Origin,
): Worker_Index_OptionalResponsePromise {
  // Other websites must not be able to spend a visitor's quota.
  if (isAllowedOriginAnyBanner(origin, config) === false || origin === null) {
    return Response.json({
      status: 'error',
      message: 'Origin not allowed',
    }, {
      status: 403,
    });
  }

  const limiter: Worker_Index_OptionalRateLimiter = (env !== undefined) ? env['CONSENT_RATE_LIMITER'] : undefined;
  const ip: Worker_Index_Origin = request['headers'].get('CF-Connecting-IP');

  if (
    limiter === undefined
    || ip === null
    || ip.trim() === ''
  ) {
    return undefined;
  }

  let outcome: Worker_Index_OptionalRateLimitOutcome = undefined;

  try {
    outcome = await limiter.limit({ key: await hashVisitorKey(normalizeVisitorIp(ip)) });
  } catch {
    return undefined;
  }

  if (outcome['success'] === true) {
    return undefined;
  }

  return Response.json({
    status: 'error',
    message: 'Too many requests',
  }, {
    status: 429,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Retry-After': '60',
      'Vary': 'Origin',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Index - Max Banner Shown Body Bytes.
 *
 * Largest banner_shown request body the Worker reads; a valid event is far
 * smaller, so anything bigger is rejected before parsing.
 *
 * @since 2.2.0
 */
const MAX_BANNER_SHOWN_BODY_BYTES: Worker_Index_Number = 2048;

/**
 * Index - Banner Shown Key Prefix.
 *
 * KV key prefix for banner_shown events. Each event gets its own key, so
 * concurrent page views never overwrite each other.
 *
 * @since 2.2.0
 */
const BANNER_SHOWN_KEY_PREFIX: Worker_Index_String = 'banner_shown:';

/**
 * Index - Read Body With Limit.
 *
 * Reads a request body as UTF-8 text but stops and returns undefined as soon as
 * it passes maxBytes, so a large chunked upload is never fully buffered.
 *
 * @param {Worker_Index_Request} request  - Request.
 * @param {Worker_Index_Number}  maxBytes - Max bytes.
 *
 * @returns {Worker_Index_OptionalStringPromise}
 *
 * @since 2.2.0
 */
async function readBodyWithLimit(request: Worker_Index_Request, maxBytes: Worker_Index_Number): Worker_Index_OptionalStringPromise {
  if (request['body'] === null) {
    return '';
  }

  const reader: Worker_Index_BodyReader = request['body'].getReader();
  const chunks: Worker_Index_Uint8ArrayList = [];

  let total: Worker_Index_Number = 0;
  let done: Worker_Index_Boolean = false;

  while (done === false) {
    const result: Worker_Index_BodyReadResult = await reader.read();

    if (result['done'] === true) {
      done = true;

      continue;
    }

    total += result['value'].byteLength;

    if (total > maxBytes) {
      await reader.cancel();

      return undefined;
    }

    chunks.push(result['value']);
  }

  const merged: Worker_Index_Uint8Array = new Uint8Array(total);

  let offset: Worker_Index_Number = 0;

  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder().decode(merged);
}

/**
 * Index - Handle Banner Shown Post.
 *
 * Validates origin and a strict pseudonymous banner_shown payload, then stores it
 * as KV key metadata when log_banner_shown is on. Takes text/plain bodies so a
 * keepalive request needs no CORS preflight.
 *
 * @param {Worker_Index_Request} request - Request.
 * @param {Worker_Index_Env}     env     - Env.
 * @param {Worker_Index_Config}  config  - Config.
 * @param {Worker_Index_Origin}  origin  - Origin.
 *
 * @returns {Worker_Index_ResponsePromise}
 *
 * @since 2.2.0
 */
async function handleBannerShownPost(
  request: Worker_Index_Request,
  env: Worker_Index_Env,
  config: Worker_Index_Config,
  origin: Worker_Index_Origin,
): Worker_Index_ResponsePromise {
  if (isAllowedOriginAnyBanner(origin, config) === false) {
    return Response.json({
      status: 'error',
      message: 'Origin not allowed',
    }, {
      status: 403,
    });
  }

  const declaredLength: Worker_Index_Number = Number(request['headers'].get('Content-Length') ?? '0');

  if (Number.isFinite(declaredLength) === true && declaredLength > MAX_BANNER_SHOWN_BODY_BYTES) {
    return Response.json({
      status: 'error',
      message: 'Payload too large',
    }, {
      status: 413,
    });
  }

  const rawText: Worker_Index_OptionalString = await readBodyWithLimit(request, MAX_BANNER_SHOWN_BODY_BYTES);

  if (rawText === undefined) {
    return Response.json({
      status: 'error',
      message: 'Payload too large',
    }, {
      status: 413,
    });
  }

  let rawBody: Worker_Index_Unknown = undefined;

  try {
    rawBody = JSON.parse(rawText);
  } catch {
    return Response.json({
      status: 'error',
      message: 'Invalid JSON payload',
    }, {
      status: 400,
    });
  }

  const rawBannerId: Worker_Index_Unknown = (
    rawBody !== null
    && typeof rawBody === 'object'
  ) ? Reflect.get(rawBody, 'banner_id') : undefined;

  if (typeof rawBannerId !== 'string' || rawBannerId.trim() === '') {
    return Response.json({
      status: 'error',
      message: 'Missing banner_id',
    }, {
      status: 400,
    });
  }

  const banner: Worker_Index_OptionalBanner = findBannerById(config, rawBannerId);

  if (banner === undefined) {
    return Response.json({
      status: 'error',
      message: 'Banner not found',
    }, {
      status: 404,
    });
  }

  if (isAllowedOriginForBanner(origin, banner) === false || origin === null) {
    return Response.json({
      status: 'error',
      message: 'Origin not allowed',
    }, {
      status: 403,
    });
  }

  let payload: Worker_Index_OptionalShownSubmission = undefined;

  try {
    payload = parseBannerShownSubmission(rawBody);
  } catch {
    return Response.json({
      status: 'error',
      message: 'Invalid banner_shown payload',
    }, {
      status: 400,
    });
  }

  if (payload['policy_version'] !== banner['policy_version']) {
    return Response.json({
      status: 'error',
      message: 'Policy version mismatch',
    }, {
      status: 400,
    });
  }

  const corsHeaders: Worker_Index_Headers = {
    'Access-Control-Allow-Origin': origin,
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
  };

  let logged: Worker_Index_Boolean = false;

  const geo: Worker_Index_Geo = detectGeo(request);

  // Opt-in regions (and unknown locations that fall back to opt-in) are never stored before a choice.
  const inOptInRegion: Worker_Index_Boolean = requiresOptIn(geo['country'], geo['region'], banner);

  // Global Privacy Control already applied the default, so the visitor is never counted, even from an old cached script.
  const gpcApplies: Worker_Index_Boolean = honorsGpc(geo['country'], geo['region'], banner) === true && request['headers'].get('Sec-GPC') === '1';

  if (
    banner['log_banner_shown'] === true
    && inOptInRegion === false
    && gpcApplies === false
    && env !== undefined
    && env['CONSENT_LOGS'] !== undefined
  ) {
    const record: Worker_Index_ShownRecord = {
      event: 'banner_shown',
      banner_id: payload['banner_id'],
      consent_id: payload['consent_id'],
      recorded_at: resolveRecordedAt(payload['recorded_at'], new Date()),
      policy_version: payload['policy_version'],
      page_path: (banner['log_banner_shown_path'] === true) ? (payload['page_path'] ?? '') : '',
      country: geo['country'],
      region: geo['region'],
    };

    try {
      await env['CONSENT_LOGS'].put(`${BANNER_SHOWN_KEY_PREFIX}${record['banner_id']}:${record['consent_id']}`, '', {
        expirationTtl: config['settings']['banner_shown_retention_days'] * 86400,
        metadata: record,
      });
      logged = true;
    } catch {
      // A failed count (quota or metadata limit) must never turn into an error for the visitor.
      logged = false;
    }
  }

  return Response.json({
    ok: true,
    logged,
  }, {
    status: 202,
    headers: corsHeaders,
  });
}

/**
 * Index - List Banner Shown Records From Kv.
 *
 * Reads banner_shown events from KV key metadata under the banner_shown: prefix,
 * so a report costs list calls only and never one get per event. Malformed
 * entries are ignored so admin queries remain resilient.
 *
 * @param {Worker_Index_KvNamespace}    kv       - Kv.
 * @param {Worker_Index_OptionalString} bannerId - Banner id.
 *
 * @returns {Worker_Index_ShownRecordsPromise}
 *
 * @since 2.2.0
 */
async function listBannerShownRecordsFromKv(kv: Worker_Index_KvNamespace, bannerId: Worker_Index_OptionalString): Worker_Index_ShownRecordsPromise {
  const records: Worker_Index_ShownRecords = [];
  const prefix: Worker_Index_String = (bannerId !== undefined && isValidBannerId(bannerId) === true) ? `${BANNER_SHOWN_KEY_PREFIX}${bannerId}:` : BANNER_SHOWN_KEY_PREFIX;

  let cursor: Worker_Index_OptionalString = undefined;
  let complete: Worker_Index_Boolean = false;

  while (complete === false) {
    const page: Worker_Index_KvListResult = await kv.list({
      prefix,
      ...((cursor !== undefined) ? { cursor } : {}),
    }) as Worker_Index_KvListResult;

    for (const key of page['keys']) {
      const parsed: Worker_Index_ShownRecordParse = bannerShownRecordSchema.safeParse(key['metadata']);

      if (parsed['success'] === true) {
        records.push(parsed['data']);
      }
    }

    complete = page['list_complete'] === true;
    cursor = page['cursor'];
  }

  return records;
}

/**
 * Index - Authorize Admin.
 *
 * Checks the admin Bearer token with a constant-time comparison and returns an
 * error response when access is denied, or undefined when the caller may proceed.
 *
 * @param {Worker_Index_Request} request - Request.
 * @param {Worker_Index_Env}     env     - Env.
 *
 * @returns {Worker_Index_OptionalResponse}
 *
 * @since 2.2.0
 */
function authorizeAdmin(request: Worker_Index_Request, env: Worker_Index_Env): Worker_Index_OptionalResponse {
  const adminToken: Worker_Index_OptionalString = (env !== undefined) ? env['ADMIN_TOKEN'] : undefined;

  if (adminToken === undefined || adminToken.trim() === '') {
    return Response.json({
      status: 'error',
      message: 'ADMIN_TOKEN is not configured',
    }, {
      status: 503,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  const authHeader: Worker_Index_Origin = request['headers'].get('Authorization');
  const providedToken: Worker_Index_String = (authHeader !== null && authHeader.startsWith('Bearer ') === true) ? authHeader.slice('Bearer '.length).trim() : '';

  if (providedToken === '' || constantTimeEqual(providedToken, adminToken.trim()) === false) {
    return Response.json({
      status: 'error',
      message: 'Unauthorized',
    }, {
      status: 401,
      headers: {
        'Cache-Control': 'no-store',
        'WWW-Authenticate': 'Bearer',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  return undefined;
}

/**
 * Index - Handle Admin Banner Shown Get.
 *
 * Authenticates the caller, then returns banner_shown events within retention
 * plus the weekly shown vs chosen vs no-choice report, filtered by banner_id,
 * from, and to.
 *
 * @param {Worker_Index_Request} request - Request.
 * @param {Worker_Index_Env}     env     - Env.
 * @param {Worker_Index_Config}  config  - Config.
 * @param {Worker_Index_Url}     url     - Url.
 *
 * @returns {Worker_Index_ResponsePromise}
 *
 * @since 2.2.0
 */
async function handleAdminBannerShownGet(
  request: Worker_Index_Request,
  env: Worker_Index_Env,
  config: Worker_Index_Config,
  url: Worker_Index_Url,
): Worker_Index_ResponsePromise {
  const denied: Worker_Index_OptionalResponse = authorizeAdmin(request, env);

  if (denied !== undefined) {
    return denied;
  }

  const now: Worker_Index_Date = new Date();
  const cutoffMs: Worker_Index_Number = now.getTime() - (config['settings']['banner_shown_retention_days'] * 86400000);
  const kv: Worker_Index_OptionalKvNamespace = (env !== undefined) ? env['CONSENT_LOGS'] : undefined;
  const filters: Worker_Index_ShownFilters = {
    bannerId: url.searchParams.get('banner_id') ?? undefined,
    from: url.searchParams.get('from') ?? undefined,
    to: url.searchParams.get('to') ?? undefined,
  };
  const shownRecords: Worker_Index_ShownRecords = (kv !== undefined) ? await listBannerShownRecordsFromKv(kv, filters['bannerId']) : [];
  const consentRecords: Worker_Index_Records = (kv !== undefined) ? await listConsentRecordsFromKv(kv, {
    maxRecords: config['settings']['max_records'],
    retentionDays: config['settings']['log_retention_days'],
    now,
  }, filters['bannerId']) : [];
  const events: Worker_Index_ShownRecords = filterBannerShownRecords(shownRecords, filters)
    .filter((record) => Date.parse(record['recorded_at']) >= cutoffMs)
    .sort((left, right) => Date.parse(right['recorded_at']) - Date.parse(left['recorded_at']))
    .map((record) => {
      const recordBanner: Worker_Index_OptionalBanner = config['banners'].find((candidate) => candidate['id'] === record['banner_id']);

      // Paths stored before log_banner_shown_path was turned off stay hidden until they expire.
      return (recordBanner !== undefined && recordBanner['log_banner_shown_path'] === true) ? record : {
        ...record,
        page_path: '',
      };
    });
  const includeEvents: Worker_Index_Boolean = url.searchParams.get('include') === 'events';

  return Response.json({
    weeks: computeBannerShownWeekly(events, consentRecords),
    total: events.length,
    ...((includeEvents === true) ? { events } : {}),
  }, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Index - List Consent Records From Kv.
 *
 * Reads current and legacy records while applying the per-banner report cap.
 * Only large records and older buckets need reads beyond the key listing.
 *
 * @param {Worker_Index_KvNamespace}    kv         - Kv.
 * @param {Worker_Index_PruneOptions}   options    - Options.
 * @param {Worker_Index_OptionalString} [bannerId] - Banner id.
 *
 * @returns {Worker_Index_RecordsPromise}
 *
 * @since 1.0.0
 */
async function listConsentRecordsFromKv(kv: Worker_Index_KvNamespace, options: Worker_Index_PruneOptions, bannerId?: Worker_Index_OptionalString): Worker_Index_RecordsPromise {
  const targetBannerId: Worker_Index_OptionalString = (bannerId !== undefined && bannerId !== '') ? bannerId : undefined;

  if (targetBannerId !== undefined && isValidBannerId(targetBannerId) === false) {
    return [];
  }

  const byBanner: Worker_Index_RecordsByBanner = new Map();
  const legacyPrefix: Worker_Index_String = 'consent_bucket:';

  for (const prefix of [
    CONSENT_RECORD_KEY_PREFIX,
    legacyPrefix,
  ]) {
    let cursor: Worker_Index_OptionalString = undefined;
    let complete: Worker_Index_Boolean = false;

    while (complete === false) {
      const keySuffix: Worker_Index_String = (prefix === CONSENT_RECORD_KEY_PREFIX) ? ':' : '';
      const keyPrefix: Worker_Index_String = (targetBannerId === undefined) ? prefix : `${prefix}${targetBannerId}${keySuffix}`;
      const page: Worker_Index_KvListResult = await kv.list({
        prefix: keyPrefix,
        ...((cursor !== undefined) ? { cursor } : {}),
      }) as Worker_Index_KvListResult;
      const records: Worker_Index_Records = [];

      if (prefix === CONSENT_RECORD_KEY_PREFIX) {
        const keys: Worker_Index_StringList = [];
        const reads: Worker_Index_KvReads = [];

        for (const key of page['keys']) {
          if (key['metadata'] === undefined || key['metadata'] === null) {
            keys.push(key['name']);

            continue;
          }

          const result: Worker_Index_ConsentRecordParse = consentRecordSchema.safeParse(key['metadata']);

          if (result['success'] === true) {
            records.push(result['data']);
          }
        }

        for (let index: Worker_Index_Number = 0; index < keys.length; index += 100) {
          reads.push(kv.get(keys.slice(index, index + 100)));
        }

        for (const values of await Promise.all(reads)) {
          for (const raw of values.values()) {
            appendConsentRecords(records, raw);
          }
        }
      } else {
        for (const key of page['keys']) {
          if (targetBannerId === undefined || key['name'] === keyPrefix) {
            appendConsentRecords(records, await kv.get(key['name']));
          }
        }
      }

      const touchedBanners: Worker_Index_StringSet = new Set();

      for (const record of records) {
        const id: Worker_Index_String = record['banner_id'];
        const group: Worker_Index_Records = byBanner.get(id) ?? [];

        group.push(record);

        byBanner.set(id, group);

        touchedBanners.add(id);
      }

      for (const id of touchedBanners) {
        const group: Worker_Index_Records = byBanner.get(id) ?? [];

        if (group.length > options['maxRecords']) {
          byBanner.set(id, pruneConsentRecords(group, options));
        }
      }

      complete = page['list_complete'] === true;
      cursor = page['cursor'];
    }
  }

  return Array.from(byBanner.values()).flatMap((records) => pruneConsentRecords(records, options));
}

/**
 * Index - Append Consent Records.
 *
 * Decodes a record or an older array of records. Skips invalid entries
 * without losing other valid records in the same legacy bucket. Older arrays
 * may carry extra fields, which are omitted from the current export format.
 *
 * @param {Worker_Index_Records} records - Records.
 * @param {Worker_Index_Origin}  raw     - Raw.
 *
 * @returns {Worker_Index_Void}
 *
 * @since 2.3.3
 */
function appendConsentRecords(records: Worker_Index_Records, raw: Worker_Index_Origin): Worker_Index_Void {
  if (raw === null) {
    return;
  }

  try {
    const parsed: Worker_Index_Unknown = JSON.parse(raw);

    for (const entry of (Array.isArray(parsed) === true) ? parsed : [parsed]) {
      const result: Worker_Index_ConsentRecordParse = (Array.isArray(parsed) === true) ? consentRecordSchema.strip().safeParse(entry) : consentRecordSchema.safeParse(entry);

      if (result['success'] === true) {
        records.push(result['data']);
      }
    }
  } catch {
    // Ignore malformed persisted JSON.
  }

  return;
}

/**
 * Index - Handle Admin Consents Get.
 *
 * Authenticates the caller via constant-time Bearer token comparison, reads
 * and filters consent records, and returns either JSON summary + rows or CSV.
 *
 * @param {Worker_Index_Request} request - Request.
 * @param {Worker_Index_Env}     env     - Env.
 * @param {Worker_Index_Config}  config  - Config.
 * @param {Worker_Index_Url}     url     - Url.
 *
 * @returns {Worker_Index_ResponsePromise}
 *
 * @since 1.0.0
 */
async function handleAdminConsentsGet(
  request: Worker_Index_Request,
  env: Worker_Index_Env,
  config: Worker_Index_Config,
  url: Worker_Index_Url,
): Worker_Index_ResponsePromise {
  const denied: Worker_Index_OptionalResponse = authorizeAdmin(request, env);

  if (denied !== undefined) {
    return denied;
  }

  const now: Worker_Index_Date = new Date();
  const pruneOptions: Worker_Index_PruneOptions = {
    maxRecords: config['settings']['max_records'],
    retentionDays: config['settings']['log_retention_days'],
    now,
  };
  const requestedBannerId: Worker_Index_OptionalString = url.searchParams.get('banner_id') ?? undefined;
  const rawRecords: Worker_Index_Records = (env !== undefined && env['CONSENT_LOGS'] !== undefined) ? await listConsentRecordsFromKv(env['CONSENT_LOGS'], pruneOptions, requestedBannerId) : [];
  const prunedRecords: Worker_Index_Records = pruneConsentRecords(rawRecords, pruneOptions);

  const methodParam: Worker_Index_Origin = url.searchParams.get('method');
  const reasonParam: Worker_Index_Origin = url.searchParams.get('reason');
  const stateParam: Worker_Index_Origin = url.searchParams.get('state');
  const isValidMethod: Worker_Index_Boolean = methodParam === 'accept-all'
    || methodParam === 'reject-all'
    || methodParam === 'custom'
    || methodParam === 'default';
  const isValidReason: Worker_Index_Boolean = reasonParam === ''
    || reasonParam === 'region'
    || reasonParam === 'gpc'
    || reasonParam === 'new-choice-added'
    || reasonParam === 'asked-again'
    || reasonParam === 'not-all-accepted';
  const filters: Worker_Index_Filters = {
    bannerId: requestedBannerId,
    from: url.searchParams.get('from') ?? undefined,
    to: url.searchParams.get('to') ?? undefined,
    method: (isValidMethod === true) ? methodParam as Worker_Index_Method : undefined,
    reason: (isValidReason === true) ? reasonParam as Worker_Index_Reason : undefined,
    tag: url.searchParams.get('tag') ?? undefined,
    state: (stateParam === 'on' || stateParam === 'off') ? stateParam as Worker_Index_State : undefined,
    country: url.searchParams.get('country') ?? undefined,
    consentIdPrefix: url.searchParams.get('id') ?? undefined,
  };

  const filteredRecords: Worker_Index_Records = filterConsentRecords(prunedRecords, filters);
  const format: Worker_Index_String = (url.searchParams.get('format') ?? 'json').toLowerCase();

  if (format === 'csv') {
    const keySet: Worker_Index_StringSet = new Set();

    for (const banner of config['banners']) {
      for (const tag of banner['tags']) {
        keySet.add(tag['key']);
      }
    }

    for (const record of filteredRecords) {
      for (const key of Object.keys(record['choices'])) {
        keySet.add(key);
      }
    }

    const csv: Worker_Index_String = exportConsentRecordsCsv(filteredRecords, [...keySet]);
    const dateStamp: Worker_Index_String = now.toISOString().slice(0, 10);

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="consent-log-${dateStamp}.csv"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  const summary: Worker_Index_Summary = computeConsentSummary(filteredRecords, now, 30);

  return Response.json({
    summary,
    records: filteredRecords,
    total: filteredRecords.length,
  }, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/**
 * Index - Create Worker.
 *
 * Builds the multi-banner CookieGate Cloudflare Worker handler with a bundled
 * configuration object instead of relying on 5 KB environment variable caps.
 *
 * @param {Worker_Index_Unknown} [rawConfig] - Raw config.
 *
 * @returns {Worker_Index_Handler}
 *
 * @since 1.0.0
 */
export function createWorker(rawConfig?: Worker_Index_Unknown): Worker_Index_Handler {
  let cachedConfig: Worker_Index_OptionalConfig = undefined;
  let configValid: Worker_Index_Boolean = false;

  try {
    cachedConfig = resolveBundledConfig(rawConfig);
    configValid = true;
  } catch {
    configValid = false;
  }

  return {
    async fetch(request: Worker_Index_Request, env?: Worker_Index_Env): Worker_Index_ResponsePromise {
      const url: Worker_Index_Url = new URL(request['url']);

      if (configValid === false || cachedConfig === undefined) {
        return Response.json({
          status: 'error',
          message: 'Invalid CookieGate configuration',
        }, {
          status: 500,
        });
      }

      const config: Worker_Index_Config = cachedConfig;

      if (url.pathname === '/') {
        if (request['method'] !== 'GET' && request['method'] !== 'HEAD') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET, HEAD' },
          });
        }

        return landingPage('CookieGate', 'https://github.com/cbnventures/cookiegate', request['method'] === 'HEAD');
      }

      if (url.pathname === '/health') {
        if (request['method'] !== 'GET') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET' },
          });
        }

        return Response.json({
          ok: true,
          service: 'cookiegate',
          banner_count: config['banners'].length,
        }, {
          status: 200,
          headers: { 'X-Content-Type-Options': 'nosniff' },
        });
      }

      const origin: Worker_Index_Origin = request['headers'].get('Origin');
      const bannerConfigId: Worker_Index_OptionalString = matchBannerRoute(url.pathname, 'config');

      if (bannerConfigId !== undefined) {
        if (request['method'] !== 'GET') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET' },
          });
        }

        return handleBannerConfigGet(request, config, bannerConfigId, origin);
      }

      if (url.pathname === '/v1/config') {
        if (request['method'] !== 'GET') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET' },
          });
        }

        const queryBannerId: Worker_Index_String = url.searchParams.get('banner_id') ?? '';

        return handleBannerConfigGet(request, config, queryBannerId, origin);
      }

      const bannerPolicyId: Worker_Index_OptionalString = matchBannerRoute(url.pathname, 'privacy-policy');

      if (bannerPolicyId !== undefined) {
        if (request['method'] !== 'GET') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET' },
          });
        }

        const banner: Worker_Index_OptionalBanner = findBannerById(config, bannerPolicyId);

        if (banner === undefined) {
          return Response.json({
            status: 'error',
            message: 'Banner not found',
          }, {
            status: 404,
            headers: { 'X-Content-Type-Options': 'nosniff' },
          });
        }

        return renderEmbeddedPolicyPage(banner, url.searchParams.get('locale') ?? undefined);
      }

      if (url.pathname === '/v1/banner.js') {
        if (request['method'] !== 'GET') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET' },
          });
        }

        const script: Worker_Index_String = renderBannerScript(url.origin);

        return new Response(script, {
          status: 200,
          headers: {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      if (url.pathname === '/v1/consent') {
        if (request['method'] === 'OPTIONS') {
          if (isAllowedOriginAnyBanner(origin, config) === false || origin === null) {
            return Response.json({
              status: 'error',
              message: 'Origin not allowed',
            }, {
              status: 403,
            });
          }

          return new Response(null, {
            status: 204,
            headers: {
              'Access-Control-Allow-Origin': origin,
              'Access-Control-Allow-Methods': 'POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type',
              'Vary': 'Origin',
            },
          });
        }

        if (request['method'] === 'POST') {
          const limited: Worker_Index_OptionalResponse = await guardConsentPost(request, env, config, origin);

          if (limited !== undefined) {
            return limited;
          }

          return handleConsentPost(request, env, config, origin);
        }

        return Response.json({
          status: 'error',
          message: 'Method not allowed',
        }, {
          status: 405,
          headers: { Allow: 'POST, OPTIONS' },
        });
      }

      if (url.pathname === '/v1/banner-shown') {
        if (request['method'] === 'OPTIONS') {
          if (isAllowedOriginAnyBanner(origin, config) === false || origin === null) {
            return Response.json({
              status: 'error',
              message: 'Origin not allowed',
            }, {
              status: 403,
            });
          }

          return new Response(null, {
            status: 204,
            headers: {
              'Access-Control-Allow-Origin': origin,
              'Access-Control-Allow-Methods': 'POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type',
              'Vary': 'Origin',
            },
          });
        }

        if (request['method'] === 'POST') {
          const limited: Worker_Index_OptionalResponse = await guardConsentPost(request, env, config, origin);

          if (limited !== undefined) {
            return limited;
          }

          return handleBannerShownPost(request, env, config, origin);
        }

        return Response.json({
          status: 'error',
          message: 'Method not allowed',
        }, {
          status: 405,
          headers: { Allow: 'POST, OPTIONS' },
        });
      }

      if (url.pathname === '/v1/admin/banner-shown') {
        if (request['method'] !== 'GET') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET' },
          });
        }

        return handleAdminBannerShownGet(request, env, config, url);
      }

      if (url.pathname === '/v1/admin/consents') {
        if (request['method'] !== 'GET') {
          return Response.json({
            status: 'error',
            message: 'Method not allowed',
          }, {
            status: 405,
            headers: { Allow: 'GET' },
          });
        }

        return handleAdminConsentsGet(request, env, config, url);
      }

      return Response.json({
        status: 'error',
        message: 'Not found',
      }, {
        status: 404,
      });
    },
  };
}

/**
 * Index - Handler.
 *
 * Default CookieGate Cloudflare Worker handler initialized with generic
 * starter defaults when invoked without a generated bundle wrapper.
 *
 * @since 0.0.0
 */
const handler: Worker_Index_Handler = createWorker();

export default handler;
