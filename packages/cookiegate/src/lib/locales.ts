import arLocale from './locales/ar.json' with { type: 'json' };
import bgLocale from './locales/bg.json' with { type: 'json' };
import bnLocale from './locales/bn.json' with { type: 'json' };
import csLocale from './locales/cs.json' with { type: 'json' };
import daLocale from './locales/da.json' with { type: 'json' };
import deLocale from './locales/de.json' with { type: 'json' };
import enLocale from './locales/en.json' with { type: 'json' };
import esLocale from './locales/es.json' with { type: 'json' };
import etLocale from './locales/et.json' with { type: 'json' };
import faLocale from './locales/fa.json' with { type: 'json' };
import filLocale from './locales/fil.json' with { type: 'json' };
import frLocale from './locales/fr.json' with { type: 'json' };
import heLocale from './locales/he.json' with { type: 'json' };
import hiLocale from './locales/hi.json' with { type: 'json' };
import huLocale from './locales/hu.json' with { type: 'json' };
import idLocale from './locales/id.json' with { type: 'json' };
import isLocale from './locales/is.json' with { type: 'json' };
import itLocale from './locales/it.json' with { type: 'json' };
import jaLocale from './locales/ja.json' with { type: 'json' };
import koLocale from './locales/ko.json' with { type: 'json' };
import nbLocale from './locales/nb.json' with { type: 'json' };
import nlLocale from './locales/nl.json' with { type: 'json' };
import plLocale from './locales/pl.json' with { type: 'json' };
import ptBrLocale from './locales/pt-BR.json' with { type: 'json' };
import ptPtLocale from './locales/pt-PT.json' with { type: 'json' };
import ruLocale from './locales/ru.json' with { type: 'json' };
import slLocale from './locales/sl.json' with { type: 'json' };
import srLocale from './locales/sr.json' with { type: 'json' };
import svLocale from './locales/sv.json' with { type: 'json' };
import tkLocale from './locales/tk.json' with { type: 'json' };
import trLocale from './locales/tr.json' with { type: 'json' };
import ukLocale from './locales/uk.json' with { type: 'json' };
import urLocale from './locales/ur.json' with { type: 'json' };
import viLocale from './locales/vi.json' with { type: 'json' };
import zhHansLocale from './locales/zh-Hans.json' with { type: 'json' };
import zhHantLocale from './locales/zh-Hant.json' with { type: 'json' };
import { isValidLocaleTag } from './schema.js';

import type {
  Lib_Locales_BuiltinLocales,
  Lib_Locales_IsRtlLocale_Locale,
  Lib_Locales_IsRtlLocale_Normalized,
  Lib_Locales_IsRtlLocale_Primary,
  Lib_Locales_IsRtlLocale_Returns,
  Lib_Locales_NormalizeLocaleTag_Cleaned,
  Lib_Locales_NormalizeLocaleTag_Returns,
  Lib_Locales_NormalizeLocaleTag_Value,
  Lib_Locales_PrimaryFallbackMap,
  Lib_Locales_ResolveBuiltinLocale_Exact,
  Lib_Locales_ResolveBuiltinLocale_FallbackEntry,
  Lib_Locales_ResolveBuiltinLocale_FallbackKey,
  Lib_Locales_ResolveBuiltinLocale_Locale,
  Lib_Locales_ResolveBuiltinLocale_Normalized,
  Lib_Locales_ResolveBuiltinLocale_Primary,
  Lib_Locales_ResolveBuiltinLocale_PrimaryEntry,
  Lib_Locales_ResolveBuiltinLocale_Returns,
  Lib_Locales_RtlLangSet,
} from '../types/lib/locales.d.ts';

/**
 * Locales - Builtin Locales.
 *
 * Maps normalized lowercase BCP-47 locale tags to their built-in UI chrome,
 * default banner copy, and default tracking tag bundles across all 36 locales.
 *
 * @since 1.1.0
 */
export const builtinLocales: Lib_Locales_BuiltinLocales = {
  'ar': arLocale,
  'bg': bgLocale,
  'bn': bnLocale,
  'cs': csLocale,
  'da': daLocale,
  'de': deLocale,
  'en': enLocale,
  'es': esLocale,
  'et': etLocale,
  'fa': faLocale,
  'fil': filLocale,
  'fr': frLocale,
  'he': heLocale,
  'hi': hiLocale,
  'hu': huLocale,
  'id': idLocale,
  'is': isLocale,
  'it': itLocale,
  'ja': jaLocale,
  'ko': koLocale,
  'nb': nbLocale,
  'nl': nlLocale,
  'pl': plLocale,
  'pt-br': ptBrLocale,
  'pt-pt': ptPtLocale,
  'ru': ruLocale,
  'sl': slLocale,
  'sr': srLocale,
  'sv': svLocale,
  'tk': tkLocale,
  'tr': trLocale,
  'uk': ukLocale,
  'ur': urLocale,
  'vi': viLocale,
  'zh-hans': zhHansLocale,
  'zh-hant': zhHantLocale,
};

