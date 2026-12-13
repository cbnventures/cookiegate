import { z } from 'zod';

import type {
  Lib_Schema_CreateDefaultBanner_Overrides,
  Lib_Schema_CreateDefaultBanner_Returns,
  Lib_Schema_CreateDefaultConfig_Returns,
  Lib_Schema_DefaultOptInRegions,
  Lib_Schema_DefaultTags,
  Lib_Schema_FindBannerById_BannerId,
  Lib_Schema_FindBannerById_Config,
  Lib_Schema_FindBannerById_Returns,
  Lib_Schema_IsValidBannerId_Returns,
  Lib_Schema_IsValidBannerId_Value,
  Lib_Schema_IsValidBaseDomain_Labels,
  Lib_Schema_IsValidBaseDomain_Returns,
  Lib_Schema_IsValidBaseDomain_Value,
  Lib_Schema_IsValidHttpsUrl_Parsed,
  Lib_Schema_IsValidHttpsUrl_Returns,
  Lib_Schema_IsValidHttpsUrl_Value,
  Lib_Schema_IsValidLocaleTag_Index,
  Lib_Schema_IsValidLocaleTag_Parts,
  Lib_Schema_IsValidLocaleTag_Returns,
  Lib_Schema_IsValidLocaleTag_Value,
  Lib_Schema_IsValidOrigin_IsLocalhost,
  Lib_Schema_IsValidOrigin_Parsed,
  Lib_Schema_IsValidOrigin_Returns,
  Lib_Schema_IsValidOrigin_Value,
  Lib_Schema_IsValidRegionCode_Country,
  Lib_Schema_IsValidRegionCode_Parts,
  Lib_Schema_IsValidRegionCode_Returns,
  Lib_Schema_IsValidRegionCode_Subregion,
  Lib_Schema_IsValidRegionCode_Value,
  Lib_Schema_IsValidTagKey_Returns,
  Lib_Schema_IsValidTagKey_Value,
  Lib_Schema_IsValidWorkerName_Returns,
  Lib_Schema_IsValidWorkerName_Value,
  Lib_Schema_ParseConfig_Input,
  Lib_Schema_ParseConfig_Returns,
  Lib_Schema_RequiresOptIn_Banner,
  Lib_Schema_RequiresOptIn_CombinedCode,
  Lib_Schema_RequiresOptIn_Country,
  Lib_Schema_RequiresOptIn_NormalizedCountry,
  Lib_Schema_RequiresOptIn_NormalizedRegion,
  Lib_Schema_RequiresOptIn_OptInSet,
  Lib_Schema_RequiresOptIn_Region,
  Lib_Schema_RequiresOptIn_Returns,
  Lib_Schema_StringSet,
} from '../types/lib/schema.d.ts';

/**
 * Schema - Country Codes.
 *
 * Shares assigned ISO 3166-1 alpha-2 codes with the browser to prevent
 * unknown locations from enabling optional tracking.
 *
 * @since 1.0.0
 */
export const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');

/**
 * Schema - Default Opt In Regions.
 *
 * Lists the 30 EU and EEA country codes plus Great Britain and Quebec.
 * Banners in opt-out mode still require prior opt-in for these regions.
 *
 * @since 1.0.0
 */
export const defaultOptInRegions: Lib_Schema_DefaultOptInRegions = [
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IS',
  'IE',
  'IT',
  'LV',
  'LI',
  'LT',
  'LU',
  'MT',
  'NL',
  'NO',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
  'GB',
  'CA-QC',
];

/**
 * Schema - Default Tags.
 *
 * Defines the starter optional tracking tags managed by CookieGate.
 * Strictly necessary storage stays active and is not listed as optional.
 *
 * @since 1.0.0
 */
export const defaultTags: Lib_Schema_DefaultTags = [
  {
    key: 'google_analytics',
    label: 'Google Analytics',
    description: 'Measures page views and traffic trends on this site.',
  },
  {
    key: 'microsoft_clarity',
    label: 'Microsoft Clarity',
    description: 'Records anonymized clicks and scrolling to help improve site usability.',
  },
];

/**
 * Schema - Is Valid Banner ID.
 *
 * Verifies that a banner identifier is a clean lowercase slug suitable for
 * URL paths and HTML data attributes.
 *
 * @param {Lib_Schema_IsValidBannerId_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidBannerId_Returns}
 *
 * @since 1.0.0
 */
