import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  builtinLocales,
  isRtlLocale,
  normalizeLocaleTag,
  resolveBuiltinLocale,
} from './locales.js';

import type {
  Lib_LocalesTest_Bundle,
  Lib_LocalesTest_StringList,
} from '../types/lib/locales.test.d.ts';

describe('CookieGate built-in locales', () => {
  const expectedLocales: Lib_LocalesTest_StringList = [
    'ar',
    'bg',
    'bn',
    'cs',
    'da',
    'de',
    'en',
    'es',
    'et',
    'fa',
    'fil',
    'fr',
    'he',
    'hi',
    'hu',
    'id',
    'is',
    'it',
    'ja',
    'ko',
    'nb',
    'nl',
    'pl',
    'pt-br',
    'pt-pt',
    'ru',
    'sl',
    'sr',
    'sv',
    'tk',
    'tr',
    'uk',
    'ur',
    'vi',
    'zh-hans',
    'zh-hant',
  ];

  it('registers all 36 locale bundles with complete ui, banner, and default tag keys', () => {
    expect(Object.keys(builtinLocales).sort()).toEqual(expectedLocales);

    for (const locale of expectedLocales) {
      const bundle: Lib_LocalesTest_Bundle = resolveBuiltinLocale(locale);

      expect(Object.keys(bundle['ui']).sort()).toEqual([
        'blocked_notice',
        'close_label',
        'dismiss_label',
        'gpc_notice',
        'last_updated_prefix',
        'location_prefix',
        'policy_version_prefix',
        'privacy_modal_aria_label',
        'privacy_policy_link',
        'required_label',
        'terms_link',
      ]);

      expect(Object.keys(bundle['banner']).sort()).toEqual([
        'accept_all_label',
        'description',
        'description_without_reject_all',
        'preferences_label',
        'reject_all_label',
        'save_label',
        'title',
      ]);

      expect(bundle['banner']['description_without_reject_all'].trim().length).toBeGreaterThan(0);

      expect(bundle['banner']['description_without_reject_all']).not.toBe(bundle['banner']['description']);

      expect(Object.keys(bundle['tags']).sort()).toEqual([
        'google_analytics',
        'microsoft_clarity',
      ]);
    }

    return;
  });

  it('resolves exact BCP-47 tags before primary fallbacks and detects all 4 RTL locales', () => {
    expect(resolveBuiltinLocale('zh-Hans')['ui']['privacy_policy_link']).toBe('隐私政策');

    expect(resolveBuiltinLocale('zh-Hant')['ui']['privacy_policy_link']).toBe('隱私權政策');

    expect(resolveBuiltinLocale('zh')['ui']['privacy_policy_link']).toBe('隐私政策');

    expect(resolveBuiltinLocale('pt-BR')['ui']['policy_version_prefix']).toBe('Versão da política');

    expect(resolveBuiltinLocale('pt-PT')['ui']['policy_version_prefix']).toBe('Versão da política');

    expect(resolveBuiltinLocale('pt')['ui']['policy_version_prefix']).toBe('Versão da política');

    expect(resolveBuiltinLocale('zz-ZZ')['ui']['policy_version_prefix']).toBe('Policy version');

    expect(resolveBuiltinLocale('fr-CA')['ui']['policy_version_prefix']).toBe('Version de la politique');

    expect(resolveBuiltinLocale(undefined)['ui']['policy_version_prefix']).toBe('Policy version');

    expect(normalizeLocaleTag(undefined)).toBeUndefined();

    expect(normalizeLocaleTag('not_a_valid_locale_12345')).toBeUndefined();

    expect(isRtlLocale(undefined)).toBe(false);

    for (const rtl of [
      'ar',
      'ar-SA',
      'fa',
      'he',
      'ur',
    ]) {
      expect(isRtlLocale(rtl)).toBe(true);
    }

    for (const ltr of [
      'en',
      'fr',
      'pt-BR',
      'zh-Hans',
    ]) {
      expect(isRtlLocale(ltr)).toBe(false);
    }

    return;
  });

  return;
});