/**
 * Locales - Primary Locale Fallbacks.
 *
 * Maps bare primary language subtags to their default regional or script
 * bundle when a visitor sends a tag without a region or script subtag.
 *
 * @since 1.1.0
 */
export const primaryLocaleFallbacks: Lib_Locales_PrimaryFallbackMap = {
  pt: 'pt-br',
  zh: 'zh-hans',
};

/**
 * Locales - Rtl Langs.
 *
 * Tracks right-to-left primary language subtags supported by CookieGate
 * so both the browser banner and standalone policy page set dir="rtl".
 *
 * @since 1.1.0
 */
const rtlLangs: Lib_Locales_RtlLangSet = new Set([
  'ar',
  'fa',
  'he',
  'ur',
]);

/**
 * Locales - Normalize Locale Tag.
 *
 * Trims whitespace, converts underscores to hyphens, lowercases the tag,
 * and validates it against CookieGate's strict BCP-47 locale validator.
 *
 * @param {Lib_Locales_NormalizeLocaleTag_Value} value - Value.
 *
 * @returns {Lib_Locales_NormalizeLocaleTag_Returns}
 *
 * @since 1.1.0
 */
export function normalizeLocaleTag(value: Lib_Locales_NormalizeLocaleTag_Value): Lib_Locales_NormalizeLocaleTag_Returns {
  if (typeof value !== 'string') {
    return undefined;
  }

  const cleaned: Lib_Locales_NormalizeLocaleTag_Cleaned = value.trim().replaceAll('_', '-').toLowerCase();

  if (isValidLocaleTag(cleaned) === false) {
    return undefined;
  }

  return cleaned;
}

/**
 * Locales - Resolve Builtin Locale.
 *
 * Resolves exact normalized BCP-47 tags first (such as zh-hant or pt-pt),
 * then falls back to the primary language subtag, and finally to English.
 *
 * @param {Lib_Locales_ResolveBuiltinLocale_Locale} locale - Locale.
 *
 * @returns {Lib_Locales_ResolveBuiltinLocale_Returns}
 *
 * @since 1.1.0
 */
export function resolveBuiltinLocale(locale: Lib_Locales_ResolveBuiltinLocale_Locale): Lib_Locales_ResolveBuiltinLocale_Returns {
  const normalized: Lib_Locales_ResolveBuiltinLocale_Normalized = normalizeLocaleTag(locale);

  if (normalized !== undefined) {
    const exact: Lib_Locales_ResolveBuiltinLocale_Exact = (Object.prototype.hasOwnProperty.call(builtinLocales, normalized) === true) ? builtinLocales[normalized] : undefined;

    if (exact !== undefined) {
      return exact;
    }

    const primary: Lib_Locales_ResolveBuiltinLocale_Primary = normalized.split('-')[0] ?? 'en';
    const primaryEntry: Lib_Locales_ResolveBuiltinLocale_PrimaryEntry = (Object.prototype.hasOwnProperty.call(builtinLocales, primary) === true) ? builtinLocales[primary] : undefined;

    if (primaryEntry !== undefined) {
      return primaryEntry;
    }

    const fallbackKey: Lib_Locales_ResolveBuiltinLocale_FallbackKey = (Object.prototype.hasOwnProperty.call(primaryLocaleFallbacks, primary) === true) ? primaryLocaleFallbacks[primary] : undefined;
    const fallbackEntry: Lib_Locales_ResolveBuiltinLocale_FallbackEntry = (
      fallbackKey !== undefined
      && Object.prototype.hasOwnProperty.call(builtinLocales, fallbackKey) === true
    ) ? builtinLocales[fallbackKey] : undefined;

    if (fallbackEntry !== undefined) {
      return fallbackEntry;
    }
  }

  return enLocale;
}

/**
 * Locales - Is Rtl Locale.
 *
 * Checks whether a locale's primary language subtag uses right-to-left layout.
 * Covers Arabic, Persian, Hebrew, and Urdu across the 36 built-in locales.
 *
 * @param {Lib_Locales_IsRtlLocale_Locale} locale - Locale.
 *
 * @returns {Lib_Locales_IsRtlLocale_Returns}
 *
 * @since 1.1.0
 */
export function isRtlLocale(locale: Lib_Locales_IsRtlLocale_Locale): Lib_Locales_IsRtlLocale_Returns {
  const normalized: Lib_Locales_IsRtlLocale_Normalized = normalizeLocaleTag(locale) ?? 'en';
  const primary: Lib_Locales_IsRtlLocale_Primary = normalized.split('-')[0] ?? 'en';

  return rtlLangs.has(primary);
}