export function isValidBannerId(value: Lib_Schema_IsValidBannerId_Value): Lib_Schema_IsValidBannerId_Returns {
  if (value.length === 0 || value.length > 64) {
    return false;
  }

  const first: Lib_Schema_IsValidBannerId_Value = value.charAt(0);
  const firstLower: Lib_Schema_IsValidBannerId_Returns = first >= 'a' && first <= 'z';
  const firstDigit: Lib_Schema_IsValidBannerId_Returns = first >= '0' && first <= '9';

  if (firstLower === false && firstDigit === false) {
    return false;
  }

  for (const ch of value) {
    const isLower: Lib_Schema_IsValidBannerId_Returns = ch >= 'a' && ch <= 'z';
    const isDigit: Lib_Schema_IsValidBannerId_Returns = ch >= '0' && ch <= '9';
    const isSep: Lib_Schema_IsValidBannerId_Returns = ch === '_' || ch === '-';

    if (
      isLower === false
      && isDigit === false
      && isSep === false
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Schema - Is Valid Tag Key.
 *
 * Verifies that a tag key starts with a lowercase letter and contains
 * only lowercase letters, digits, underscores, or hyphens.
 *
 * @param {Lib_Schema_IsValidTagKey_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidTagKey_Returns}
 *
 * @since 1.0.0
 */
export function isValidTagKey(value: Lib_Schema_IsValidTagKey_Value): Lib_Schema_IsValidTagKey_Returns {
  if (
    value.length === 0
    || value.length > 64
    || value === '__proto__'
    || value === 'constructor'
    || value === 'prototype'
  ) {
    return false;
  }

  const first: Lib_Schema_IsValidTagKey_Value = value.charAt(0);

  if (first < 'a' || first > 'z') {
    return false;
  }

  for (const ch of value) {
    const isLower: Lib_Schema_IsValidTagKey_Returns = ch >= 'a' && ch <= 'z';
    const isDigit: Lib_Schema_IsValidTagKey_Returns = ch >= '0' && ch <= '9';
    const isSep: Lib_Schema_IsValidTagKey_Returns = ch === '_' || ch === '-';

    if (
      isLower === false
      && isDigit === false
      && isSep === false
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Schema - Is Valid HTTPS URL.
 *
 * Checks that a configured URL parses cleanly and uses the HTTPS protocol.
 * Rejecting other schemes prevents unsafe links in the consent banner.
 *
 * @param {Lib_Schema_IsValidHttpsUrl_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidHttpsUrl_Returns}
 *
 * @since 1.0.0
 */
export function isValidHttpsUrl(value: Lib_Schema_IsValidHttpsUrl_Value): Lib_Schema_IsValidHttpsUrl_Returns {
  try {
    const parsed: Lib_Schema_IsValidHttpsUrl_Parsed = new URL(value);

    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Schema - Is Valid Origin.
 *
 * Verifies that an allowed origin is an exact HTTPS origin or localhost HTTP
 * origin without wildcards or paths.
 *
 * @param {Lib_Schema_IsValidOrigin_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidOrigin_Returns}
 *
 * @since 1.0.0
 */
export function isValidOrigin(value: Lib_Schema_IsValidOrigin_Value): Lib_Schema_IsValidOrigin_Returns {
  if (value.includes('*') === true) {
    return false;
  }

  try {
    const parsed: Lib_Schema_IsValidOrigin_Parsed = new URL(value);

    if (parsed.origin !== value) {
      return false;
    }

    if (parsed.protocol === 'https:') {
      return true;
    }

    const isLocalhost: Lib_Schema_IsValidOrigin_IsLocalhost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';

    return parsed.protocol === 'http:' && isLocalhost;
  } catch {
    return false;
  }
}

/**
 * Schema - Is Valid Region Code.
 *
 * Validates an ISO two-letter country code or hyphenated country-region code.
 * Rejecting malformed strings keeps regional opt-in matching deterministic.
 *
 * @param {Lib_Schema_IsValidRegionCode_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidRegionCode_Returns}
 *
 * @since 1.0.0
 */
function isValidRegionCode(value: Lib_Schema_IsValidRegionCode_Value): Lib_Schema_IsValidRegionCode_Returns {
  const parts: Lib_Schema_IsValidRegionCode_Parts = value.split('-');

  if (parts.length < 1 || parts.length > 2) {
    return false;
  }

  const country: Lib_Schema_IsValidRegionCode_Country = parts[0] ?? '';

  if (country.length !== 2) {
    return false;
  }

  for (const ch of country) {
    const isUpper: Lib_Schema_IsValidRegionCode_Returns = ch >= 'A' && ch <= 'Z';
    const isLower: Lib_Schema_IsValidRegionCode_Returns = ch >= 'a' && ch <= 'z';

    if (isUpper === false && isLower === false) {
      return false;
    }
  }

  if (parts.length === 1) {
    return true;
  }

  const subregion: Lib_Schema_IsValidRegionCode_Subregion = parts[1] ?? '';

  if (subregion.length < 1 || subregion.length > 4) {
    return false;
  }

  for (const ch of subregion) {
    const isUpper: Lib_Schema_IsValidRegionCode_Returns = ch >= 'A' && ch <= 'Z';
    const isLower: Lib_Schema_IsValidRegionCode_Returns = ch >= 'a' && ch <= 'z';
    const isDigit: Lib_Schema_IsValidRegionCode_Returns = ch >= '0' && ch <= '9';

    if (
      isUpper === false
      && isLower === false
      && isDigit === false
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Schema - HTTPS URL Schema.
 *
 * Validates external legal policy links so only HTTPS destinations are accepted.
 * Rejecting non-HTTPS protocols protects banner links from script injection.
 *
 * @since 1.0.0
 */
const httpsUrlSchema = z.string().refine(isValidHttpsUrl, {
  message: 'Must be a valid https:// URL.',
});

/**
 * Schema - Origin Schema.
 *
 * Validates exact HTTPS or localhost HTTP origins without wildcards or paths.
 * Strict origin entries protect CORS headers and consent POST routes.
 *
 * @since 1.0.0
 */
const originSchema = z.string().refine(isValidOrigin, {
  message: 'Must be an exact https:// origin or http://localhost origin without wildcards or paths.',
});

/**
 * Schema - Is Ascii Alpha.
 *
 * Checks whether a single character is an ASCII letter (A-Z or a-z).
 * Used to validate BCP-47 language, script, and region subtags.
 *
 * @param {Lib_Schema_IsValidLocaleTag_Value} ch - Ch.
 *
 * @returns {Lib_Schema_IsValidLocaleTag_Returns}
 *
 * @since 1.0.0
 */
function isAsciiAlpha(ch: Lib_Schema_IsValidLocaleTag_Value): Lib_Schema_IsValidLocaleTag_Returns {
  const isLower: Lib_Schema_IsValidLocaleTag_Returns = ch >= 'a' && ch <= 'z';
  const isUpper: Lib_Schema_IsValidLocaleTag_Returns = ch >= 'A' && ch <= 'Z';

  return isLower || isUpper;
}

/**
 * Schema - Is Ascii Digit.
 *
 * Checks whether a single character is an ASCII digit (0-9).
 * Used to validate numeric BCP-47 region and variant subtags.
 *
 * @param {Lib_Schema_IsValidLocaleTag_Value} ch - Ch.
 *
 * @returns {Lib_Schema_IsValidLocaleTag_Returns}
 *
 * @since 1.0.0
 */
function isAsciiDigit(ch: Lib_Schema_IsValidLocaleTag_Value): Lib_Schema_IsValidLocaleTag_Returns {
  return ch >= '0' && ch <= '9';
}

/**
 * Schema - Is Valid Locale Tag.
 *
 * Verifies that a locale identifier matches a strict BCP-47 language tag
 * (for example, en, fr, fr-CA, zh-Hans-CN, or ar) without underscores or
 * prototype-pollution keys.
 *
 * @param {Lib_Schema_IsValidLocaleTag_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidLocaleTag_Returns}
 *
 * @since 1.0.0
 */
export function isValidLocaleTag(value: Lib_Schema_IsValidLocaleTag_Value): Lib_Schema_IsValidLocaleTag_Returns {
  if (
    value.length < 2
    || value.length > 35
    || value === '__proto__'
    || value === 'constructor'
    || value === 'prototype'
  ) {
    return false;
  }

  const parts: Lib_Schema_IsValidLocaleTag_Parts = value.split('-');
  const lang: Lib_Schema_IsValidLocaleTag_Value = parts[0] ?? '';

  if (lang.length < 2 || lang.length > 3) {
    return false;
  }

  for (const ch of lang) {
    if (isAsciiAlpha(ch) === false) {
      return false;
    }
  }

  let idx: Lib_Schema_IsValidLocaleTag_Index = 1;

  if (idx < parts.length) {
    const maybeScript: Lib_Schema_IsValidLocaleTag_Value = parts[idx] ?? '';

    if (maybeScript.length === 4) {
      let allAlpha: Lib_Schema_IsValidLocaleTag_Returns = true;

      for (const ch of maybeScript) {
        if (isAsciiAlpha(ch) === false) {
          allAlpha = false;
        }
      }

      if (allAlpha === true) {
        idx += 1;
      }
    }
  }

  if (idx < parts.length) {
    const maybeRegion: Lib_Schema_IsValidLocaleTag_Value = parts[idx] ?? '';

    if (maybeRegion.length === 2) {
      let allAlpha: Lib_Schema_IsValidLocaleTag_Returns = true;

      for (const ch of maybeRegion) {
        if (isAsciiAlpha(ch) === false) {
          allAlpha = false;
        }
      }

      if (allAlpha === true) {
        idx += 1;
      }
    } else if (maybeRegion.length === 3) {
      let allDigits: Lib_Schema_IsValidLocaleTag_Returns = true;

      for (const ch of maybeRegion) {
        if (isAsciiDigit(ch) === false) {
          allDigits = false;
        }
      }

      if (allDigits === true) {
        idx += 1;
      }
    }
  }

  while (idx < parts.length) {
    const variant: Lib_Schema_IsValidLocaleTag_Value = parts[idx] ?? '';
    const first: Lib_Schema_IsValidLocaleTag_Value = variant.charAt(0);
    const validFour: Lib_Schema_IsValidLocaleTag_Returns = variant.length === 4 && isAsciiDigit(first) === true;
    const validLong: Lib_Schema_IsValidLocaleTag_Returns = variant.length >= 5 && variant.length <= 8;

    if (validFour === false && validLong === false) {
      return false;
    }

    for (const ch of variant) {
      if (isAsciiAlpha(ch) === false && isAsciiDigit(ch) === false) {
        return false;
      }
    }

    idx += 1;
  }

  return true;
}

/**
 * Schema - Region Code Schema.
 *
 * Validates ISO country and country-region entries in opt_in_regions.
 * Normalized codes ensure regional opt-in lookups behave deterministically.
 *
 * @since 1.0.0
 */
const regionCodeSchema = z.string().refine(isValidRegionCode, {
  message: 'Must be a valid ISO country or country-region code (for example, DE or CA-QC).',
});

/**
 * Schema - Embedded Privacy Policy Schema.
 *
 * Validates an inline privacy policy title, Markdown or plain-text body, and
 * optional YYYY-MM-DD last_updated date rendered in the banner modal and
 * hosted at /v1/banners/:id/privacy-policy.
 *
 * @since 1.0.0
 */
const embeddedPrivacyPolicySchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  last_updated: z.iso.date().optional(),
}).strict();

/**
 * Schema - Tag Schema.
 *
 * Validates one optional tracking tag entry in a hosted banner.
 * Each tag requires a slug key, display label, and plain description.
 *
 * @since 1.0.0
 */
const tagSchema = z.object({
  key: z.string().refine(isValidTagKey, {
    message: 'Tag key must start with a lowercase letter and contain only lowercase letters, numbers, underscores, or hyphens.',
  }),
  label: z.string().min(1),
  description: z.string().min(1),
}).strict();

/**
 * Schema - Banner Copy Schema.
 *
 * Validates customizable banner text labels for a hosted CookieGate banner.
 * Defaults supply neutral copy and equal-prominence action labels.
 *
 * @since 1.0.0
 */
const bannerCopySchema = z.object({
  title: z.string().min(1).default('Your privacy choices'),
  description: z.string().min(1).default('Review which optional cookies and similar technologies are active. You can reject all or change individual settings.'),
  accept_all_label: z.string().min(1).default('Accept all'),
  reject_all_label: z.string().min(1).default('Reject all'),
  preferences_label: z.string().min(1).default('Preferences'),
  save_label: z.string().min(1).default('Save preferences'),
}).strict();

/**
 * Schema - Locale Tag Schema.
 *
 * Validates BCP-47 locale tags for default_locale and translations keys.
 * Rejects malformed tags, underscores, and prototype-pollution keys.
 *
 * @since 1.0.0
 */
const localeTagSchema = z.string().refine(isValidLocaleTag, {
  message: 'Must be a valid BCP-47 locale tag (for example, en, fr, fr-CA, zh-CN, or ar).',
});

/**
 * Schema - Tag Key Schema.
 *
 * Validates tag keys inside per-locale translation overrides.
 * Keeps translated tag keys aligned with banner tag slugs.
 *
 * @since 1.0.0
 */
const tagKeySchema = z.string().refine(isValidTagKey, {
  message: 'Tag key must start with a lowercase letter and contain only lowercase letters, numbers, underscores, or hyphens.',
});

/**
 * Schema - Banner Translation Schema.
 *
 * Validates optional per-locale overrides for banner copy, tag labels,
 * legal links, embedded privacy policies, and UI chrome labels.
 *
 * @since 1.0.0
 */
const bannerTranslationSchema = z.object({
  banner: z.object({
    title: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    accept_all_label: z.string().min(1).optional(),
    reject_all_label: z.string().min(1).optional(),
    preferences_label: z.string().min(1).optional(),
    save_label: z.string().min(1).optional(),
  }).strict().optional(),
  tags: z.record(tagKeySchema, z.object({
    label: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
  }).strict()).optional(),
  privacy_policy_url: httpsUrlSchema.optional(),
  terms_url: httpsUrlSchema.optional(),
  embedded_privacy_policy: embeddedPrivacyPolicySchema.optional(),
  ui: z.object({
    privacy_policy_link: z.string().min(1).optional(),
    terms_link: z.string().min(1).optional(),
    dismiss_label: z.string().min(1).optional(),
    close_label: z.string().min(1).optional(),
    location_prefix: z.string().min(1).optional(),
    policy_version_prefix: z.string().min(1).optional(),
    gpc_notice: z.string().min(1).optional(),
    blocked_notice: z.string().min(1).optional(),
    required_label: z.string().min(1).optional(),
    last_updated_prefix: z.string().min(1).optional(),
  }).strict().optional(),
}).strict();

/**
 * Schema - Banner Definition Schema.
 *
 * Validates one hosted banner configuration including its design preset,
 * origin allowlist, privacy policy source, and optional tracking tags.
 *
 * @since 1.0.0
 */
export const bannerDefinitionSchema = z.object({
  id: z.string().refine(isValidBannerId, {
    message: 'Banner id must match ^[a-z0-9][a-z0-9_-]{0,63}$.',
  }),
  name: z.string().min(1),
  entity_name: z.string().min(1),
  privacy_policy_url: httpsUrlSchema.optional(),
  embedded_privacy_policy: embeddedPrivacyPolicySchema.optional(),
  terms_url: httpsUrlSchema.optional(),
  policy_version: z.string().min(1),
  allowed_origins: z.array(originSchema).min(1),
  default_mode: z.enum([
    'opt-in',
    'opt-out',
  ]).default('opt-in'),
  opt_in_regions: z.array(regionCodeSchema).default(() => [...defaultOptInRegions]),
  mask: z.boolean().default(false),
  dismissible: z.boolean().default(true),
  show_location: z.boolean().default(false),
  reject_all: z.enum([
    'always',
    'as-required',
  ]).default('always'),
  opt_out_default_on: z.boolean().default(false),
  honor_gpc: z.boolean().default(true),
  design: z.enum([
    'minimal-bar',
    'floating-card',
    'frosted-glass',
    'docs-native',
  ]).default('docs-native'),
  position: z.enum([
    'bottom-bar',
    'bottom-left',
    'bottom-right',
  ]).default('bottom-right'),
  tags: z.array(tagSchema).default(() => defaultTags.map((tag) => ({ ...tag }))),
  banner: bannerCopySchema.default(() => ({
    title: 'Your privacy choices',
    description: 'Review which optional cookies and similar technologies are active. You can reject all or change individual settings.',
    accept_all_label: 'Accept all',
    reject_all_label: 'Reject all',
    preferences_label: 'Preferences',
    save_label: 'Save preferences',
  })),
  default_locale: localeTagSchema.default('en'),
  translations: z.record(localeTagSchema, bannerTranslationSchema).optional(),
}).strict().refine(
  (banner) => banner['privacy_policy_url'] !== undefined || banner['embedded_privacy_policy'] !== undefined,
  {
    message: 'Each banner must define at least one of privacy_policy_url or embedded_privacy_policy.',
    path: ['privacy_policy_url'],
  },
).refine(
  (banner) => {
    const keys: Lib_Schema_StringSet = new Set(banner['tags'].map((tag) => tag['key']));

    return keys.size === banner['tags'].length;
  },
  {
    message: 'Tag keys must be unique within a banner.',
    path: ['tags'],
  },
);

/**
 * Schema - Is Valid Base Domain.
 *
 * Verifies that a custom domain hostname contains only lowercase DNS labels
 * separated by dots without protocols, paths, ports, or wildcards.
 *
 * @param {Lib_Schema_IsValidBaseDomain_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidBaseDomain_Returns}
 *
 * @since 1.0.0
 */
export function isValidBaseDomain(value: Lib_Schema_IsValidBaseDomain_Value): Lib_Schema_IsValidBaseDomain_Returns {
  if (
    value.length < 3
    || value.length > 253
    || value.includes('://') === true
    || value.includes('/') === true
    || value.includes(':') === true
    || value.includes('*') === true
  ) {
    return false;
  }

  const labels: Lib_Schema_IsValidBaseDomain_Labels = value.split('.');

  if (labels.length < 2) {
    return false;
  }

  for (const label of labels) {
    if (
      label.length === 0
      || label.length > 63
      || label.startsWith('-') === true
      || label.endsWith('-') === true
    ) {
      return false;
    }

    for (const ch of label) {
      const isLower: Lib_Schema_IsValidBaseDomain_Returns = ch >= 'a' && ch <= 'z';
      const isDigit: Lib_Schema_IsValidBaseDomain_Returns = ch >= '0' && ch <= '9';
      const isHyphen: Lib_Schema_IsValidBaseDomain_Returns = ch === '-';

      if (
        isLower === false
        && isDigit === false
        && isHyphen === false
      ) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Schema - Is Valid Worker Name.
 *
 * Verifies that a Cloudflare Worker name is a lowercase slug containing only
 * letters, digits, underscores, or hyphens within Cloudflare's length limits.
 *
 * @param {Lib_Schema_IsValidWorkerName_Value} value - Value.
 *
 * @returns {Lib_Schema_IsValidWorkerName_Returns}
 *
 * @since 1.0.0
 */
export function isValidWorkerName(value: Lib_Schema_IsValidWorkerName_Value): Lib_Schema_IsValidWorkerName_Returns {
  if (
    value.length === 0
    || value.length > 63
    || value.startsWith('-') === true
    || value.endsWith('-') === true
  ) {
    return false;
  }

  for (const ch of value) {
    const isLower: Lib_Schema_IsValidWorkerName_Returns = ch >= 'a' && ch <= 'z';
    const isDigit: Lib_Schema_IsValidWorkerName_Returns = ch >= '0' && ch <= '9';
    const isSep: Lib_Schema_IsValidWorkerName_Returns = ch === '-' || ch === '_';

    if (
      isLower === false
      && isDigit === false
      && isSep === false
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Schema - Settings Schema.
 *
 * Validates nested worker and retention settings shared across CLI commands,
 * Wrangler generation, and Cloudflare Worker runtime behavior.
 *
 * @since 1.0.0
 */
export const settingsSchema = z.object({
  worker_name: z.string().refine(isValidWorkerName, {
    message: 'worker_name must be a valid lowercase Cloudflare Worker name.',
  }).default('cookiegate'),
  base_domain: z.string().refine(isValidBaseDomain, {
    message: 'base_domain must be a valid lowercase domain name without protocol or path (for example, consent.example.com).',
  }).optional(),
  log_retention_days: z.number().int().positive().default(1095),
  max_records: z.number().int().positive().default(20000),
}).strict();

/**
 * Schema - Cookie Gate Config Schema.
 *
 * Enforces the strict multi-banner configuration contract for CookieGate
 * deployments, including nested settings and unique banner IDs.
 *
 * @since 1.0.0
 */
export const cookieGateConfigSchema = z.object({
  settings: settingsSchema.default(() => ({
    worker_name: 'cookiegate',
    base_domain: 'consent.example.com',
    log_retention_days: 1095,
    max_records: 20000,
  })),
  banners: z.array(bannerDefinitionSchema).min(1),
}).strict().refine(
  (config) => {
    const ids: Lib_Schema_StringSet = new Set(config['banners'].map((banner) => banner['id']));

    return ids.size === config['banners'].length;
  },
  {
    message: 'Banner IDs must be unique across the banners array.',
    path: ['banners'],
  },
);

/**
 * Schema - Cloudflare Error Schema.
 *
 * Validates one error entry returned inside a Cloudflare REST API envelope.
 * Used by the Cloudflare adapter to format actionable failure messages.
 *
 * @since 1.0.0
 */
const cloudflareErrorSchema = z.object({
  code: z.number().optional(),
  message: z.string(),
}).passthrough();

/**
 * Schema - Cloudflare Envelope Schema.
 *
 * Validates the standard outer envelope returned by Cloudflare REST v4 calls.
 * Keeps external API responses strictly checked before reading result fields.
 *
 * @since 1.0.0
 */
export const cloudflareEnvelopeSchema = z.object({
  success: z.boolean(),
  errors: z.array(cloudflareErrorSchema).default([]),
  result: z.unknown().optional(),
  result_info: z.object({
    cursor: z.string().optional(),
  }).passthrough().optional(),
}).passthrough();

/**
 * Schema - Cloudflare Zones Schema.
 *
 * Validates the zone list payload returned by GET /zones?name=...
 * Extracts zone ID, zone name, and owning Cloudflare account ID.
 *
 * @since 1.0.0
 */
export const cloudflareZonesSchema = z.array(z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  account: z.object({
    id: z.string().min(1),
  }).passthrough(),
}).passthrough());

/**
 * Schema - Cloudflare Kv Namespace Schema.
 *
 * Validates a single Cloudflare Workers KV namespace record returned by
 * creation or listing API calls.
 *
 * @since 1.0.0
 */
export const cloudflareKvNamespaceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
}).passthrough();

/**
 * Schema - Cloudflare Kv Namespaces Schema.
 *
 * Validates the array of KV namespace records returned by the list endpoint.
 * Used when locating or creating the CONSENT_LOGS namespace.
 *
 * @since 1.0.0
 */
export const cloudflareKvNamespacesSchema = z.array(cloudflareKvNamespaceSchema);

/**
 * Schema - Cloudflare Worker Secrets Schema.
 *
 * Validates the list of secret names attached to a Cloudflare Worker script.
 * Cloudflare never returns secret values, only their registered names.
 *
 * @since 1.0.0
 */
export const cloudflareWorkerSecretsSchema = z.array(z.object({
  name: z.string().min(1),
}).passthrough());

/**
 * Schema - Cloudflare Worker Domains Schema.
 *
 * Validates custom domain records attached to Workers on a Cloudflare account.
 * Used after deployment to confirm the configured base_domain is bound.
 *
 * @since 1.0.0
 */
export const cloudflareWorkerDomainsSchema = z.array(z.object({
  hostname: z.string().min(1),
  service: z.string().min(1),
}).passthrough());

/**
 * Schema - Create Default Banner.
 *
 * Builds a clean generic starter banner definition with zero hardcoded real
 * organization names or production URLs.
 *
 * @param {Lib_Schema_CreateDefaultBanner_Overrides} [overrides] - Overrides.
 *
 * @returns {Lib_Schema_CreateDefaultBanner_Returns}
 *
 * @since 1.0.0
 */
export function createDefaultBanner(overrides: Lib_Schema_CreateDefaultBanner_Overrides = {}): Lib_Schema_CreateDefaultBanner_Returns {
  return {
    id: 'main-site',
    name: 'Main Website',
    entity_name: 'Example Organization',
    privacy_policy_url: 'https://example.com/privacy',
    terms_url: 'https://example.com/terms',
    policy_version: '2026-12-12',
    allowed_origins: ['https://example.com'],
    default_mode: 'opt-in',
    opt_in_regions: [...defaultOptInRegions],
    mask: false,
    dismissible: true,
    show_location: false,
    reject_all: 'always',
    opt_out_default_on: false,
    honor_gpc: true,
    design: 'docs-native',
    position: 'bottom-right',
    tags: defaultTags.map((tag) => ({ ...tag })),
    banner: {
      title: 'Your privacy choices',
      description: 'Review which optional cookies and similar technologies are active. You can reject all or change individual settings.',
      accept_all_label: 'Accept all',
      reject_all_label: 'Reject all',
      preferences_label: 'Preferences',
      save_label: 'Save preferences',
    },
    ...overrides,
  };
}

/**
 * Schema - Create Default Config.
 *
 * Builds a clean generic multi-banner starter configuration for new
 * self-hosted CookieGate deployments.
 *
 * @returns {Lib_Schema_CreateDefaultConfig_Returns}
 *
 * @since 1.0.0
 */
export function createDefaultConfig(): Lib_Schema_CreateDefaultConfig_Returns {
  return {
    settings: {
      worker_name: 'cookiegate',
      base_domain: 'consent.example.com',
      log_retention_days: 1095,
      max_records: 20000,
    },
    banners: [createDefaultBanner()],
  };
}

/**
 * Schema - Parse Config.
 *
 * Validates unknown input against the strict multi-banner CookieGate schema.
 * Both the CLI and the Cloudflare Worker share this entry point.
 *
 * @param {Lib_Schema_ParseConfig_Input} input - Input.
 *
 * @returns {Lib_Schema_ParseConfig_Returns}
 *
 * @since 1.0.0
 */
export function parseConfig(input: Lib_Schema_ParseConfig_Input): Lib_Schema_ParseConfig_Returns {
  return cookieGateConfigSchema.parse(input);
}

/**
 * Schema - Find Banner By ID.
 *
 * Looks up a banner definition by its unique slug identifier.
 * Returns undefined when no configured banner matches the requested ID.
 *
 * @param {Lib_Schema_FindBannerById_Config}   config   - Config.
 * @param {Lib_Schema_FindBannerById_BannerId} bannerId - Banner id.
 *
 * @returns {Lib_Schema_FindBannerById_Returns}
 *
 * @since 1.0.0
 */
export function findBannerById(
  config: Lib_Schema_FindBannerById_Config,
  bannerId: Lib_Schema_FindBannerById_BannerId,
): Lib_Schema_FindBannerById_Returns {
  return config['banners'].find((banner) => banner['id'] === bannerId);
}

/**
 * Schema - Requires Opt In.
 *
 * Determines whether prior affirmative opt-in consent is required for a
 * visitor's coarse country and region under a specific banner's policy.
 * Missing or unknown geographic values always fail closed and return true.
 *
 * @param {Lib_Schema_RequiresOptIn_Country} country - Country.
 * @param {Lib_Schema_RequiresOptIn_Region}  region  - Region.
 * @param {Lib_Schema_RequiresOptIn_Banner}  banner  - Banner.
 *
 * @returns {Lib_Schema_RequiresOptIn_Returns}
 *
 * @since 1.0.0
 */
export function requiresOptIn(
  country: Lib_Schema_RequiresOptIn_Country,
  region: Lib_Schema_RequiresOptIn_Region,
  banner: Lib_Schema_RequiresOptIn_Banner,
): Lib_Schema_RequiresOptIn_Returns {
  if (banner['default_mode'] !== 'opt-out') {
    return true;
  }

  const normalizedCountry: Lib_Schema_RequiresOptIn_NormalizedCountry = (country ?? '').trim().toUpperCase();

  if (
    normalizedCountry.length !== 2
    || isValidRegionCode(normalizedCountry) === false
    || countryCodes.includes(normalizedCountry) === false
  ) {
    return true;
  }

  const normalizedRegion: Lib_Schema_RequiresOptIn_NormalizedRegion = (region ?? '').trim().toUpperCase();
  const combinedCode: Lib_Schema_RequiresOptIn_CombinedCode = (normalizedRegion !== '') ? `${normalizedCountry}-${normalizedRegion}` : normalizedCountry;
  const optInSet: Lib_Schema_RequiresOptIn_OptInSet = new Set(
    banner['opt_in_regions'].map((entry) => entry.trim().toUpperCase()),
  );

  if (
    (
      normalizedRegion === ''
      || isValidRegionCode(combinedCode) === false
    )
    && banner['opt_in_regions'].some((code) => code.toUpperCase().startsWith(`${normalizedCountry}-`)) === true
  ) {
    return true;
  }

  return optInSet.has(combinedCode) || optInSet.has(normalizedCountry);
}
