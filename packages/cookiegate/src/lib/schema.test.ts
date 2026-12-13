import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createDefaultBanner,
  createDefaultConfig,
  defaultOptInRegions,
  findBannerById,
  isValidLocaleTag,
  isValidTagKey,
  parseConfig,
  requiresOptIn,
} from './schema.js';

import type {
  Lib_SchemaTest_Banner,
  Lib_SchemaTest_Config,
  Lib_SchemaTest_OptionalBanner,
} from '../types/lib/schema.test.d.ts';

describe('CookieGate multi-banner schema', () => {
  it('creates generic default multi-banner config with expected defaults', () => {
    const config: Lib_SchemaTest_Config = createDefaultConfig();

    expect(config['settings']['worker_name']).toBe('cookiegate');

    expect(config['settings']['base_domain']).toBe('consent.example.com');

    expect(config['settings']['log_retention_days']).toBe(1095);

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

    expect(banner['default_mode']).toBe('opt-in');

    expect(banner['honor_gpc']).toBe(true);

    expect(banner).toMatchObject({
      mask: false,
      dismissible: true,
      show_location: false,
      reject_all: 'always',
    });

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

    expect(defaultOptInRegions).toHaveLength(32);

    expect(defaultOptInRegions).toContain('GB');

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
        }),
      ],
    });

    expect(config['banners']).toHaveLength(4);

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

    return;
  });

  it('evaluates requiresOptIn per banner and fails closed when geo is unknown', () => {
    const optInBanner: Lib_SchemaTest_Banner = createDefaultBanner({ default_mode: 'opt-in' });
    const optOutBanner: Lib_SchemaTest_Banner = createDefaultBanner({ default_mode: 'opt-out' });

    expect(requiresOptIn('US', 'CA', optInBanner)).toBe(true);

    expect(requiresOptIn('US', 'CA', optOutBanner)).toBe(false);

    expect(requiresOptIn('DE', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('CA', '', optOutBanner)).toBe(true);

    expect(optOutBanner['opt_out_default_on']).toBe(false);

    expect(requiresOptIn('ZZ', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('XX', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('CA', 'QC', optOutBanner)).toBe(true);

    expect(requiresOptIn('CA', 'ON', optOutBanner)).toBe(false);

    expect(requiresOptIn('', '', optOutBanner)).toBe(true);

    expect(requiresOptIn('unknown', '', optOutBanner)).toBe(true);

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
            terms_url: 'https://example.com/fr/conditions',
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

  return;
});
