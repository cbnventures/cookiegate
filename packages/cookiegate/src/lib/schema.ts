import { z } from 'zod';

import { PATTERN_CLOUDFLARE_ACCOUNT_ID, PATTERN_DNS_LABEL } from './regex.js';

import type {
  Lib_Schema_BannerPresets,
  Lib_Schema_CollectBannerWarnings_Banner,
  Lib_Schema_CollectBannerWarnings_HonorGpcRegions,
  Lib_Schema_CollectBannerWarnings_MatchingOrigin,
  Lib_Schema_CollectBannerWarnings_PolicyUrl,
  Lib_Schema_CollectBannerWarnings_RejectAll,
  Lib_Schema_CollectBannerWarnings_Returns,
  Lib_Schema_CollectBannerWarnings_Warnings,
  Lib_Schema_CollectConfigWarnings_Config,
  Lib_Schema_CollectConfigWarnings_RetentionDays,
  Lib_Schema_CollectConfigWarnings_Returns,
  Lib_Schema_CollectConfigWarnings_Warnings,
  Lib_Schema_CreateDefaultBanner_Overrides,
  Lib_Schema_CreateDefaultBanner_Preset,
  Lib_Schema_CreateDefaultBanner_PresetValues,
  Lib_Schema_CreateDefaultBanner_Returns,
  Lib_Schema_CreateDefaultConfig_Returns,
  Lib_Schema_DefaultConsentMaxAgeDays,
  Lib_Schema_DefaultOptInRegions,
  Lib_Schema_DefaultTags,
  Lib_Schema_FindBannerById_BannerId,
  Lib_Schema_FindBannerById_Config,
  Lib_Schema_FindBannerById_Returns,
  Lib_Schema_FindRegionsOutsideOptIn_Code,
  Lib_Schema_FindRegionsOutsideOptIn_OptInRegions,
  Lib_Schema_FindRegionsOutsideOptIn_OptInSet,
  Lib_Schema_FindRegionsOutsideOptIn_RejectAllRegions,
  Lib_Schema_FindRegionsOutsideOptIn_Returns,
  Lib_Schema_HonorsGpc_Banner,
  Lib_Schema_HonorsGpc_CombinedCode,
  Lib_Schema_HonorsGpc_Country,
  Lib_Schema_HonorsGpc_HonorGpcRegions,
  Lib_Schema_HonorsGpc_NormalizedCountry,
  Lib_Schema_HonorsGpc_NormalizedRegion,
  Lib_Schema_HonorsGpc_Region,
  Lib_Schema_HonorsGpc_RegionSet,
  Lib_Schema_HonorsGpc_Returns,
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
  Lib_Schema_MaxBannerShownRetentionDays,
  Lib_Schema_ParseConfig_Input,
  Lib_Schema_ParseConfig_Returns,
  Lib_Schema_PresetDefaults,
  Lib_Schema_RejectAllRegionsIssueInput,
  Lib_Schema_RequiresOptIn_Banner,
  Lib_Schema_RequiresOptIn_CombinedCode,
  Lib_Schema_RequiresOptIn_Country,
  Lib_Schema_RequiresOptIn_NormalizedCountry,
  Lib_Schema_RequiresOptIn_NormalizedRegion,
  Lib_Schema_RequiresOptIn_OptInSet,
  Lib_Schema_RequiresOptIn_Region,
  Lib_Schema_RequiresOptIn_Returns,
  Lib_Schema_RequiresRejectAll_Banner,
  Lib_Schema_RequiresRejectAll_CombinedCode,
  Lib_Schema_RequiresRejectAll_Country,
  Lib_Schema_RequiresRejectAll_NormalizedCountry,
  Lib_Schema_RequiresRejectAll_NormalizedRegion,
  Lib_Schema_RequiresRejectAll_Region,
  Lib_Schema_RequiresRejectAll_RegionSet,
  Lib_Schema_RequiresRejectAll_RejectAllRegions,
  Lib_Schema_RequiresRejectAll_Returns,
  Lib_Schema_ResolveRejectAll_Defaults,
  Lib_Schema_ResolveRejectAll_LegacyMap,
  Lib_Schema_ResolveRejectAll_Placement,
  Lib_Schema_ResolveRejectAll_Preset,
  Lib_Schema_ResolveRejectAll_Returns,
  Lib_Schema_ResolveRejectAll_Value,
  Lib_Schema_StringSet,
  Lib_Schema_StripLegacyBannerKeys_Banners,
  Lib_Schema_StripLegacyBannerKeys_Input,
  Lib_Schema_StripLegacyBannerKeys_RemovedMask,
  Lib_Schema_StripLegacyBannerKeys_Returns,
  Lib_Schema_ToLegacyRejectAllMode_RejectAll,
  Lib_Schema_ToLegacyRejectAllMode_Returns,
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
 * Schema - Default Consent Max Age Days.
 *
 * Days a saved banner decision stays valid before the banner asks again,
 * matching the common 12-month consent renewal period.
 *
 * @since 1.1.0
 */
export const defaultConsentMaxAgeDays: Lib_Schema_DefaultConsentMaxAgeDays = 365;

/**
 * Schema - Default Opt In Regions.
 *
 * Lists the 30 EU and EEA country codes plus Great Britain, Switzerland and Quebec.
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
  'CH',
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
 * Schema - Find Regions Outside Opt In.
 *
 * Lists reject_all_regions entries that opt_in_regions does not cover, so a
 * banner cannot promise a first-screen Reject all outside its opt-in regions.
 * A subdivision such as US-CA is covered by its country entry US.
 *
 * @param {Lib_Schema_FindRegionsOutsideOptIn_RejectAllRegions} rejectAllRegions - Reject all regions.
 * @param {Lib_Schema_FindRegionsOutsideOptIn_OptInRegions}     optInRegions     - Opt in regions.
 *
 * @returns {Lib_Schema_FindRegionsOutsideOptIn_Returns}
 *
 * @since 1.1.0
 */
function findRegionsOutsideOptIn(
  rejectAllRegions: Lib_Schema_FindRegionsOutsideOptIn_RejectAllRegions,
  optInRegions: Lib_Schema_FindRegionsOutsideOptIn_OptInRegions,
): Lib_Schema_FindRegionsOutsideOptIn_Returns {
  const optInSet: Lib_Schema_FindRegionsOutsideOptIn_OptInSet = new Set(
    optInRegions.map((entry) => entry.trim().toUpperCase()),
  );

  return rejectAllRegions.filter((entry) => {
    const code: Lib_Schema_FindRegionsOutsideOptIn_Code = entry.trim().toUpperCase();

    return optInSet.has(code) === false && optInSet.has(code.split('-')[0] ?? '') === false;
  });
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
 * Schema - Known Region Code Schema.
 *
 * Validates honor_gpc_regions entries like regionCodeSchema and also requires a
 * real ISO country, so a typo such as CT for US-CT is rejected, not ignored.
 *
 * @since 2.3.0
 */
const knownRegionCodeSchema = z.string().refine((value) => isValidRegionCode(value) === true && countryCodes.includes((value.split('-')[0] ?? '').toUpperCase()) === true, {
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
  embedded_privacy_policy: embeddedPrivacyPolicySchema.optional(),
  ui: z.object({
    privacy_policy_link: z.string().min(1).optional(),
    dismiss_label: z.string().min(1).optional(),
    close_label: z.string().min(1).optional(),
    location_prefix: z.string().min(1).optional(),
    policy_version_prefix: z.string().min(1).optional(),
    gpc_notice: z.string().min(1).optional(),
    blocked_notice: z.string().min(1).optional(),
    last_updated_prefix: z.string().min(1).optional(),
    privacy_modal_aria_label: z.string().min(1).optional(),
  }).strict().optional(),
}).strict();

/**
 * Schema - Banner Presets.
 *
 * Maps each beginner-friendly privacy preset to its default consent settings.
 * Explicit fields in config.json always override these preset defaults.
 *
 * @since 1.1.0
 */
export const bannerPresets: Lib_Schema_BannerPresets = {
  strict: {
    default_mode: 'opt-in',
    opt_out_default_on: false,
    reject_all: {
      first_screen: 'always',
      preferences: 'always',
    },
    honor_gpc: true,
    unknown_region_mode: 'opt-in',
    dismissible: true,
  },
  balanced: {
    default_mode: 'opt-out',
    opt_out_default_on: false,
    reject_all: {
      first_screen: 'as-required',
      preferences: 'always',
    },
    honor_gpc: true,
    unknown_region_mode: 'opt-in',
    dismissible: true,
  },
  permissive: {
    default_mode: 'opt-out',
    opt_out_default_on: true,
    reject_all: {
      first_screen: 'as-required',
      preferences: 'always',
    },
    honor_gpc: true,
    unknown_region_mode: 'opt-in',
    dismissible: true,
  },
  custom: {
    default_mode: 'opt-in',
    opt_out_default_on: false,
    reject_all: {
      first_screen: 'always',
      preferences: 'always',
    },
    honor_gpc: true,
    unknown_region_mode: 'opt-in',
    dismissible: true,
  },
};

/**
 * Schema - Legacy Reject All Modes.
 *
 * Maps the older single-string reject_all values to the first_screen and
 * preferences placements they always meant, so existing configs keep working.
 *
 * @since 1.2.0
 */
const legacyRejectAllModes: Lib_Schema_ResolveRejectAll_LegacyMap = {
  'always': {
    first_screen: 'always',
    preferences: 'always',
  },
  'as-required': {
    first_screen: 'as-required',
    preferences: 'always',
  },
  'preferences-only': {
    first_screen: 'never',
    preferences: 'always',
  },
};

/**
 * Schema - Reject All Placement Schema.
 *
 * Validates where Reject all appears on one banner layer: on every visit,
 * only where the visitor's region requires it, or not at all.
 *
 * @since 1.2.0
 */
const rejectAllPlacementSchema = z.enum([
  'always',
  'as-required',
  'never',
]);

/**
 * Schema - Resolve Reject All.
 *
 * Turns a reject_all value (an older string, a full or partial object, or
 * nothing) into both placements, filling any missing key from the preset.
 *
 * @param {Lib_Schema_ResolveRejectAll_Value}  value  - Value.
 * @param {Lib_Schema_ResolveRejectAll_Preset} preset - Preset.
 *
 * @returns {Lib_Schema_ResolveRejectAll_Returns}
 *
 * @since 1.2.0
 */
export function resolveRejectAll(value: Lib_Schema_ResolveRejectAll_Value, preset: Lib_Schema_ResolveRejectAll_Preset): Lib_Schema_ResolveRejectAll_Returns {
  const defaults: Lib_Schema_ResolveRejectAll_Defaults = (Object.hasOwn(bannerPresets, preset) === true) ? bannerPresets[preset]['reject_all'] : bannerPresets['strict']['reject_all'];

  if (typeof value === 'string') {
    const legacy: Lib_Schema_ResolveRejectAll_Defaults = (Object.hasOwn(legacyRejectAllModes, value) === true) ? legacyRejectAllModes[value] as Lib_Schema_ResolveRejectAll_Defaults : defaults;

    return { ...legacy };
  }

  const firstScreen: Lib_Schema_ResolveRejectAll_Placement = (value !== undefined && value['first_screen'] !== undefined) ? value['first_screen'] : defaults['first_screen'];
  const preferences: Lib_Schema_ResolveRejectAll_Placement = (value !== undefined && value['preferences'] !== undefined) ? value['preferences'] : defaults['preferences'];

  return {
    first_screen: firstScreen,
    preferences,
  };
}

/**
 * Schema - To Legacy Reject All Mode.
 *
 * Maps a resolved reject_all object back to the older single string by its
 * first_screen placement, for banner scripts cached before the object form.
 *
 * @param {Lib_Schema_ToLegacyRejectAllMode_RejectAll} rejectAll - Reject all.
 *
 * @returns {Lib_Schema_ToLegacyRejectAllMode_Returns}
 *
 * @since 1.2.0
 */
export function toLegacyRejectAllMode(rejectAll: Lib_Schema_ToLegacyRejectAllMode_RejectAll): Lib_Schema_ToLegacyRejectAllMode_Returns {
  if (rejectAll['first_screen'] === 'never') {
    return 'preferences-only';
  }

  return rejectAll['first_screen'];
}

/**
 * Schema - Banner Definition Schema.
 *
 * Validates one hosted banner configuration including its privacy preset,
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
  policy_version: z.string().min(1),
  allowed_origins: z.array(originSchema).min(1),
  preset: z.enum([
    'strict',
    'balanced',
    'permissive',
    'custom',
  ]).default('strict'),
  default_mode: z.enum([
    'opt-in',
    'opt-out',
  ]).optional(),
  opt_in_regions: z.array(regionCodeSchema).default(() => [...defaultOptInRegions]),
  unknown_region_mode: z.enum([
    'opt-in',
    'opt-out',
  ]).optional(),
  dismissible: z.boolean().optional(),
  show_location: z.boolean().default(false),
  log_banner_shown: z.boolean().default(false),
  log_banner_shown_path: z.boolean().default(false),
  consent_max_age_days: z.number().int().positive().default(defaultConsentMaxAgeDays),
  reject_all: z.union([
    z.enum([
      'always',
      'as-required',
      'preferences-only',
    ]),
    z.object({
      first_screen: rejectAllPlacementSchema.optional(),
      preferences: rejectAllPlacementSchema.optional(),
    }).strict(),
  ]).optional(),
  reject_all_regions: z.array(regionCodeSchema).min(1, {
    message: 'reject_all_regions needs at least one region. Leave it out to show Reject all in every opt-in region.',
  }).optional(),
  opt_out_default_on: z.boolean().optional(),
  honor_gpc: z.boolean().optional(),
  honor_gpc_regions: z.array(knownRegionCodeSchema).optional(),
  theme: z.enum([
    'auto',
    'light',
    'dark',
  ]).default('auto'),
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
    'center',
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
).refine(
  (banner) => findRegionsOutsideOptIn(banner['reject_all_regions'] ?? [], banner['opt_in_regions']).length === 0,
  {
    error: (issue) => {
      const input: Lib_Schema_RejectAllRegionsIssueInput = issue['input'] as Lib_Schema_RejectAllRegionsIssueInput;

      return `Every reject_all_regions code must also be in opt_in_regions. Missing from opt_in_regions: ${findRegionsOutsideOptIn(input['reject_all_regions'] ?? [], input['opt_in_regions']).join(', ')}.`;
    },
    path: ['reject_all_regions'],
  },
).transform((banner) => {
  const defaults: Lib_Schema_PresetDefaults = bannerPresets[banner['preset']];

  return {
    ...banner,
    default_mode: banner['default_mode'] ?? defaults['default_mode'],
    unknown_region_mode: banner['unknown_region_mode'] ?? defaults['unknown_region_mode'],
    dismissible: banner['dismissible'] ?? defaults['dismissible'],
    reject_all: resolveRejectAll(banner['reject_all'], banner['preset']),
    opt_out_default_on: banner['opt_out_default_on'] ?? defaults['opt_out_default_on'],
    honor_gpc: banner['honor_gpc'] ?? defaults['honor_gpc'],
  };
});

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
 * Schema - Max Banner Shown Retention Days.
 *
 * Longest time banner views may be kept: 13 months. Weekly counts need only a
 * few weeks of raw views, so a longer window is not proportionate.
 *
 * @since 2.2.0
 */
export const MAX_BANNER_SHOWN_RETENTION_DAYS: Lib_Schema_MaxBannerShownRetentionDays = 395;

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
  log_retention_days: z.number().int().positive().default(365),
  max_records: z.number().int().positive().default(20000),
  banner_shown_retention_days: z.number().int().positive().max(MAX_BANNER_SHOWN_RETENTION_DAYS, {
    message: `banner_shown_retention_days can be at most ${MAX_BANNER_SHOWN_RETENTION_DAYS} (13 months).`,
  }).default(90),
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
    log_retention_days: 365,
    max_records: 20000,
    banner_shown_retention_days: 90,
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
    total_pages: z.number().int().optional(),
  }).passthrough().optional(),
}).passthrough();

