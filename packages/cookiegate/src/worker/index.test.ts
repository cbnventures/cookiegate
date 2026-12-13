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
import { landingPage } from './landing-page.js';

import type {
  Worker_IndexTest_Config,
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

    expect(homeHtml).toContain('/v1/banner.js');

    expect(homeHtml).toContain('/v1/banners/:id/config');

    expect(homeHtml).toContain('/v1/consent');

    expect(homeHtml).toContain('/health');

    expect(homeHtml).toContain('prefers-color-scheme');

    expect(homeHtml).not.toContain('Edit src/worker/index.ts');

    expect(homeHtml).not.toContain('nova.cbnventures.io');

    expect(homeHtml).not.toContain('A CBN Ventures project');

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

    const escaped: Worker_IndexTest_Response = landingPage('<b>test</b>');
    const escapedHtml: Worker_IndexTest_String = await escaped.text();

    expect(escapedHtml).toContain('&lt;b&gt;test&lt;/b&gt;');

    expect(escapedHtml).not.toContain('<div class="actions">');

    expect(escapedHtml).toContain('@media (max-width: 420px)');

    expect(escapedHtml).toContain('overflow-wrap: anywhere');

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
      mask: true,
      default_mode: 'opt-out',
      opt_out_default_on: true,
      gpc_detected: false,
      show_location: false,
      reject_all: 'always',
    });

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
