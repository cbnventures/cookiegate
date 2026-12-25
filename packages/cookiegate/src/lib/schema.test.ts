import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  collectBannerWarnings,
  collectConfigWarnings,
  createDefaultBanner,
  createDefaultConfig,
  defaultOptInRegions,
  findBannerById,
  honorsGpc,
  isValidLocaleTag,
  isValidTagKey,
  parseConfig,
  requiresOptIn,
  requiresRejectAll,
  resolveRejectAll,
  stripLegacyBannerKeys,
  toLegacyRejectAllMode,
} from './schema.js';

import type {
  Lib_SchemaTest_Banner,
  Lib_SchemaTest_Config,
  Lib_SchemaTest_GeoPairs,
  Lib_SchemaTest_MinimalBanner,
  Lib_SchemaTest_OptionalBanner,
  Lib_SchemaTest_RawBanner,
  Lib_SchemaTest_RawBanners,
  Lib_SchemaTest_RawConfig,
  Lib_SchemaTest_StripResult,
  Lib_SchemaTest_Warning,
  Lib_SchemaTest_Warnings,
} from '../types/lib/schema.test.d.ts';

describe('CookieGate multi-banner schema', () => {
  it('creates generic default multi-banner config with expected defaults', () => {
    const config: Lib_SchemaTest_Config = createDefaultConfig();

    expect(config['settings']['worker_name']).toBe('cookiegate');

    expect(config['settings']['base_domain']).toBe('consent.example.com');

    expect(config['settings']['log_retention_days']).toBe(365);

    expect(config['settings']['max_records']).toBe(20000);

    expect(config['banners']).toHaveLength(1);

    const banner: Lib_SchemaTest_OptionalBanner = config['banners'][0];

    expect(banner).toBeDefined();

    if (banner === undefined) {
      return;
    }

    expect(banner['id']).toBe('main-site');

    expect(banner['entity_name']).toBe('Example Organization');

    expect(banner['privacy_policy_url']).toBe('https://example.com/privacy');

    expect(banner['preset']).toBe('strict');

    expect(banner['default_mode']).toBe('opt-in');

    expect(banner['honor_gpc']).toBe(true);

    expect(banner).toMatchObject({
      preset: 'strict',
      default_mode: 'opt-in',
      opt_out_default_on: false,
      reject_all: {
        first_screen: 'always',
        preferences: 'always',
      },
      honor_gpc: true,
      unknown_region_mode: 'opt-in',
      dismissible: true,
      show_location: false,
      theme: 'auto',
      consent_max_age_days: 365,
    });

    expect('mask' in banner).toBe(false);

    expect(() => parseConfig({
      banners: [{
        ...banner,
        embedded_privacy_policy: {
          title: 'Policy',
          body: 'Text',
          last_updated: '2026-02-29',
        },
      }],
    })).toThrow();

    expect(banner['design']).toBe('docs-native');

    expect(banner['position']).toBe('bottom-right');

    expect(banner['tags'].map((tag) => tag['key'])).toEqual([
      'google_analytics',
      'microsoft_clarity',
    ]);

    expect(banner['tags'][0]).toEqual({
      key: 'google_analytics',
      label: 'Google Analytics',
      description: 'Measures page views and traffic trends on this site.',
    });

    expect(banner['tags'][1]).toEqual({
      key: 'microsoft_clarity',
      label: 'Microsoft Clarity',
      description: 'Records anonymized clicks and scrolling to help improve site usability.',
    });

    expect(defaultOptInRegions).toHaveLength(33);

    expect(defaultOptInRegions).toContain('GB');

    expect(defaultOptInRegions.slice(defaultOptInRegions.indexOf('GB'), defaultOptInRegions.indexOf('GB') + 2)).toEqual([
      'GB',
      'CH',
    ]);

    expect(defaultOptInRegions).toContain('CA-QC');

    return;
  });

  it('accepts multiple banners with all 4 designs and embedded privacy policy', () => {
    const secondBanner: Lib_SchemaTest_Banner = {
      ...createDefaultBanner({
        id: 'docs-site',
        name: 'Documentation Site',
      }),
      privacy_policy_url: undefined,
      embedded_privacy_policy: {
        title: 'Docs Privacy Policy',
        body: 'We respect your privacy and only store anonymous consent choices.',
      },
      design: 'frosted-glass',
      position: 'bottom-left',
      allowed_origins: [
        'https://docs.example.com',
        'http://localhost:3000',
      ],
    };
    const config: Lib_SchemaTest_Config = parseConfig({
      settings: {
        worker_name: 'cookiegate-prod',
        base_domain: 'consent.example.com',
        log_retention_days: 1095,
        max_records: 20000,
      },
      banners: [
        createDefaultBanner({
          id: 'marketing',
          design: 'minimal-bar',
          position: 'bottom-bar',
        }),
        createDefaultBanner({
          id: 'app',
          design: 'floating-card',
          position: 'bottom-right',
        }),
        secondBanner,
        createDefaultBanner({
          id: 'handbook',
          design: 'docs-native',
          position: 'center',
        }),
      ],
    });

    expect(config['banners']).toHaveLength(4);

    const foundHandbook: Lib_SchemaTest_OptionalBanner = findBannerById(config, 'handbook');

    expect(foundHandbook).toBeDefined();

    if (foundHandbook !== undefined) {
      expect(foundHandbook['position']).toBe('center');
    }

    const foundDocs: Lib_SchemaTest_OptionalBanner = findBannerById(config, 'docs-site');

    expect(foundDocs).toBeDefined();

    if (foundDocs !== undefined && foundDocs['embedded_privacy_policy'] !== undefined) {
      expect(foundDocs['embedded_privacy_policy']['title']).toBe('Docs Privacy Policy');
    }

    expect(findBannerById(config, 'missing')).toBeUndefined();

    return;
  });

  it('rejects duplicate banner IDs, missing privacy policy, wildcards, and unknown keys', () => {
    const base: Lib_SchemaTest_Config = createDefaultConfig();
    const first: Lib_SchemaTest_OptionalBanner = base['banners'][0];

    expect(first).toBeDefined();

    if (first === undefined) {
      return;
    }

    expect(() => parseConfig({
      settings: {
        worker_name: 'cookiegate',
        base_domain: 'https://consent.example.com',
      },
      banners: [first],
    })).toThrow();

    expect(() => parseConfig({
      settings: {
        worker_name: 'cookiegate',
        base_domain: 'consent.example.com/path',
      },
      banners: [first],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [
        first,
        { ...first },
      ],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        privacy_policy_url: undefined,
        embedded_privacy_policy: undefined,
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        allowed_origins: ['https://*.example.com'],
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        allowed_origins: ['http://example.com'],
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      extra_field: true,
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        tags: [
          {
            key: 'google_analytics',
            label: 'Google Analytics',
            description: 'First entry.',
          },
          {
            key: 'google_analytics',
            label: 'Google Analytics Duplicate',
            description: 'Duplicate key must fail.',
          },
        ],
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        categories: first['tags'],
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        mask: true,
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        reject_all: 'never',
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        theme: 'sepia',
      }],
    })).toThrow();

    return;
  });

  it('defaults log_retention_days and consent_max_age_days to 365 and rejects non-positive or fractional ages', () => {
    const withoutMaxAge: Lib_SchemaTest_RawBanner = { ...createDefaultBanner() };

    Reflect.deleteProperty(withoutMaxAge, 'consent_max_age_days');

    const parsed: Lib_SchemaTest_Config = parseConfig({ banners: [withoutMaxAge] });

    expect(parsed['settings']['log_retention_days']).toBe(365);

    expect(parsed['banners'].map((banner) => banner['consent_max_age_days'])).toEqual([365]);

    const custom: Lib_SchemaTest_Config = parseConfig({
      banners: [createDefaultBanner({ consent_max_age_days: 180 })],
    });

    expect(custom['banners'].map((banner) => banner['consent_max_age_days'])).toEqual([180]);

    for (const invalid of [
      0,
      -1,
      1.5,
      '365',
    ]) {
      expect(() => parseConfig({
        banners: [{
          ...withoutMaxAge,
          consent_max_age_days: invalid,
        }],
      })).toThrow();
    }

    return;
  });

  it('keeps log_banner_shown off unless a banner opts in, and accepts only booleans', () => {
    const withoutFlag: Lib_SchemaTest_RawBanner = { ...createDefaultBanner() };

    Reflect.deleteProperty(withoutFlag, 'log_banner_shown');

    expect(parseConfig({ banners: [withoutFlag] })['banners'].map((banner) => banner['log_banner_shown'])).toEqual([false]);

    expect(createDefaultBanner()['log_banner_shown']).toBe(false);

    expect(parseConfig({
      banners: [createDefaultBanner({ log_banner_shown: true })],
    })['banners'].map((banner) => banner['log_banner_shown'])).toEqual([true]);

    expect(() => parseConfig({
      banners: [{
        ...withoutFlag,
        log_banner_shown: 'yes',
      }],
    })).toThrow();

    return;
  });

  it('keeps banner views for 90 days by default, separate from consent records, and caps it at 13 months', () => {
    const parsed: Lib_SchemaTest_Config = parseConfig({ banners: [createDefaultBanner()] });

    expect(parsed['settings']['banner_shown_retention_days']).toBe(90);

    expect(parsed['settings']['log_retention_days']).toBe(365);

    expect(createDefaultConfig()['settings']['banner_shown_retention_days']).toBe(90);

    expect(parseConfig({
      settings: { banner_shown_retention_days: 395 },
      banners: [createDefaultBanner()],
    })['settings']['banner_shown_retention_days']).toBe(395);

    for (const invalid of [
      396,
      0,
      30.5,
      '90',
    ]) {
      expect(() => parseConfig({
        settings: { banner_shown_retention_days: invalid },
        banners: [createDefaultBanner()],
      })).toThrow();
    }

    return;
  });

  it('sends no page path with banner views unless a banner turns on log_banner_shown_path', () => {
    const withoutFlag: Lib_SchemaTest_RawBanner = { ...createDefaultBanner() };

    Reflect.deleteProperty(withoutFlag, 'log_banner_shown_path');

    expect(parseConfig({ banners: [withoutFlag] })['banners'].map((banner) => banner['log_banner_shown_path'])).toEqual([false]);

    expect(createDefaultBanner()['log_banner_shown_path']).toBe(false);

    expect(parseConfig({
      banners: [createDefaultBanner({ log_banner_shown_path: true })],
    })['banners'].map((banner) => banner['log_banner_shown_path'])).toEqual([true]);

    expect(() => parseConfig({
      banners: [{
        ...withoutFlag,
        log_banner_shown_path: 'yes',
      }],
    })).toThrow();

    return;
  });

  it('ships config.sample.json with the strict preset and its opt-in values', () => {
    const sampleConfig: Lib_SchemaTest_Config = parseConfig(JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'config.sample.json'), 'utf-8')));

    expect(sampleConfig['banners'][0]).toMatchObject({
      preset: 'strict',
      default_mode: 'opt-in',
      opt_out_default_on: false,
      reject_all: {
        first_screen: 'always',
        preferences: 'always',
      },
      honor_gpc: true,
      unknown_region_mode: 'opt-in',
      consent_max_age_days: 365,
    });

    expect(sampleConfig['banners'].map((banner) => banner['opt_in_regions'])).toEqual([[...defaultOptInRegions]]);

    expect(sampleConfig['settings']['log_retention_days']).toBe(365);

    return;
  });

  it('expands strict, balanced, permissive, and custom presets while letting explicit fields override', () => {
    const minimal: Lib_SchemaTest_MinimalBanner = {
      id: 'site',
      name: 'Site',
      entity_name: 'Example Organization',
      privacy_policy_url: 'https://example.com/privacy',
      policy_version: '2026-12-14',
      allowed_origins: ['https://example.com'],
    };

    const defaultStrict: Lib_SchemaTest_Config = parseConfig({ banners: [minimal] });

    expect(defaultStrict['banners'][0]).toMatchObject({
      preset: 'strict',
      default_mode: 'opt-in',
      opt_out_default_on: false,
      reject_all: {
        first_screen: 'always',
        preferences: 'always',
      },
      honor_gpc: true,
      unknown_region_mode: 'opt-in',
      dismissible: true,
      theme: 'auto',
    });

    const balancedConfig: Lib_SchemaTest_Config = parseConfig({
      banners: [{
        ...minimal,
        preset: 'balanced',
      }],
    });

    expect(balancedConfig['banners'][0]).toMatchObject({
      preset: 'balanced',
      default_mode: 'opt-out',
      opt_out_default_on: false,
      reject_all: {
        first_screen: 'as-required',
        preferences: 'always',
      },
      honor_gpc: true,
      unknown_region_mode: 'opt-in',
      dismissible: true,
    });

    const strictConfig: Lib_SchemaTest_Config = parseConfig({
      banners: [{
        ...minimal,
        preset: 'strict',
      }],
    });

    expect(strictConfig['banners'][0]).toMatchObject({
      preset: 'strict',
      default_mode: 'opt-in',
      opt_out_default_on: false,
      reject_all: {
        first_screen: 'always',
        preferences: 'always',
      },
      honor_gpc: true,
      unknown_region_mode: 'opt-in',
      dismissible: true,
    });

    const permissiveConfig: Lib_SchemaTest_Config = parseConfig({
      banners: [{
        ...minimal,
        preset: 'permissive',
      }],
    });

    expect(permissiveConfig['banners'][0]).toMatchObject({
      preset: 'permissive',
      default_mode: 'opt-out',
      opt_out_default_on: true,
      reject_all: {
        first_screen: 'as-required',
        preferences: 'always',
      },
      honor_gpc: true,
      unknown_region_mode: 'opt-in',
      dismissible: true,
    });

    const customConfig: Lib_SchemaTest_Config = parseConfig({
      banners: [{
        ...minimal,
        preset: 'custom',
      }],
    });

    expect(customConfig['banners'][0]).toMatchObject({
      preset: 'custom',
      default_mode: 'opt-in',
      opt_out_default_on: false,
      reject_all: {
        first_screen: 'always',
        preferences: 'always',
      },
      honor_gpc: true,
      unknown_region_mode: 'opt-in',
      dismissible: true,
    });

    const overriddenConfig: Lib_SchemaTest_Config = parseConfig({
      banners: [{
        ...minimal,
        preset: 'strict',
        default_mode: 'opt-out',
        reject_all: 'preferences-only',
        unknown_region_mode: 'opt-out',
        dismissible: false,
        honor_gpc: false,
        theme: 'dark',
      }],
    });

    expect(overriddenConfig['banners'][0]).toMatchObject({
      preset: 'strict',
      default_mode: 'opt-out',
      reject_all: {
        first_screen: 'never',
        preferences: 'always',
      },
      unknown_region_mode: 'opt-out',
      dismissible: false,
      honor_gpc: false,
      theme: 'dark',
    });

    return;
  });

  it('warns when log_banner_shown is on but default_mode is opt-in, because no banner view is ever counted', () => {
    const optInWarnings: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      preset: 'strict',
      log_banner_shown: true,
    }));

    expect(optInWarnings.some((warning) => warning.includes('log_banner_shown'))).toBe(true);

    const optOutWarnings: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      log_banner_shown: true,
      default_mode: 'opt-out',
    }));

    expect(optOutWarnings.some((warning) => warning.includes('log_banner_shown'))).toBe(false);

    const offWarnings: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({ preset: 'strict' }));

    expect(offWarnings.some((warning) => warning.includes('log_banner_shown'))).toBe(false);

    return;
  });

  it('collects compliance warnings for permissive mode, disabled GPC, and preferences-only reject_all', () => {
    const safeWarnings: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({ preset: 'strict' }));

    expect(safeWarnings).toEqual([]);

    const permissiveWarnings: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({ preset: 'permissive' }));

    expect(permissiveWarnings.some((warning) => warning.includes('CIPA'))).toBe(true);

    const gpcWarnings: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({ honor_gpc: false }));

    expect(gpcWarnings.some((warning) => warning.includes('Global Privacy Control'))).toBe(true);

    const prefsOnlyWarnings: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      reject_all: 'preferences-only',
      dismissible: false,
    }));

    expect(prefsOnlyWarnings.some((warning) => warning.includes('preferences-only'))).toBe(true);

    return;
  });

  it('normalizes legacy reject_all strings and partial objects into first_screen and preferences', () => {
    expect(resolveRejectAll('always', 'balanced')).toEqual({
      first_screen: 'always',
      preferences: 'always',
    });

    expect(resolveRejectAll('as-required', 'strict')).toEqual({
      first_screen: 'as-required',
      preferences: 'always',
    });

    expect(resolveRejectAll('preferences-only', 'strict')).toEqual({
      first_screen: 'never',
      preferences: 'always',
    });

    expect(resolveRejectAll(undefined, 'balanced')).toEqual({
      first_screen: 'as-required',
      preferences: 'always',
    });

    expect(resolveRejectAll({ preferences: 'never' }, 'balanced')).toEqual({
      first_screen: 'as-required',
      preferences: 'never',
    });

    expect(resolveRejectAll({ first_screen: 'never' }, 'strict')).toEqual({
      first_screen: 'never',
      preferences: 'always',
    });

    const parsed: Lib_SchemaTest_Config = parseConfig({
      banners: [
        createDefaultBanner({
          id: 'legacy',
          reject_all: 'preferences-only',
        }),
        createDefaultBanner({
          id: 'full',
          reject_all: {
            first_screen: 'as-required',
            preferences: 'never',
          },
        }),
        createDefaultBanner({
          id: 'partial',
          preset: 'balanced',
          reject_all: {
            preferences: 'as-required',
          },
        }),
      ],
    });

    expect(parsed['banners'].map((banner) => banner['reject_all'])).toEqual([
      {
        first_screen: 'never',
        preferences: 'always',
      },
      {
        first_screen: 'as-required',
        preferences: 'never',
      },
      {
        first_screen: 'as-required',
        preferences: 'as-required',
      },
    ]);

    expect([
      toLegacyRejectAllMode({
        first_screen: 'always',
        preferences: 'never',
      }),
      toLegacyRejectAllMode({
        first_screen: 'as-required',
        preferences: 'never',
      }),
      toLegacyRejectAllMode({
        first_screen: 'never',
        preferences: 'never',
      }),
    ]).toEqual([
      'always',
      'as-required',
      'preferences-only',
    ]);

    expect(createDefaultBanner({ preset: 'permissive' })['reject_all']).toEqual({
      first_screen: 'as-required',
      preferences: 'always',
    });

    expect(() => parseConfig({
      banners: [{
        ...createDefaultBanner(),
        reject_all: {
          first_screen: 'sometimes',
        },
      }],
    })).toThrow();

    expect(() => parseConfig({
      banners: [{
        ...createDefaultBanner(),
        reject_all: {
          first_screen: 'always',
          everywhere: 'never',
        },
      }],
    })).toThrow();

    return;
  });

  it('warns when Reject all is hidden everywhere or when first_screen is "never" with reject_all_regions', () => {
    const hidden: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      opt_in_regions: [],
      reject_all: {
        first_screen: 'never',
        preferences: 'never',
      },
    }));

    expect(hidden).toContain('Banner "main-site": reject_all.first_screen and reject_all.preferences are both "never", so visitors never see Reject all. They can still switch each tag off in Preferences.');

    const hiddenWithOptIn: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      reject_all: {
        first_screen: 'never',
        preferences: 'never',
      },
    }));

    expect(hiddenWithOptIn.filter((warning) => warning.includes('reject_all'))).toHaveLength(1);

    const firstScreenOff: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      reject_all: {
        first_screen: 'never',
        preferences: 'as-required',
      },
      reject_all_regions: ['DE'],
    }));

    expect(firstScreenOff).toContain('Banner "main-site": reject_all.first_screen is "never", so reject_all_regions only limits Reject all inside Preferences.');

    const recommended: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      reject_all: {
        first_screen: 'as-required',
        preferences: 'never',
      },
      reject_all_regions: ['DE'],
    }));

    expect(recommended.some((warning) => warning.includes('reject_all'))).toBe(false);

    return;
  });

  it('warns only when log_retention_days is shorter than a banner consent_max_age_days', () => {
    const defaults: Lib_SchemaTest_Config = createDefaultConfig();
    const defaultWarnings: Lib_SchemaTest_Warnings = collectConfigWarnings(defaults);

    expect(defaultWarnings).toEqual([]);

    const longer: Lib_SchemaTest_Config = {
      ...defaults,
      settings: {
        ...defaults['settings'],
        log_retention_days: 730,
      },
    };

    expect(collectConfigWarnings(longer)).toEqual([]);

    const mixed: Lib_SchemaTest_Config = {
      settings: {
        ...defaults['settings'],
        log_retention_days: 200,
      },
      banners: [
        createDefaultBanner({
          id: 'short',
          consent_max_age_days: 90,
        }),
        createDefaultBanner({
          id: 'equal',
          consent_max_age_days: 200,
        }),
        createDefaultBanner({ id: 'long' }),
      ],
    };

    expect(collectConfigWarnings(mixed)).toEqual(['Banner "long": settings.log_retention_days (200) is shorter than consent_max_age_days (365), so consent records can be deleted before the consent they prove has expired. Raise settings.log_retention_days if you need to show proof later, for example for a 2- to 3-year legal claims window.']);

    return;
  });

  it('evaluates requiresOptIn per banner and fails closed when geo is unknown', () => {
    const optInBanner: Lib_SchemaTest_Banner = createDefaultBanner({ default_mode: 'opt-in' });
    const optOutBanner: Lib_SchemaTest_Banner = createDefaultBanner({ default_mode: 'opt-out' });

    expect(requiresOptIn('US', 'CA', optInBanner)).toBe(true);

    expect(requiresOptIn('US', 'CA', optOutBanner)).toBe(false);

    expect(requiresOptIn('DE', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('CH', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('CA', '', optOutBanner)).toBe(true);

    expect(optOutBanner['opt_out_default_on']).toBe(false);

    expect(requiresOptIn('ZZ', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('XX', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('CA', 'QC', optOutBanner)).toBe(true);

    expect(requiresOptIn('CA', 'ON', optOutBanner)).toBe(false);

    expect(requiresOptIn('', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('unknown', '', optOutBanner)).toBe(true);

    const unknownOptOutBanner: Lib_SchemaTest_Banner = createDefaultBanner({
      default_mode: 'opt-out',
      unknown_region_mode: 'opt-out',
    });

    expect(requiresOptIn('', '', unknownOptOutBanner)).toBe(false);

    expect(requiresOptIn('XX', '', unknownOptOutBanner)).toBe(false);

    expect(requiresOptIn('ZZ', '', unknownOptOutBanner)).toBe(false);

    expect(requiresOptIn('CA', '', unknownOptOutBanner)).toBe(false);

    expect(requiresOptIn('CA', 'QC', unknownOptOutBanner)).toBe(true);

    expect(requiresOptIn('DE', '', unknownOptOutBanner)).toBe(true);

    const strictUnknownOptOutBanner: Lib_SchemaTest_Banner = createDefaultBanner({
      default_mode: 'opt-in',
      unknown_region_mode: 'opt-out',
    });

    expect(requiresOptIn('', '', strictUnknownOptOutBanner)).toBe(true);

    return;
  });

  it('accepts reject_all_regions only as valid codes inside opt_in_regions and adds no default', () => {
    const defaults: Lib_SchemaTest_Config = createDefaultConfig();
    const parsedDefaults: Lib_SchemaTest_Config = parseConfig(defaults);

    expect(parsedDefaults['banners'].some((banner) => 'reject_all_regions' in banner)).toBe(false);

    const limited: Lib_SchemaTest_Config = parseConfig({
      banners: [createDefaultBanner({
        reject_all: 'as-required',
        reject_all_regions: [
          'DE',
          'ca-qc',
        ],
      })],
    });

    expect(limited).toMatchObject({
      banners: [{
        reject_all_regions: [
          'DE',
          'ca-qc',
        ],
      }],
    });

    const subdivisionOfCountry: Lib_SchemaTest_Config = parseConfig({
      banners: [createDefaultBanner({
        reject_all: 'as-required',
        opt_in_regions: ['US'],
        reject_all_regions: ['US-CA'],
      })],
    });

    expect(subdivisionOfCountry).toMatchObject({
      banners: [{
        reject_all_regions: ['US-CA'],
      }],
    });

    expect(() => parseConfig({
      banners: [createDefaultBanner({
        reject_all: 'as-required',
        reject_all_regions: [
          'DE',
          'US',
        ],
      })],
    })).toThrow('Every reject_all_regions code must also be in opt_in_regions. Missing from opt_in_regions: US.');

    expect(() => parseConfig({
      banners: [createDefaultBanner({
        reject_all: 'as-required',
        opt_in_regions: ['US-CA'],
        reject_all_regions: ['US'],
      })],
    })).toThrow('Missing from opt_in_regions: US.');

    expect(() => parseConfig({
      banners: [createDefaultBanner({
        reject_all: 'as-required',
        reject_all_regions: ['Germany'],
      })],
    })).toThrow('Must be a valid ISO country or country-region code');

    expect(() => parseConfig({
      banners: [createDefaultBanner({
        reject_all: 'as-required',
        reject_all_regions: [],
      })],
    })).toThrow('reject_all_regions needs at least one region. Leave it out to show Reject all in every opt-in region.');

    return;
  });

  it('warns when reject_all_regions is set but reject_all is not "as-required"', () => {
    const asRequired: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      reject_all: 'as-required',
      reject_all_regions: ['DE'],
    }));

    expect(asRequired.some((warning) => warning.includes('reject_all_regions'))).toBe(false);

    const always: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      reject_all: 'always',
      reject_all_regions: ['DE'],
    }));

    expect(always).toContain('Banner "main-site": reject_all_regions is ignored because neither reject_all.first_screen nor reject_all.preferences is "as-required".');

    return;
  });

  it('evaluates requiresRejectAll against reject_all_regions with the same region matching as requiresOptIn', () => {
    const unlimited: Lib_SchemaTest_Banner = createDefaultBanner({
      default_mode: 'opt-out',
      reject_all: 'as-required',
    });

    const geoPairs: Lib_SchemaTest_GeoPairs = [
      {
        country: 'DE',
        region: '',
      },
      {
        country: 'FR',
        region: '',
      },
      {
        country: 'US',
        region: 'CA',
      },
      {
        country: 'CA',
        region: 'QC',
      },
      {
        country: 'CA',
        region: '',
      },
      {
        country: 'XX',
        region: '',
      },
    ];

    for (const pair of geoPairs) {
      expect(requiresRejectAll(pair['country'], pair['region'], unlimited)).toBe(requiresOptIn(pair['country'], pair['region'], unlimited));
    }

    const limited: Lib_SchemaTest_Banner = createDefaultBanner({
      default_mode: 'opt-out',
      reject_all: 'as-required',
      reject_all_regions: [
        'de',
        'CA-QC',
      ],
    });

    expect(requiresRejectAll('DE', '', limited)).toBe(true);

    expect(requiresRejectAll('de', 'BE', limited)).toBe(true);

    expect(requiresRejectAll('FR', '', limited)).toBe(false);

    expect(requiresRejectAll('CA', 'QC', limited)).toBe(true);

    expect(requiresRejectAll('CA', 'ON', limited)).toBe(false);

    expect(requiresRejectAll('CA', '', limited)).toBe(true);

    expect(requiresRejectAll('XX', '', limited)).toBe(true);

    expect(requiresRejectAll(undefined, undefined, limited)).toBe(true);

    const optInMode: Lib_SchemaTest_Banner = createDefaultBanner({
      default_mode: 'opt-in',
      reject_all: 'as-required',
      reject_all_regions: ['DE'],
    });

    expect(requiresRejectAll('US', 'CA', optInMode)).toBe(false);

    expect(requiresRejectAll('DE', '', optInMode)).toBe(true);

    return;
  });

  it('accepts honor_gpc_regions as valid codes outside opt_in_regions, allows an empty list, and adds no default', () => {
    const parsedDefaults: Lib_SchemaTest_Config = parseConfig(createDefaultConfig());

    expect(parsedDefaults['banners'].some((banner) => 'honor_gpc_regions' in banner)).toBe(false);

    const listed: Lib_SchemaTest_Config = parseConfig({
      banners: [createDefaultBanner({
        honor_gpc: false,
        honor_gpc_regions: [
          'US-CT',
          'us-ca',
          'DE',
        ],
      })],
    });

    expect(listed).toMatchObject({
      banners: [{
        honor_gpc: false,
        honor_gpc_regions: [
          'US-CT',
          'us-ca',
          'DE',
        ],
      }],
    });

    const empty: Lib_SchemaTest_Config = parseConfig({
      banners: [createDefaultBanner({
        honor_gpc: false,
        honor_gpc_regions: [],
      })],
    });

    expect(empty).toMatchObject({
      banners: [{
        honor_gpc_regions: [],
      }],
    });

    expect(() => parseConfig({
      banners: [createDefaultBanner({
        honor_gpc: false,
        honor_gpc_regions: ['Connecticut'],
      })],
    })).toThrow('Must be a valid ISO country or country-region code');

    for (const unknownCountry of [
      'CT',
      'UK',
      'XX-CT',
    ]) {
      expect(() => parseConfig({
        banners: [createDefaultBanner({
          honor_gpc: false,
          honor_gpc_regions: [unknownCountry],
        })],
      })).toThrow('Must be a valid ISO country or country-region code');
    }

    expect(() => parseConfig({
      banners: [{
        ...createDefaultBanner({ honor_gpc: false }),
        honor_gpc_regions: 'US-CT',
      }],
    })).toThrow();

    return;
  });

  it('honors GPC everywhere with honor_gpc, only in honor_gpc_regions without it, and lets unknown_region_mode decide unknown locations', () => {
    const everywhere: Lib_SchemaTest_Banner = createDefaultBanner({ honor_gpc: true });
    const everywhereWithList: Lib_SchemaTest_Banner = createDefaultBanner({
      honor_gpc: true,
      honor_gpc_regions: ['US-CT'],
    });

    expect(honorsGpc('US', 'CT', everywhere)).toBe(true);

    expect(honorsGpc('DE', '', everywhere)).toBe(true);

    expect(honorsGpc(undefined, undefined, everywhere)).toBe(true);

    expect(honorsGpc('US', 'NY', everywhereWithList)).toBe(true);

    expect(honorsGpc('XX', '', everywhereWithList)).toBe(true);

    const nowhere: Lib_SchemaTest_Banner = createDefaultBanner({ honor_gpc: false });
    const emptyList: Lib_SchemaTest_Banner = createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: [],
    });

    expect(nowhere['unknown_region_mode']).toBe('opt-in');

    expect(honorsGpc('US', 'CT', nowhere)).toBe(false);

    expect(honorsGpc('XX', '', nowhere)).toBe(false);

    expect(honorsGpc(undefined, undefined, nowhere)).toBe(false);

    expect(honorsGpc('US', 'CT', emptyList)).toBe(false);

    expect(honorsGpc('XX', '', emptyList)).toBe(false);

    const connecticut: Lib_SchemaTest_Banner = createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: ['us-ct'],
      unknown_region_mode: 'opt-out',
    });

    expect(honorsGpc('US', 'CT', connecticut)).toBe(true);

    expect(honorsGpc(' us ', ' ct ', connecticut)).toBe(true);

    expect(honorsGpc('US', 'NY', connecticut)).toBe(false);

    expect(honorsGpc('DE', '', connecticut)).toBe(false);

    expect(honorsGpc('CA', 'QC', connecticut)).toBe(false);

    expect(honorsGpc('US', '', connecticut)).toBe(false);

    expect(honorsGpc('US', 'C@T', connecticut)).toBe(false);

    expect(honorsGpc('XX', '', connecticut)).toBe(false);

    expect(honorsGpc('', '', connecticut)).toBe(false);

    expect(honorsGpc(undefined, undefined, connecticut)).toBe(false);

    const connecticutFailClosed: Lib_SchemaTest_Banner = createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: ['US-CT'],
      unknown_region_mode: 'opt-in',
    });

    expect(honorsGpc('US', 'CT', connecticutFailClosed)).toBe(true);

    expect(honorsGpc('US', 'NY', connecticutFailClosed)).toBe(false);

    expect(honorsGpc('DE', '', connecticutFailClosed)).toBe(false);

    expect(honorsGpc('US', '', connecticutFailClosed)).toBe(true);

    expect(honorsGpc('US', 'C@T', connecticutFailClosed)).toBe(true);

    expect(honorsGpc('XX', '', connecticutFailClosed)).toBe(true);

    expect(honorsGpc('unknown', '', connecticutFailClosed)).toBe(true);

    expect(honorsGpc(undefined, undefined, connecticutFailClosed)).toBe(true);

    const wholeCountry: Lib_SchemaTest_Banner = createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: ['US'],
      unknown_region_mode: 'opt-out',
    });

    expect(honorsGpc('US', 'CT', wholeCountry)).toBe(true);

    expect(honorsGpc('US', 'NY', wholeCountry)).toBe(true);

    expect(honorsGpc('US', '', wholeCountry)).toBe(true);

    expect(honorsGpc('CA', 'ON', wholeCountry)).toBe(false);

    expect(honorsGpc('XX', '', wholeCountry)).toBe(false);

    const countryAndState: Lib_SchemaTest_Banner = createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: [
        'US',
        'US-CT',
      ],
      unknown_region_mode: 'opt-out',
    });

    expect(honorsGpc('US', '', countryAndState)).toBe(true);

    expect(honorsGpc('US', 'C@T', countryAndState)).toBe(true);

    expect(honorsGpc('US', 'NY', countryAndState)).toBe(true);

    expect(honorsGpc('CA', '', countryAndState)).toBe(false);

    const wholeCountryFailClosed: Lib_SchemaTest_Banner = createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: ['US'],
      unknown_region_mode: 'opt-in',
    });

    expect(honorsGpc('XX', '', wholeCountryFailClosed)).toBe(true);

    expect(honorsGpc(undefined, undefined, wholeCountryFailClosed)).toBe(true);

    expect(honorsGpc('DE', '', wholeCountryFailClosed)).toBe(false);

    return;
  });

  it('warns when honor_gpc_regions is ignored and names the regions when honor_gpc is off', () => {
    const disabledWarning: Lib_SchemaTest_Warning = 'Banner "main-site": honor_gpc is disabled. Ignoring Global Privacy Control signals may violate CCPA/CPRA and other US state privacy laws.';
    const strict: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({ preset: 'strict' }));
    const ignored: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      honor_gpc: true,
      honor_gpc_regions: ['US-CT'],
    }));
    const emptyIgnored: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      honor_gpc: true,
      honor_gpc_regions: [],
    }));
    const scoped: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: [
        'US-CT',
        'US-CA',
      ],
    }));
    const disabled: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({ honor_gpc: false }));
    const disabledEmpty: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      honor_gpc: false,
      honor_gpc_regions: [],
    }));

    expect(strict.filter((warning) => warning.includes('honor_gpc'))).toEqual([]);

    expect(ignored.filter((warning) => warning.includes('honor_gpc'))).toEqual(['Banner "main-site": honor_gpc_regions is ignored because honor_gpc is true, which honors Global Privacy Control everywhere. Set honor_gpc to false to honor it only in those regions.']);

    expect(emptyIgnored.filter((warning) => warning.includes('honor_gpc'))).toEqual([]);

    expect(scoped.filter((warning) => warning.includes('honor_gpc'))).toEqual(['Banner "main-site": honor_gpc is disabled, so Global Privacy Control signals are honored only in honor_gpc_regions (US-CT, US-CA). Ignoring them elsewhere may violate CCPA/CPRA and other US state privacy laws.']);

    expect(disabled.filter((warning) => warning.includes('honor_gpc'))).toEqual([disabledWarning]);

    expect(disabledEmpty.filter((warning) => warning.includes('honor_gpc'))).toEqual([disabledWarning]);

    return;
  });

  it('validates default_locale and per-locale translations with strict BCP-47 keys', () => {
    const base: Lib_SchemaTest_Config = createDefaultConfig();
    const first: Lib_SchemaTest_OptionalBanner = base['banners'][0];

    expect(first).toBeDefined();

    if (first === undefined) {
      return;
    }

    const parsed: Lib_SchemaTest_Config = parseConfig({
      ...base,
      banners: [{
        ...first,
        default_locale: 'en',
        translations: {
          'fr': {
            banner: {
              title: 'Vos choix de confidentialité',
              accept_all_label: 'Tout accepter',
              reject_all_label: 'Tout refuser',
            },
            tags: {
              google_analytics: {
                label: 'Google Analytics',
                description: 'Mesure anonyme de fréquentation.',
              },
            },
            privacy_policy_url: 'https://example.com/fr/confidentialite',
            ui: {
              close_label: 'Fermer',
              last_updated_prefix: 'Mis à jour le',
            },
          },
          'fr-CA': {
            banner: {
              title: 'Vos préférences de confidentialité',
            },
          },
          'ar': {
            banner: {
              title: 'خيارات الخصوصية',
            },
            embedded_privacy_policy: {
              title: 'سياسة الخصوصية',
              body: 'نحن نحترم خصوصيتك.',
              last_updated: '2026-12-12',
            },
          },
        },
      }],
    });
    const banner: Lib_SchemaTest_OptionalBanner = parsed['banners'][0];

    expect(banner).toBeDefined();

    if (banner !== undefined) {
      expect(banner['default_locale']).toBe('en');

      expect(banner['translations']).toBeDefined();

      if (banner['translations'] !== undefined) {
        expect(banner['translations']['fr']).toMatchObject({
          banner: {
            title: 'Vos choix de confidentialité',
          },
        });

        expect(banner['translations']['fr-CA']).toMatchObject({
          banner: {
            title: 'Vos préférences de confidentialité',
          },
        });
      }
    }

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        default_locale: 'en_US',
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        translations: {
          'invalid_locale!': {
            banner: { title: 'Nope' },
          },
        },
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        translations: {
          fr: {
            unknown_key: true,
          },
        },
      }],
    })).toThrow();

    // Exercise BCP-47 language, script, region (2-letter & 3-digit), and variant branches.
    expect(isValidLocaleTag('en')).toBe(true);

    expect(isValidLocaleTag('fil')).toBe(true);

    expect(isValidLocaleTag('zh-Hans-CN')).toBe(true);

    expect(isValidLocaleTag('es-419')).toBe(true);

    expect(isValidLocaleTag('de-1996')).toBe(true);

    expect(isValidLocaleTag('sl-rozaj')).toBe(true);

    expect(isValidLocaleTag('a')).toBe(false);

    expect(isValidLocaleTag('12')).toBe(false);

    expect(isValidLocaleTag('english')).toBe(false);

    expect(isValidLocaleTag('__proto__')).toBe(false);

    expect(isValidLocaleTag('constructor')).toBe(false);

    expect(isValidLocaleTag('prototype')).toBe(false);

    expect(isValidLocaleTag('zh-H@ns')).toBe(false);

    expect(isValidLocaleTag('en-12')).toBe(false);

    expect(isValidLocaleTag('es-41a')).toBe(false);

    expect(isValidLocaleTag('en-123456789')).toBe(false);

    expect(isValidLocaleTag('en-bad!var')).toBe(false);

    expect(isValidTagKey('google_analytics')).toBe(true);

    expect(isValidTagKey('constructor')).toBe(false);

    expect(isValidTagKey('prototype')).toBe(false);

    expect(isValidTagKey('__proto__')).toBe(false);

    expect(isValidTagKey('a'.repeat(65))).toBe(false);

    return;
  });

  it('strips the legacy mask key from every banner without touching the input or other keys', () => {
    const base: Lib_SchemaTest_Config = createDefaultConfig();
    const input: Lib_SchemaTest_RawConfig = {
      settings: base['settings'],
      banners: [
        {
          ...base['banners'][0],
          mask: false,
        },
        {
          ...base['banners'][0],
          id: 'second-site',
          mask: true,
          backdrop: true,
        },
      ],
    };
    const stripped: Lib_SchemaTest_StripResult = stripLegacyBannerKeys(input);
    const strippedBanners: Lib_SchemaTest_RawBanners = (stripped['config'] as Lib_SchemaTest_RawConfig)['banners'] as Lib_SchemaTest_RawBanners;

    expect(stripped['removedMask']).toBe(true);

    expect(strippedBanners.some((banner) => Object.hasOwn(banner, 'mask') === true)).toBe(false);

    expect((strippedBanners[1] ?? {})['backdrop']).toBe(true);

    expect(((input['banners'] as Lib_SchemaTest_RawBanners)[0] ?? {})['mask']).toBe(false);

    expect(() => parseConfig(stripped['config'])).toThrow();

    expect(stripLegacyBannerKeys(createDefaultConfig())['removedMask']).toBe(false);

    expect(stripLegacyBannerKeys('not-an-object')).toEqual({
      config: 'not-an-object',
      removedMask: false,
    });

    return;
  });

  it('rejects removed terms_url, terms_link, and required_label keys', () => {
    const base: Lib_SchemaTest_Config = createDefaultConfig();
    const first: Lib_SchemaTest_OptionalBanner = base['banners'][0];

    expect(first).toBeDefined();

    if (first === undefined) {
      return;
    }

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        terms_url: 'https://example.com/terms',
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        translations: {
          fr: {
            terms_url: 'https://example.com/fr/conditions',
          },
        },
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        translations: {
          fr: {
            ui: {
              terms_link: 'Conditions',
            },
          },
        },
      }],
    })).toThrow();

    expect(() => parseConfig({
      ...base,
      banners: [{
        ...first,
        translations: {
          fr: {
            ui: {
              required_label: 'Nécessaire',
            },
          },
        },
      }],
    })).toThrow();

    return;
  });

  it('warns when a blocking banner sets privacy_policy_url on the same origin as an allowed origin', () => {
    const sameOriginBlocking: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      dismissible: false,
      allowed_origins: ['https://example.com'],
      privacy_policy_url: 'https://example.com/privacy',
    }));

    expect(sameOriginBlocking.some((warning) => warning.includes('privacy_policy_url') && warning.includes('embedded_privacy_policy'))).toBe(true);

    const differentOriginBlocking: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      dismissible: false,
      allowed_origins: ['https://docs.example.com'],
      privacy_policy_url: 'https://www.example.com/privacy',
    }));

    expect(differentOriginBlocking.some((warning) => warning.includes('privacy_policy_url'))).toBe(false);

    const dismissibleSameOrigin: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      dismissible: true,
      allowed_origins: ['https://example.com'],
      privacy_policy_url: 'https://example.com/privacy',
    }));

    expect(dismissibleSameOrigin.some((warning) => warning.includes('privacy_policy_url'))).toBe(false);

    const embeddedOnlyBlocking: Lib_SchemaTest_Warnings = collectBannerWarnings(createDefaultBanner({
      dismissible: false,
      allowed_origins: ['https://example.com'],
      privacy_policy_url: undefined,
      embedded_privacy_policy: {
        title: 'Privacy Policy',
        last_updated: '2026-12-17',
        body: [
          '# Privacy Policy',
          '',
          'Details.',
        ].join('\n'),
      },
    }));

    expect(embeddedOnlyBlocking.some((warning) => warning.includes('privacy_policy_url'))).toBe(false);

    return;
  });

  return;
});