/**
 * Schema - Cloudflare Token Verify Schema.
 *
 * Validates the payload of GET /user/tokens/verify and
 * GET /accounts/{account_id}/tokens/verify, which report the token status.
 *
 * @since 1.1.0
 */
export const cloudflareTokenVerifySchema = z.object({
  status: z.string(),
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
    id: z.string().regex(PATTERN_CLOUDFLARE_ACCOUNT_ID),
  }).passthrough(),
}).passthrough());

/**
 * Schema - Cloudflare Accounts Schema.
 *
 * Validates the account list payload returned by GET /accounts.
 * Deploy uses it to find the account when no custom domain zone is set.
 *
 * @since 1.1.0
 */
export const cloudflareAccountsSchema = z.array(z.object({
  id: z.string().regex(PATTERN_CLOUDFLARE_ACCOUNT_ID),
  name: z.string(),
}).passthrough());

/**
 * Schema - Cloudflare Workers Subdomain Schema.
 *
 * Validates the payload of GET /accounts/{account_id}/workers/subdomain as one
 * DNS label, since it forms the <worker>.<subdomain>.workers.dev live URL.
 *
 * @since 1.1.0
 */
export const cloudflareWorkersSubdomainSchema = z.object({
  subdomain: z.string().regex(PATTERN_DNS_LABEL),
}).passthrough();

