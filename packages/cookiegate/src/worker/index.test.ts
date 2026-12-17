import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createDefaultBanner,
  createDefaultConfig,
} from '../lib/schema.js';
import handler, { createWorker } from './index.js';

import type {
  Worker_IndexTest_Config,
  Worker_IndexTest_GeoCases,
  Worker_IndexTest_JsonBody,
  Worker_IndexTest_KvKeyList,
  Worker_IndexTest_KvListOptions,
  Worker_IndexTest_KvListResultPromise,
  Worker_IndexTest_KvNamespace,
  Worker_IndexTest_KvStore,
  Worker_IndexTest_MockKv,
  Worker_IndexTest_NullableString,
  Worker_IndexTest_NullableStringPromise,
  Worker_IndexTest_Number,
  Worker_IndexTest_Request,
  Worker_IndexTest_Response,
  Worker_IndexTest_String,
  Worker_IndexTest_VoidPromise,
  Worker_IndexTest_WorkerHandler,
} from '../types/worker/index.test.d.ts';

/**
 * Index - Create Mock Kv.
 *
 * Provides an in-memory KVNamespace stub supporting put, get, and prefix list.
 * Keeps Worker unit tests isolated from real Cloudflare KV bindings.
 *
 * @returns {Worker_IndexTest_MockKv}
 *
 * @since 1.0.0
 */
function createMockKv(): Worker_IndexTest_MockKv {
  const store: Worker_IndexTest_KvStore = new Map();

  return {
    get: async (key: Worker_IndexTest_String): Worker_IndexTest_NullableStringPromise => store.get(key) ?? null,
    put: async (key: Worker_IndexTest_String, value: Worker_IndexTest_String): Worker_IndexTest_VoidPromise => {
      store.set(key, value);

      return;
    },
    list: async (options?: Worker_IndexTest_KvListOptions): Worker_IndexTest_KvListResultPromise => {
      const prefix: Worker_IndexTest_String = (options !== undefined && options['prefix'] !== undefined) ? options['prefix'] : '';
      const keys: Worker_IndexTest_KvKeyList = [];

      for (const name of store.keys()) {
        if (name.startsWith(prefix) === true) {
          keys.push({ name });
        }
      }

      return {
        keys,
        list_complete: true,
      };
    },
  };
}

