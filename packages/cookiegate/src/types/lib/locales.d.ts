import type {
  Shared_BuiltinLocaleBundle,
  Shared_BuiltinLocaleMap,
} from '../shared.d.ts';

/**
 * Locales.
 *
 * @since 1.1.0
 */
export type Lib_Locales_BuiltinLocales = Shared_BuiltinLocaleMap;
export type Lib_Locales_PrimaryFallbackMap = Record<string, string>;
export type Lib_Locales_RtlLangSet = Set<string>;
export type Lib_Locales_NormalizeLocaleTag_Value = string | undefined;
export type Lib_Locales_NormalizeLocaleTag_Returns = string | undefined;
export type Lib_Locales_NormalizeLocaleTag_Cleaned = string;
export type Lib_Locales_ResolveBuiltinLocale_Locale = string | undefined;
export type Lib_Locales_ResolveBuiltinLocale_Returns = Shared_BuiltinLocaleBundle;
export type Lib_Locales_ResolveBuiltinLocale_Normalized = string | undefined;
export type Lib_Locales_ResolveBuiltinLocale_Exact = Shared_BuiltinLocaleBundle | undefined;
export type Lib_Locales_ResolveBuiltinLocale_Primary = string;
export type Lib_Locales_ResolveBuiltinLocale_PrimaryEntry = Shared_BuiltinLocaleBundle | undefined;
export type Lib_Locales_ResolveBuiltinLocale_FallbackKey = string | undefined;
export type Lib_Locales_ResolveBuiltinLocale_FallbackEntry = Shared_BuiltinLocaleBundle | undefined;
export type Lib_Locales_IsRtlLocale_Locale = string | undefined;
export type Lib_Locales_IsRtlLocale_Returns = boolean;
export type Lib_Locales_IsRtlLocale_Normalized = string;
export type Lib_Locales_IsRtlLocale_Primary = string;