/**
 * Schema - Deployment Record Schema.
 *
 * Validates the deployment.json file that deploy writes beside the bundle.
 * Snippet and log commands read its URL when no base_domain is set.
 *
 * @since 1.1.0
 */
export const deploymentRecordSchema = z.object({
  url: z.string(),
}).passthrough();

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
  const candidatePreset: Lib_Schema_CreateDefaultBanner_Preset = overrides['preset'] ?? 'strict';
  const preset: Lib_Schema_CreateDefaultBanner_Preset = (Object.hasOwn(bannerPresets, candidatePreset) === true) ? candidatePreset : 'strict';
  const presetValues: Lib_Schema_CreateDefaultBanner_PresetValues = bannerPresets[preset];

  return {
    id: 'main-site',
    name: 'Main Website',
    entity_name: 'Example Organization',
    privacy_policy_url: 'https://example.com/privacy',
    policy_version: '2026-12-12',
    allowed_origins: ['https://example.com'],
    preset,
    default_mode: presetValues['default_mode'],
    opt_in_regions: [...defaultOptInRegions],
    unknown_region_mode: presetValues['unknown_region_mode'],
    dismissible: presetValues['dismissible'],
    show_location: false,
    log_banner_shown: false,
    log_banner_shown_path: false,
    consent_max_age_days: defaultConsentMaxAgeDays,
    reject_all: { ...presetValues['reject_all'] },
    opt_out_default_on: presetValues['opt_out_default_on'],
    honor_gpc: presetValues['honor_gpc'],
    theme: 'auto',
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
 * Schema - Collect Banner Warnings.
 *
 * Returns plain-language compliance warnings for risky banner configurations
 * such as permissive default-on tracking, disabled GPC, or hidden Reject all.
 *
 * @param {Lib_Schema_CollectBannerWarnings_Banner} banner - Banner.
 *
 * @returns {Lib_Schema_CollectBannerWarnings_Returns}
 *
 * @since 1.1.0
 */
export function collectBannerWarnings(banner: Lib_Schema_CollectBannerWarnings_Banner): Lib_Schema_CollectBannerWarnings_Returns {
  const warnings: Lib_Schema_CollectBannerWarnings_Warnings = [];
  const rejectAll: Lib_Schema_CollectBannerWarnings_RejectAll = resolveRejectAll(banner['reject_all'], banner['preset']);

  if (banner['preset'] === 'permissive' || banner['opt_out_default_on'] === true) {
    warnings.push(
      `Banner "${banner['id']}": opt_out_default_on is enabled (permissive). Starting tracking before a choice carries US CIPA, session-replay, and opt-out symmetry risks. Use the "strict" preset if your site runs Microsoft Clarity or ad pixels.`,
    );
  }

  if (banner['log_banner_shown'] === true && banner['default_mode'] !== 'opt-out') {
    warnings.push(
      `Banner "${banner['id']}": log_banner_shown is on, but default_mode is "${banner['default_mode']}", so no banner views will be counted. Views are only counted for visitors who aren't asked to opt in. Set default_mode to "opt-out" (for example with the "balanced" preset) to count them.`,
    );
  }

  const honorGpcRegions: Lib_Schema_CollectBannerWarnings_HonorGpcRegions = banner['honor_gpc_regions'] ?? [];

  if (banner['honor_gpc'] === false && honorGpcRegions.length > 0) {
    warnings.push(
      `Banner "${banner['id']}": honor_gpc is disabled, so Global Privacy Control signals are honored only in honor_gpc_regions (${honorGpcRegions.join(', ')}). Ignoring them elsewhere may violate CCPA/CPRA and other US state privacy laws.`,
    );
  } else if (banner['honor_gpc'] === false) {
    warnings.push(
      `Banner "${banner['id']}": honor_gpc is disabled. Ignoring Global Privacy Control signals may violate CCPA/CPRA and other US state privacy laws.`,
    );
  } else if (honorGpcRegions.length > 0) {
    warnings.push(
      `Banner "${banner['id']}": honor_gpc_regions is ignored because honor_gpc is true, which honors Global Privacy Control everywhere. Set honor_gpc to false to honor it only in those regions.`,
    );
  }

  if (
    rejectAll['first_screen'] === 'never'
    && rejectAll['preferences'] !== 'never'
    && (
      banner['dismissible'] === false
      || banner['opt_in_regions'].length > 0
      || banner['opt_out_default_on'] === true
    )
  ) {
    warnings.push(
      `Banner "${banner['id']}": reject_all.first_screen is "never" (the older "preferences-only") alongside opt-in regions, non-dismissible blocking, or opt_out_default_on. Regulators in opt-in regions (such as EU/EEA/GB/CH/CA-QC) and US opt-out symmetry rules often expect an equal-prominence Reject all button on the first screen.`,
    );
  }

  if (rejectAll['first_screen'] === 'never' && rejectAll['preferences'] === 'never') {
    warnings.push(
      `Banner "${banner['id']}": reject_all.first_screen and reject_all.preferences are both "never", so visitors never see Reject all. They can still switch each tag off in Preferences.`,
    );
  }

  if (banner['reject_all_regions'] !== undefined) {
    if (rejectAll['first_screen'] !== 'as-required' && rejectAll['preferences'] !== 'as-required') {
      warnings.push(
        `Banner "${banner['id']}": reject_all_regions is ignored because neither reject_all.first_screen nor reject_all.preferences is "as-required".`,
      );
    } else if (rejectAll['first_screen'] === 'never') {
      warnings.push(
        `Banner "${banner['id']}": reject_all.first_screen is "never", so reject_all_regions only limits Reject all inside Preferences.`,
      );
    }
  }

  if (banner['dismissible'] === false && banner['privacy_policy_url'] !== undefined) {
    try {
      const policyUrl: Lib_Schema_CollectBannerWarnings_PolicyUrl = new URL(banner['privacy_policy_url']);
      const matchingOrigin: Lib_Schema_CollectBannerWarnings_MatchingOrigin = banner['allowed_origins'].find((origin) => {
        try {
          const allowedUrl: Lib_Schema_CollectBannerWarnings_PolicyUrl = new URL(origin);

          return allowedUrl.origin === policyUrl.origin
            || allowedUrl.hostname.toLowerCase() === policyUrl.hostname.toLowerCase();
        } catch {
          return false;
        }
      });

      if (matchingOrigin !== undefined) {
        warnings.push(
          `Banner "${banner['id']}": dismissible is false and privacy_policy_url (${banner['privacy_policy_url']}) is on the same domain as allowed origin ${matchingOrigin}. Visitors cannot read a privacy policy page guarded by a blocking banner on the same domain. Use embedded_privacy_policy or host the policy on a separate domain.`,
        );
      }
    } catch {
      // Invalid URLs are rejected by schema validation.
    }
  }

  return warnings;
}

/**
 * Schema - Collect Config Warnings.
 *
 * Warns for each banner whose consent_max_age_days is longer than
 * settings.log_retention_days, since its consent records can then be deleted
 * before the consent they prove has expired.
 *
 * @param {Lib_Schema_CollectConfigWarnings_Config} config - Config.
 *
 * @returns {Lib_Schema_CollectConfigWarnings_Returns}
 *
 * @since 1.1.0
 */
export function collectConfigWarnings(config: Lib_Schema_CollectConfigWarnings_Config): Lib_Schema_CollectConfigWarnings_Returns {
  const retentionDays: Lib_Schema_CollectConfigWarnings_RetentionDays = config['settings']['log_retention_days'];
  const warnings: Lib_Schema_CollectConfigWarnings_Warnings = [];

  for (const banner of config['banners']) {
    if (retentionDays < banner['consent_max_age_days']) {
      warnings.push(
        `Banner "${banner['id']}": settings.log_retention_days (${retentionDays}) is shorter than consent_max_age_days (${banner['consent_max_age_days']}), so consent records can be deleted before the consent they prove has expired. Raise settings.log_retention_days if you need to show proof later, for example for a 2- to 3-year legal claims window.`,
      );
    }
  }

  return warnings;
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
      log_retention_days: 365,
      max_records: 20000,
      banner_shown_retention_days: 90,
    },
    banners: [createDefaultBanner()],
  };
}