describe('CookieGate multi-banner Worker handler', () => {
  const multiBannerConfig: Worker_IndexTest_Config = {
    ...createDefaultConfig(),
    banners: [
      createDefaultBanner({
        id: 'main-site',
        name: 'Main Website',
        allowed_origins: ['https://example.com'],
        preset: 'balanced',
        dismissible: false,
        default_mode: 'opt-out',
        opt_out_default_on: true,
        design: 'floating-card',
      }),
      createDefaultBanner({
        id: 'docs-site',
        name: 'Docs Site',
        allowed_origins: ['https://docs.example.com'],
        privacy_policy_url: undefined,
        embedded_privacy_policy: {
          title: 'Docs Privacy <Policy>',
          last_updated: '2024-02-29',
          body: [
            'Line 1',
            '<script>alert(1)</script>',
          ].join('\n'),
        },
        design: 'docs-native',
      }),
    ],
  };

  const multiBannerWorker: Worker_IndexTest_WorkerHandler = createWorker(multiBannerConfig);

  it('serves landing page, HEAD, and health with banner_count', async () => {
    const homeResponse: Worker_IndexTest_Response = await handler.fetch(new Request('https://consent.example.com/'));
    const homeHtml: Worker_IndexTest_String = await homeResponse.text();

    expect(homeResponse['status']).toBe(200);

    expect(homeHtml).toContain('<title>CookieGate</title>');

    expect(homeHtml).not.toContain('/v1/banner.js');

    expect(homeHtml).not.toContain('/v1/banners/:id/config');

    expect(homeHtml).not.toContain('/v1/consent');

    expect(homeHtml).not.toContain('/health');

    expect(homeHtml).toContain('https://cookiegate.cbnventures.io/');

    expect(homeHtml).toContain('https://github.com/cbnventures/cookiegate');

    expect(homeHtml).not.toContain('Edit src/worker/index.ts');

    expect(homeHtml).not.toContain('nova.cbnventures.io');

    const headResponse: Worker_IndexTest_Response = await handler.fetch(new Request('https://consent.example.com/', { method: 'HEAD' }));

    expect(headResponse['status']).toBe(200);

    expect(await headResponse.text()).toBe('');

    const healthResponse: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/health'),
    );
    const healthBody: Worker_IndexTest_JsonBody = await healthResponse.json();

    expect(healthResponse['status']).toBe(200);

    expect(healthBody).toEqual({
      ok: true,
      service: 'cookiegate',
      banner_count: 2,
    });

    return;
  });

  it('serves per-banner config with strict CORS and 404 for unknown banners', async () => {
    const req: Worker_IndexTest_Request = new Request('https://consent.example.com/v1/banners/main-site/config', {
      headers: { Origin: 'https://example.com' },
    });

    Object.defineProperty(req, 'cf', {
      value: {
        country: 'US',
        regionCode: 'CA',
      },
    });

    const res: Worker_IndexTest_Response = await multiBannerWorker.fetch(req);
    const body: Worker_IndexTest_JsonBody = await res.json();

    expect(res['status']).toBe(200);

    expect(res['headers'].get('Access-Control-Allow-Origin')).toBe('https://example.com');

    expect(body['id']).toBe('main-site');

    expect(body).toMatchObject({
      dismissible: false,
      default_mode: 'opt-out',
      unknown_region_mode: 'opt-in',
      opt_out_default_on: true,
      gpc_detected: false,
      show_location: false,
      reject_all: 'as-required',
      theme: 'auto',
      consent_max_age_days: 365,
    });

    expect('mask' in body).toBe(false);

    expect(body['country']).toBe('US');

    expect(body['region']).toBe('CA');

    expect(body['requires_opt_in']).toBe(false);

    expect(body['tags']).toEqual([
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
    ]);

    expect(body['categories']).toBeUndefined();

    const queryRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/config?banner_id=docs-site', {
        headers: { Origin: 'https://evil.example' },
      }),
    );

    expect(queryRes['status']).toBe(200);

    expect(queryRes['headers'].get('Access-Control-Allow-Origin')).toBeNull();

    const missingRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/banners/nope/config'),
    );

    expect(missingRes['status']).toBe(404);

    const unknownOptOutWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [createDefaultBanner({
        id: 'open-geo',
        default_mode: 'opt-out',
        unknown_region_mode: 'opt-out',
        reject_all: 'as-required',
        theme: 'dark',
      })],
    });
    const unknownGeoReq: Worker_IndexTest_Request = new Request('https://consent.example.com/v1/banners/open-geo/config');

    Object.defineProperty(unknownGeoReq, 'cf', {
      value: {
        country: 'XX',
        regionCode: '',
      },
    });

    const unknownGeoRes: Worker_IndexTest_Response = await unknownOptOutWorker.fetch(unknownGeoReq);
    const unknownGeoBody: Worker_IndexTest_JsonBody = await unknownGeoRes.json();

    expect(unknownGeoRes['status']).toBe(200);

    expect(unknownGeoBody['unknown_region_mode']).toBe('opt-out');

    expect(unknownGeoBody['theme']).toBe('dark');

    // Banner scripts cached from before the object form read the plain URL; current scripts ask for v=2.
    expect(unknownGeoBody['reject_all']).toBe('as-required');

    const placementWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [createDefaultBanner({
        id: 'placements',
        reject_all: {
          first_screen: 'never',
          preferences: 'never',
        },
      })],
    });
    const placementBody: Worker_IndexTest_JsonBody = await (await placementWorker.fetch(new Request('https://consent.example.com/v1/banners/placements/config?v=2'))).json();
    const placementLegacyBody: Worker_IndexTest_JsonBody = await (await placementWorker.fetch(new Request('https://consent.example.com/v1/banners/placements/config'))).json();

    expect(placementBody['reject_all']).toEqual({
      first_screen: 'never',
      preferences: 'never',
    });

    expect(placementLegacyBody['reject_all']).toBe('preferences-only');

    const unknownGeoV2Req: Worker_IndexTest_Request = new Request('https://consent.example.com/v1/banners/open-geo/config?v=2');
    const unknownGeoV2Body: Worker_IndexTest_JsonBody = await (await unknownOptOutWorker.fetch(unknownGeoV2Req)).json();

    expect(unknownGeoV2Body['reject_all']).toEqual({
      first_screen: 'as-required',
      preferences: 'always',
    });

    expect(unknownGeoBody['requires_opt_in']).toBe(false);

    return;
  });

  it('returns requires_reject_all from reject_all_regions and mirrors requires_opt_in when the field is absent', async () => {
    const limitedWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [
        createDefaultBanner({
          id: 'limited',
          default_mode: 'opt-out',
          reject_all: 'as-required',
          reject_all_regions: [
            'DE',
            'CA-QC',
          ],
        }),
        createDefaultBanner({
          id: 'unlimited',
          default_mode: 'opt-out',
          reject_all: 'as-required',
        }),
      ],
    });
    const cases: Worker_IndexTest_GeoCases = [
      {
        bannerId: 'limited',
        country: 'DE',
        regionCode: '',
        requiresOptIn: true,
        requiresRejectAll: true,
      },
      {
        bannerId: 'limited',
        country: 'FR',
        regionCode: '',
        requiresOptIn: true,
        requiresRejectAll: false,
      },
      {
        bannerId: 'limited',
        country: 'CA',
        regionCode: 'QC',
        requiresOptIn: true,
        requiresRejectAll: true,
      },
      {
        bannerId: 'limited',
        country: 'CA',
        regionCode: 'ON',
        requiresOptIn: false,
        requiresRejectAll: false,
      },
      {
        bannerId: 'limited',
        country: 'US',
        regionCode: 'CA',
        requiresOptIn: false,
        requiresRejectAll: false,
      },
      {
        bannerId: 'unlimited',
        country: 'FR',
        regionCode: '',
        requiresOptIn: true,
        requiresRejectAll: true,
      },
      {
        bannerId: 'unlimited',
        country: 'US',
        regionCode: 'CA',
        requiresOptIn: false,
        requiresRejectAll: false,
      },
    ];

    for (const geoCase of cases) {
      const req: Worker_IndexTest_Request = new Request(`https://consent.example.com/v1/banners/${geoCase['bannerId']}/config`);

      Object.defineProperty(req, 'cf', {
        value: {
          country: geoCase['country'],
          regionCode: geoCase['regionCode'],
        },
      });

      const res: Worker_IndexTest_Response = await limitedWorker.fetch(req);
      const body: Worker_IndexTest_JsonBody = await res.json();

      expect(res['status']).toBe(200);

      expect({
        ...geoCase,
        requiresOptIn: body['requires_opt_in'],
        requiresRejectAll: body['requires_reject_all'],
      }).toEqual(geoCase);
    }

    return;
  });

  it('serves escaped embedded privacy policy HTML or 302 redirects to privacy_policy_url', async () => {
    const embeddedRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/banners/docs-site/privacy-policy'),
    );
    const html: Worker_IndexTest_String = await embeddedRes.text();

    expect(embeddedRes['status']).toBe(200);

    expect(embeddedRes['headers'].get('Content-Security-Policy')).toContain('default-src \'none\'');

    expect(embeddedRes['headers'].get('Content-Security-Policy')).toContain('base-uri \'none\'');

    expect(embeddedRes['headers'].get('Content-Security-Policy')).toContain('form-action \'none\'');

    expect(embeddedRes['headers'].get('Content-Security-Policy')).toContain('frame-ancestors \'none\'');

    expect(embeddedRes['headers'].get('X-Content-Type-Options')).toBe('nosniff');

    expect(html).toContain('2024-02-29');

    expect(html).toContain('Docs Privacy &lt;Policy&gt;');

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    const redirectRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/banners/main-site/privacy-policy'),
    );

    expect(redirectRes['status']).toBe(302);

    expect(redirectRes['headers'].get('Location')).toBe('https://example.com/privacy');

    const notFoundRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/banners/missing/privacy-policy'),
    );

    expect(notFoundRes['status']).toBe(404);

    // Localized standalone policy via ?locale= query param and RTL dir attribute.
    const frRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/banners/docs-site/privacy-policy?locale=fr'),
    );
    const frHtml: Worker_IndexTest_String = await frRes.text();

    expect(frRes['status']).toBe(200);

    expect(frHtml).toContain('<html lang="fr" dir="ltr">');

    expect(frHtml).toContain('Version de la politique');

    expect(frHtml).toContain('Dernière mise à jour 2024-02-29');

    const arRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/banners/docs-site/privacy-policy?locale=ar'),
    );
    const arHtml: Worker_IndexTest_String = await arRes.text();

    expect(arRes['status']).toBe(200);

    expect(arHtml).toContain('<html lang="ar" dir="rtl">');

    expect(arHtml).toContain('إصدار السياسة');

    expect(arHtml).toContain('آخر تحديث 2024-02-29');

    // Localized standalone policy via banner default_locale when ?locale= is omitted.
    const deWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [createDefaultBanner({
        id: 'de-site',
        default_locale: 'de',
        privacy_policy_url: undefined,
        embedded_privacy_policy: {
          title: 'Datenschutzerklärung',
          last_updated: '2026-12-14',
          body: 'Wir schützen Ihre Daten.',
        },
      })],
    });
    const deRes: Worker_IndexTest_Response = await deWorker.fetch(
      new Request('https://consent.example.com/v1/banners/de-site/privacy-policy'),
    );
    const deHtml: Worker_IndexTest_String = await deRes.text();

    expect(deRes['status']).toBe(200);

    expect(deHtml).toContain('<html lang="de" dir="ltr">');

    expect(deHtml).toContain('Richtlinienversion');

    expect(deHtml).toContain('Zuletzt aktualisiert 2026-12-14');

    return;
  });

  it('validates consent POST per banner origin, writes to KV, and serves authenticated admin JSON and CSV', async () => {
    const mockKv: Worker_IndexTest_MockKv = createMockKv();
    const kvBinding: Worker_IndexTest_KvNamespace = mockKv as Worker_IndexTest_KvNamespace;
    const consentId: Worker_IndexTest_String = '11111111-1111-4111-8111-111111111111';

    const disallowedRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'POST',
        headers: {
          'Origin': 'https://docs.example.com',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          banner_id: 'main-site',
          consent_id: consentId,
          method: 'accept-all',
          reason: '',
          policy_version: '2026-12-12',
          choices: {
            google_analytics: true,
            microsoft_clarity: true,
          },
        }),
      }),
      {
        CONSENT_LOGS: kvBinding,
      },
    );

    expect(disallowedRes['status']).toBe(403);

    const piiRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'POST',
        headers: {
          'Origin': 'https://example.com',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          banner_id: 'main-site',
          consent_id: consentId,
          method: 'accept-all',
          reason: '',
          policy_version: '2026-12-12',
          choices: {
            google_analytics: true,
            microsoft_clarity: true,
          },
          email: 'user@example.com',
        }),
      }),
      {
        CONSENT_LOGS: kvBinding,
      },
    );

    expect(piiRes['status']).toBe(400);

    const validReq: Worker_IndexTest_Request = new Request('https://consent.example.com/v1/consent', {
      method: 'POST',
      headers: {
        'Origin': 'https://example.com',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        banner_id: 'main-site',
        consent_id: consentId,
        method: 'custom',
        reason: 'not-all-accepted',
        policy_version: '2026-12-12',
        choices: {
          google_analytics: true,
          microsoft_clarity: false,
        },
      }),
    });

    Object.defineProperty(validReq, 'cf', {
      value: {
        country: 'US',
        regionCode: 'CA',
      },
    });

    const okRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(validReq, {
      CONSENT_LOGS: kvBinding,
      ADMIN_TOKEN: 'secret-admin-token',
    });

    expect(okRes['status']).toBe(201);

    const unconfiguredAdmin: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/admin/consents'),
      {
        CONSENT_LOGS: kvBinding,
      },
    );

    expect(unconfiguredAdmin['status']).toBe(503);

    const unauthorizedAdmin: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/admin/consents', {
        headers: { Authorization: 'Bearer wrong-token' },
      }),
      {
        CONSENT_LOGS: kvBinding,
        ADMIN_TOKEN: 'secret-admin-token',
      },
    );

    expect(unauthorizedAdmin['status']).toBe(401);

    const adminJsonRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/admin/consents?banner_id=main-site&country=US&tag=google_analytics&state=on', {
        headers: { Authorization: 'Bearer secret-admin-token' },
      }),
      {
        CONSENT_LOGS: kvBinding,
        ADMIN_TOKEN: 'secret-admin-token',
      },
    );
    const adminBody: Worker_IndexTest_JsonBody = await adminJsonRes.json();

    expect(adminJsonRes['status']).toBe(200);

    expect(adminJsonRes['headers'].get('Cache-Control')).toBe('no-store');

    expect(adminBody['total']).toBe(1);

    const adminCsvRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/admin/consents?format=csv', {
        headers: { Authorization: 'Bearer secret-admin-token' },
      }),
      {
        CONSENT_LOGS: kvBinding,
        ADMIN_TOKEN: 'secret-admin-token',
      },
    );
    const csvText: Worker_IndexTest_String = await adminCsvRes.text();
    const disposition: Worker_IndexTest_NullableString = adminCsvRes['headers'].get('Content-Disposition');

    expect(adminCsvRes['status']).toBe(200);

    expect(adminCsvRes['headers'].get('Content-Type')).toContain('text/csv');

    expect(disposition).not.toBeNull();

    if (disposition !== null) {
      expect(disposition).toContain('consent-log-');

      expect(disposition).toContain('.csv');
    }

    expect(csvText).toContain(consentId);

    return;
  });

  it('handles banner.js, CORS OPTIONS preflight, method-not-allowed, invalid config, and 404 routes', async () => {
    const scriptRes: Worker_IndexTest_Response = await handler.fetch(new Request('https://consent.example.com/v1/banner.js'));

    expect(scriptRes['status']).toBe(200);

    expect(scriptRes['headers'].get('Content-Type')).toContain('application/javascript');

    const preflightOk: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'OPTIONS',
        headers: { Origin: 'https://example.com' },
      }),
    );

    expect(preflightOk['status']).toBe(204);

    const preflightBad: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example' },
      }),
    );

    expect(preflightBad['status']).toBe(403);

    const badMethod: Worker_IndexTest_Response = await handler.fetch(new Request('https://consent.example.com/health', { method: 'POST' }));

    expect(badMethod['status']).toBe(405);

    const invalidWorker: Worker_IndexTest_WorkerHandler = createWorker({ invalid: true });
    const badConfig: Worker_IndexTest_Response = await invalidWorker.fetch(
      new Request('https://consent.example.com/health'),
    );

    expect(badConfig['status']).toBe(500);

    const notFound: Worker_IndexTest_Response = await handler.fetch(new Request('https://consent.example.com/does-not-exist'));

    expect(notFound['status']).toBe(404);

    return;
  });

  it('stores consent logs in bounded per-banner KV buckets instead of 1 KV get per record', async () => {
    let getCalls: Worker_IndexTest_Number = 0;
    const baseKv: Worker_IndexTest_MockKv = createMockKv();
    const trackedKv: Worker_IndexTest_MockKv = {
      get: async (key: Worker_IndexTest_String): Worker_IndexTest_NullableStringPromise => {
        getCalls += 1;

        return baseKv.get(key);
      },
      put: baseKv['put'],
      list: baseKv['list'],
    };
    const kvBinding: Worker_IndexTest_KvNamespace = trackedKv as Worker_IndexTest_KvNamespace;

    for (const consentId of [
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222',
      '33333333-3333-4333-8333-333333333333',
      '44444444-4444-4444-8444-444444444444',
    ]) {
      const postRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
        new Request('https://consent.example.com/v1/consent', {
          method: 'POST',
          headers: {
            'Origin': 'https://example.com',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            banner_id: 'main-site',
            consent_id: consentId,
            method: 'accept-all',
            reason: '',
            policy_version: '2026-12-12',
            choices: {
              google_analytics: true,
              microsoft_clarity: true,
            },
          }),
        }),
        {
          CONSENT_LOGS: kvBinding,
          ADMIN_TOKEN: 'secret-admin-token',
        },
      );

      expect(postRes['status']).toBe(201);
    }

    getCalls = 0;

    const adminRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/admin/consents', {
        headers: { Authorization: 'Bearer secret-admin-token' },
      }),
      {
        CONSENT_LOGS: kvBinding,
        ADMIN_TOKEN: 'secret-admin-token',
      },
    );
    const adminBody: Worker_IndexTest_JsonBody = await adminRes.json();

    expect(adminRes['status']).toBe(200);

    expect(adminBody['total']).toBe(4);

    expect(getCalls).toBeLessThanOrEqual(2);

    return;
  });

  it('rejects stale policy_version and affirmative consent under Sec-GPC: 1 when honor_gpc is true', async () => {
    const consentId: Worker_IndexTest_String = '11111111-1111-4111-8111-111111111111';

    const staleVersionRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'POST',
        headers: {
          'Origin': 'https://example.com',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          banner_id: 'main-site',
          consent_id: consentId,
          method: 'accept-all',
          reason: '',
          policy_version: '2020-01-01',
          choices: {
            google_analytics: true,
            microsoft_clarity: true,
          },
        }),
      }),
    );

    expect(staleVersionRes['status']).toBe(400);

    const gpcAcceptRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'POST',
        headers: {
          'Origin': 'https://example.com',
          'Content-Type': 'application/json',
          'Sec-GPC': '1',
        },
        body: JSON.stringify({
          banner_id: 'main-site',
          consent_id: consentId,
          method: 'accept-all',
          reason: '',
          policy_version: '2026-12-12',
          choices: {
            google_analytics: true,
            microsoft_clarity: true,
          },
        }),
      }),
    );

    expect(gpcAcceptRes['status']).toBe(400);

    const gpcCustomTrueRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'POST',
        headers: {
          'Origin': 'https://example.com',
          'Content-Type': 'application/json',
          'Sec-GPC': '1',
        },
        body: JSON.stringify({
          banner_id: 'main-site',
          consent_id: consentId,
          method: 'custom',
          reason: 'not-all-accepted',
          policy_version: '2026-12-12',
          choices: {
            google_analytics: true,
            microsoft_clarity: false,
          },
        }),
      }),
    );

    expect(gpcCustomTrueRes['status']).toBe(400);

    const gpcRejectRes: Worker_IndexTest_Response = await multiBannerWorker.fetch(
      new Request('https://consent.example.com/v1/consent', {
        method: 'POST',
        headers: {
          'Origin': 'https://example.com',
          'Content-Type': 'application/json',
          'Sec-GPC': '1',
        },
        body: JSON.stringify({
          banner_id: 'main-site',
          consent_id: consentId,
          method: 'reject-all',
          reason: '',
          policy_version: '2026-12-12',
          choices: {
            google_analytics: false,
            microsoft_clarity: false,
          },
        }),
      }),
    );

    expect(gpcRejectRes['status']).toBe(201);

    return;
  });

  return;
});