/**
 * Schema - Strip Legacy Banner Keys.
 *
 * Returns a copy of raw config input without the removed banner "mask" key,
 * so older config files still load while every other unknown key stays rejected.
 * The input object is never changed.
 *
 * @param {Lib_Schema_StripLegacyBannerKeys_Input} input - Input.
 *
 * @returns {Lib_Schema_StripLegacyBannerKeys_Returns}
 *
 * @since 1.1.0
 */
export function stripLegacyBannerKeys(input: Lib_Schema_StripLegacyBannerKeys_Input): Lib_Schema_StripLegacyBannerKeys_Returns {
  if (
    typeof input !== 'object'
    || input === null
    || Array.isArray(input) === true
  ) {
    return {
      config: input,
      removedMask: false,
    };
  }

  const banners: Lib_Schema_StripLegacyBannerKeys_Banners = Reflect.get(input, 'banners');

  if (Array.isArray(banners) === false) {
    return {
      config: input,
      removedMask: false,
    };
  }

  let removedMask: Lib_Schema_StripLegacyBannerKeys_RemovedMask = false;

  const nextBanners: Lib_Schema_StripLegacyBannerKeys_Banners = banners.map((banner: Lib_Schema_StripLegacyBannerKeys_Banners) => {
    if (
      typeof banner !== 'object'
      || banner === null
      || Object.hasOwn(banner, 'mask') === false
    ) {
      return banner;
    }

    removedMask = true;

    return Object.fromEntries(Object.entries(banner).filter((entry) => entry[0] !== 'mask'));
  });

  return {
    config: {
      ...input,
      banners: nextBanners,
    },
    removedMask,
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
    return banner['unknown_region_mode'] !== 'opt-out';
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
    return banner['unknown_region_mode'] !== 'opt-out';
  }

  return optInSet.has(combinedCode) || optInSet.has(normalizedCountry);
}

/**
 * Schema - Requires Reject All.
 *
 * Decides whether a visitor's coarse location falls inside the banner's
 * reject_all_regions, using the same country and subdivision matching as
 * requiresOptIn. Without reject_all_regions it returns requiresOptIn.
 *
 * @param {Lib_Schema_RequiresRejectAll_Country} country - Country.
 * @param {Lib_Schema_RequiresRejectAll_Region}  region  - Region.
 * @param {Lib_Schema_RequiresRejectAll_Banner}  banner  - Banner.
 *
 * @returns {Lib_Schema_RequiresRejectAll_Returns}
 *
 * @since 1.1.0
 */
export function requiresRejectAll(
  country: Lib_Schema_RequiresRejectAll_Country,
  region: Lib_Schema_RequiresRejectAll_Region,
  banner: Lib_Schema_RequiresRejectAll_Banner,
): Lib_Schema_RequiresRejectAll_Returns {
  const rejectAllRegions: Lib_Schema_RequiresRejectAll_RejectAllRegions = banner['reject_all_regions'];

  if (rejectAllRegions === undefined) {
    return requiresOptIn(country, region, banner);
  }

  const normalizedCountry: Lib_Schema_RequiresRejectAll_NormalizedCountry = (country ?? '').trim().toUpperCase();

  if (
    normalizedCountry.length !== 2
    || isValidRegionCode(normalizedCountry) === false
    || countryCodes.includes(normalizedCountry) === false
  ) {
    return true;
  }

  const normalizedRegion: Lib_Schema_RequiresRejectAll_NormalizedRegion = (region ?? '').trim().toUpperCase();
  const combinedCode: Lib_Schema_RequiresRejectAll_CombinedCode = (normalizedRegion !== '') ? `${normalizedCountry}-${normalizedRegion}` : normalizedCountry;
  const regionSet: Lib_Schema_RequiresRejectAll_RegionSet = new Set(
    rejectAllRegions.map((entry) => entry.trim().toUpperCase()),
  );

  if (
    (
      normalizedRegion === ''
      || isValidRegionCode(combinedCode) === false
    )
    && [...regionSet].some((code) => code.startsWith(`${normalizedCountry}-`)) === true
  ) {
    return true;
  }

  return regionSet.has(combinedCode) || regionSet.has(normalizedCountry);
}

/**
 * Schema - Honors Gpc.
 *
 * Honors Global Privacy Control everywhere when honor_gpc is true, otherwise
 * only in honor_gpc_regions, where a country code covers its subdivisions. With
 * a list, an unknown location honors it unless unknown_region_mode is "opt-out".
 *
 * @param {Lib_Schema_HonorsGpc_Country} country - Country.
 * @param {Lib_Schema_HonorsGpc_Region}  region  - Region.
 * @param {Lib_Schema_HonorsGpc_Banner}  banner  - Banner.
 *
 * @returns {Lib_Schema_HonorsGpc_Returns}
 *
 * @since 2.3.0
 */
export function honorsGpc(
  country: Lib_Schema_HonorsGpc_Country,
  region: Lib_Schema_HonorsGpc_Region,
  banner: Lib_Schema_HonorsGpc_Banner,
): Lib_Schema_HonorsGpc_Returns {
  if (banner['honor_gpc'] === true) {
    return true;
  }

  const honorGpcRegions: Lib_Schema_HonorsGpc_HonorGpcRegions = banner['honor_gpc_regions'] ?? [];

  if (honorGpcRegions.length === 0) {
    return false;
  }

  const normalizedCountry: Lib_Schema_HonorsGpc_NormalizedCountry = (country ?? '').trim().toUpperCase();

  if (
    normalizedCountry.length !== 2
    || isValidRegionCode(normalizedCountry) === false
    || countryCodes.includes(normalizedCountry) === false
  ) {
    return banner['unknown_region_mode'] !== 'opt-out';
  }

  const normalizedRegion: Lib_Schema_HonorsGpc_NormalizedRegion = (region ?? '').trim().toUpperCase();
  const combinedCode: Lib_Schema_HonorsGpc_CombinedCode = (normalizedRegion !== '') ? `${normalizedCountry}-${normalizedRegion}` : normalizedCountry;
  const regionSet: Lib_Schema_HonorsGpc_RegionSet = new Set(
    honorGpcRegions.map((entry) => entry.trim().toUpperCase()),
  );

  if (regionSet.has(normalizedCountry) === true) {
    return true;
  }

  if (
    (
      normalizedRegion === ''
      || isValidRegionCode(combinedCode) === false
    )
    && [...regionSet].some((code) => code.startsWith(`${normalizedCountry}-`)) === true
  ) {
    return banner['unknown_region_mode'] !== 'opt-out';
  }

  return regionSet.has(combinedCode);
}
