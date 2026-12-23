import { runInNewContext } from 'node:vm';

import {
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  createDefaultBanner,
  createDefaultConfig,
} from '../lib/schema.js';
import { renderBannerScript } from './banner-script.js';
import handler, { createWorker } from './index.js';
import { policyMarkdownRendererSource } from './policy-markdown.js';

import type {
  Worker_IndexTest_Banner,
  Worker_IndexTest_Boolean,
  Worker_IndexTest_Config,
  Worker_IndexTest_Env,
  Worker_IndexTest_GeoCases,
  Worker_IndexTest_JsonBody,
  Worker_IndexTest_KeyFor,
  Worker_IndexTest_KvKeyList,
  Worker_IndexTest_KvListOptions,
  Worker_IndexTest_KvListResult,
  Worker_IndexTest_KvListResultPromise,
  Worker_IndexTest_KvMetadata,
  Worker_IndexTest_KvMetadataStore,
  Worker_IndexTest_KvNamespace,
  Worker_IndexTest_KvPutCalls,
  Worker_IndexTest_KvPutOptions,
  Worker_IndexTest_KvStore,
  Worker_IndexTest_LimitedEnv,
  Worker_IndexTest_MockKv,
  Worker_IndexTest_NullableString,
  Worker_IndexTest_NullableStringPromise,
  Worker_IndexTest_Number,
  Worker_IndexTest_OptionalKvPutCall,
  Worker_IndexTest_PostFromIp,
  Worker_IndexTest_PostShown,
  Worker_IndexTest_RateLimiter,
  Worker_IndexTest_RateLimitOptions,
  Worker_IndexTest_RateLimitOutcomePromise,
  Worker_IndexTest_Request,
  Worker_IndexTest_Response,
  Worker_IndexTest_ResponsePromise,
  Worker_IndexTest_ScriptBlocks,
  Worker_IndexTest_String,
  Worker_IndexTest_StringList,
  Worker_IndexTest_StringPromise,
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
  const metadataStore: Worker_IndexTest_KvMetadataStore = new Map();
  const puts: Worker_IndexTest_KvPutCalls = [];

  return {
    puts,
    get: async (key: Worker_IndexTest_String): Worker_IndexTest_NullableStringPromise => store.get(key) ?? null,
    put: async (key: Worker_IndexTest_String, value: Worker_IndexTest_String, options?: Worker_IndexTest_KvPutOptions): Worker_IndexTest_VoidPromise => {
      store.set(key, value);

      puts.push({
        key,
        value,
        options,
      });

      if (options !== undefined && options['metadata'] !== undefined) {
        metadataStore.set(key, options['metadata']);
      }

      return;
    },
    list: async (options?: Worker_IndexTest_KvListOptions): Worker_IndexTest_KvListResultPromise => {
      const prefix: Worker_IndexTest_String = (options !== undefined && options['prefix'] !== undefined) ? options['prefix'] : '';
      const keys: Worker_IndexTest_KvKeyList = [];

      for (const name of store.keys()) {
        if (name.startsWith(prefix) === true) {
          const metadata: Worker_IndexTest_KvMetadata = metadataStore.get(name);

          keys.push((metadata !== undefined) ? {
            name,
            metadata,
          } : { name });
        }
      }

      return {
        keys,
        list_complete: true,
      };
    },
  };
}

/**
 * Index - Us Visitor.
 *
 * Marks a request as coming from New York so banner_shown tests run outside the
 * opt-in regions, where the Worker stores nothing before a choice.
 *
 * @param {Worker_IndexTest_Request} request - Request.
 *
 * @returns {Worker_IndexTest_Request}
 *
 * @since UNRELEASED
 */
function usVisitor(request: Worker_IndexTest_Request): Worker_IndexTest_Request {
  Object.defineProperty(request, 'cf', {
    value: {
      country: 'US',
      regionCode: 'NY',
    },
  });

  return request;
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

  it('renders the embedded policy page Markdown with the shared popup renderer under a per-response script nonce', async () => {
    const markdownBody: Worker_IndexTest_String = [
      '---',
      'secret: front matter',
      '---',
      '# Data We Collect',
      '',
      'Setext Section',
      '==============',
      '',
      'Setext Subsection',
      '-----------------',
      '',
      'Contact [privacy@cbnventures.io](mailto:privacy@cbnventures.io), [js](javascript:alert(1)), [bcc](mailto:a@b.co?bcc=evil@x.co) or [Site](https://site.test/).',
      '',
      '| Tag | Contact |',
      '| :-- | :-: |',
      '| `_ga` | [Email](mailto:privacy@cbnventures.io) |',
      '',
      '| [Vendor](https://v.test/) | _Note_ | **Code `x`** |',
      '| --- | --- | --- |',
      '| a | b | c |',
      '',
      '|  |  |',
      '| --- | --- |',
      '| unnamed | columns |',
      '',
      '</script><script>alert(1)</script> <!-- x --> & \u2028 \u2029 <img src=x onerror=alert(1)>',
    ].join('\r\n');
    const pageWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [
        createDefaultBanner({
          id: 'md-site',
          privacy_policy_url: undefined,
          embedded_privacy_policy: {
            title: 'Policy',
            last_updated: '2026-12-21',
            body: markdownBody,
          },
        }),
        createDefaultBanner({
          id: 'plain-site',
          privacy_policy_url: undefined,
          embedded_privacy_policy: {
            title: 'Plain',
            body: [
              '# Not rendered',
              '',
              '[x](mailto:a@b.co)',
            ].join('\n'),
          },
        }),
      ],
    });
    const firstRes: Worker_IndexTest_Response = await pageWorker.fetch(new Request('https://consent.example.com/v1/banners/md-site/privacy-policy'));
    const secondRes: Worker_IndexTest_Response = await pageWorker.fetch(new Request('https://consent.example.com/v1/banners/md-site/privacy-policy'));
    const html: Worker_IndexTest_String = await firstRes.text();
    const csp: Worker_IndexTest_String = firstRes['headers'].get('Content-Security-Policy') ?? '';
    const scriptDirectives: Worker_IndexTest_StringList = csp.split(';').map((directive) => directive.trim()).filter((directive) => directive.startsWith('script-src'));
    const nonce: Worker_IndexTest_String = (scriptDirectives[0] ?? '').replace('script-src \'nonce-', '').replace('\'', '');
    const base64Alphabet: Worker_IndexTest_String = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

    expect(firstRes['status']).toBe(200);

    expect(nonce.length).toBe(24);

    expect(nonce.endsWith('==')).toBe(true);

    expect([...nonce.slice(0, 22)].every((character) => base64Alphabet.includes(character))).toBe(true);

    // The only script-src source is the nonce: no unsafe-inline, hosts, or wildcards.
    expect(scriptDirectives).toEqual([`script-src 'nonce-${nonce}'`]);

    expect(csp).toContain('default-src \'none\'; base-uri \'none\'; form-action \'none\'; frame-ancestors \'none\'; style-src \'unsafe-inline\'');

    expect(secondRes['headers'].get('Content-Security-Policy')).not.toContain(`'nonce-${nonce}'`);

    const scripts: Worker_IndexTest_ScriptBlocks = html.split('<script').slice(1).map((part) => ({
      attributes: part.slice(0, part.indexOf('>')),
      content: part.slice(part.indexOf('>') + 1, part.indexOf('</script>')),
    }));

    expect(html.split('</script>').length - 1).toBe(2);

    expect(scripts.map((script) => script['attributes'])).toEqual([
      ' type="application/json" id="cg-policy-source"',
      ` nonce="${nonce}"`,
    ]);

    const sourceJson: Worker_IndexTest_String = (scripts[0] !== undefined) ? scripts[0]['content'] : '';
    const pageScript: Worker_IndexTest_String = (scripts[1] !== undefined) ? scripts[1]['content'] : '';

    expect([
      '<',
      '>',
      '&',
      '\u2028',
      '\u2029',
    ].some((character) => sourceJson.includes(character))).toBe(false);

    expect(JSON.parse(sourceJson)).toBe(markdownBody);

    // The page and the popup embed the exact same renderer source.
    expect(pageScript).toContain(policyMarkdownRendererSource);

    expect(renderBannerScript('https://consent.example.com')).toContain(policyMarkdownRendererSource);

    // Without JavaScript the escaped paragraphs stay as the fallback.
    expect(html).toContain('<article id="cg-policy">');

    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');

    expect(html).not.toContain('<img');

    // The no-JS fallback drops front matter, and the nonce page is never cached.
    expect(html.slice(html.indexOf('<article'), html.indexOf('</article>'))).not.toContain('secret: front matter');

    expect(firstRes['headers'].get('Cache-Control')).toBe('no-store');

    expect(html).toContain('h1, .meta, article h2, article h3, article h4, article h5, article h6 { overflow-wrap: anywhere; }');

    expect(html).toContain('.cg-align-left { text-align: start; } .cg-align-center { text-align: center; } .cg-align-right { text-align: end; }');

    expect(html).toContain('.cg-table-wrap { overflow-x: auto;');

    expect(html).toContain('@media (prefers-color-scheme: dark) { :root { --bg: #0f172a; --fg: #f8fafc; --muted: #94a3b8; --border: #334155; --surface: #1e293b; --link: #93c5fd; --focus: #60a5fa; } }');

    runInNewContext(String.raw`
      (function () {
        const makeNode = (tag) => ({
          tag,
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); return n; },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); return n; },
          setAttribute(k, v) { this[k] = v; },
          getAttribute(k) { return this[k] ?? null; },
        });
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const text = (node) => (typeof node.textContent === 'string' ? node.textContent : '') + node.childNodes.map(text).join('');
        const kids = (node, tag) => node.childNodes.filter((n) => n.tag === tag);
        const article = makeNode('article');
        article.appendChild(Object.assign(makeNode('p'), { textContent: 'fallback' }));
        const source = Object.assign(makeNode('script'), { textContent: sourceJson });
        const document = {
          getElementById: (id) => (id === 'cg-policy' ? article : id === 'cg-policy-source' ? source : null),
          createElement: (tag) => makeNode(tag),
          createTextNode: (textContent) => Object.assign(makeNode(undefined), { textContent }),
        };
        const run = new Function('document', pageScript);
        run(document);

        const all = nodes(article);
        expect(all.some((n) => n.textContent === 'fallback')).toBe(false);
        expect(all.some((n) => n.tag === 'script' || n.tag === 'img')).toBe(false);
        expect(all.some((n) => typeof n.textContent === 'string' && n.textContent.includes('front matter'))).toBe(false);
        expect(kids(article, 'h2').map(text)).toEqual(['Data We Collect', 'Setext Section']);
        expect(kids(article, 'h3').map(text)).toEqual(['Setext Subsection']);
        expect(all.filter((n) => n.tag === 'a').map((n) => [n.href, n.target, n.textContent])).toEqual([
          ['mailto:privacy@cbnventures.io', undefined, 'privacy@cbnventures.io'],
          ['https://site.test/', '_blank', 'Site'],
          ['mailto:privacy@cbnventures.io', undefined, 'Email'],
          ['https://v.test/', '_blank', 'Vendor'],
        ]);
        const paragraphs = kids(article, 'p').map(text);
        expect(paragraphs[0]).toContain('[js](javascript:alert(1))');
        expect(paragraphs[0]).toContain('[bcc](mailto:a@b.co?bcc=evil@x.co)');
        expect(paragraphs[1]).toBe('</script><script>alert(1)</script> <!-- x --> & \u2028 \u2029 <img src=x onerror=alert(1)>');
        const wrap = kids(article, 'div')[0];
        expect(wrap.class).toBe('cg-table-wrap');
        expect(wrap.tabindex).toBe('0');
        expect([wrap.role, wrap['aria-label']]).toEqual(['group', 'Tag, Contact']);
        const otherWraps = kids(article, 'div').slice(1);
        expect(otherWraps.map((n) => [n.role, n['aria-label']])).toEqual([['group', 'Vendor, Note, Code \x60x\x60'], [undefined, undefined]]);
        const table = kids(wrap, 'table')[0];
        expect(kids(kids(kids(table, 'thead')[0], 'tr')[0], 'th').map((n) => [text(n), n.class])).toEqual([['Tag', 'cg-align-left'], ['Contact', 'cg-align-center']]);
        const cells = kids(kids(kids(table, 'tbody')[0], 'tr')[0], 'td');
        expect(kids(cells[0], 'code').map((n) => n.textContent)).toEqual(['_ga']);

        // Invalid source JSON or a non-string leaves the fallback in place.
        const kept = makeNode('article');
        kept.appendChild(Object.assign(makeNode('p'), { textContent: 'fallback' }));
        for (const bad of ['not json', '42', '"---\\nunterminated"']) {
          run({ ...document, getElementById: (id) => (id === 'cg-policy' ? kept : id === 'cg-policy-source' ? { textContent: bad } : null) });
        }
        expect(kept.childNodes.map(text)).toEqual(['fallback']);
      })()
    `, {
      URL,
      sourceJson,
      pageScript,
      expect,
    });

    // A policy without last_updated stays plain text, matching the popup, with no script at all.
    const plainRes: Worker_IndexTest_Response = await pageWorker.fetch(new Request('https://consent.example.com/v1/banners/plain-site/privacy-policy'));
    const plainHtml: Worker_IndexTest_String = await plainRes.text();

    expect(plainHtml).not.toContain('<script');

    expect(plainHtml).toContain('<p># Not rendered</p>');

    expect(plainRes['headers'].get('Content-Security-Policy')).not.toContain('script-src');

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

  it('records pseudonymous banner_shown events only for opted-in banners, allowed origins, and regions outside opt-in', async () => {
    const shownWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      settings: {
        ...createDefaultConfig()['settings'],
        log_retention_days: 365,
        banner_shown_retention_days: 30,
      },
      banners: [
        createDefaultBanner({
          id: 'main-site',
          allowed_origins: ['https://example.com'],
          log_banner_shown: true,
          default_mode: 'opt-out',
          log_banner_shown_path: true,
        }),
        createDefaultBanner({
          id: 'pathless-site',
          allowed_origins: ['https://pathless.example.com'],
          log_banner_shown: true,
          default_mode: 'opt-out',
        }),
        createDefaultBanner({
          id: 'quiet-site',
          allowed_origins: ['https://quiet.example.com'],
        }),
      ],
    });
    const mockKv: Worker_IndexTest_MockKv = createMockKv();
    const env: Worker_IndexTest_Env = {
      CONSENT_LOGS: mockKv as Worker_IndexTest_KvNamespace,
      ADMIN_TOKEN: 'secret-admin-token',
    };
    const consentId: Worker_IndexTest_String = '11111111-1111-4111-8111-111111111111';
    const payload: Worker_IndexTest_JsonBody = {
      event: 'banner_shown',
      banner_id: 'main-site',
      consent_id: consentId,
      policy_version: '2026-12-12',
      page_path: '/pricing/',
    };

    /**
     * Index - Post Shown.
     *
     * Sends a banner_shown request from a chosen origin with Cloudflare geo set,
     * so each check below varies only the payload or origin.
     *
     * @param {Worker_IndexTest_JsonBody}       body     - Body.
     * @param {Worker_IndexTest_NullableString} [origin] - Origin.
     *
     * @returns {Worker_IndexTest_ResponsePromise}
     *
     * @since UNRELEASED
     */
    const postShown: Worker_IndexTest_PostShown = async (body: Worker_IndexTest_JsonBody, origin: Worker_IndexTest_NullableString = 'https://example.com'): Worker_IndexTest_ResponsePromise => {
      const req: Worker_IndexTest_Request = new Request('https://consent.example.com/v1/banner-shown', {
        method: 'POST',
        headers: {
          ...((origin !== null) ? { Origin: origin } : {}),
          'Content-Type': 'text/plain;charset=UTF-8',
        },
        body: JSON.stringify(body),
      });

      Object.defineProperty(req, 'cf', {
        value: {
          country: 'us',
          regionCode: 'ny',
        },
      });

      return shownWorker.fetch(req, env);
    };

    expect((await postShown(payload, 'https://evil.example'))['status']).toBe(403);

    expect((await postShown(payload, null))['status']).toBe(403);

    expect((await postShown({
      ...payload,
      email: 'user@example.com',
    }))['status']).toBe(400);

    expect((await postShown({
      ...payload,
      page_path: '/search?q=secret',
    }))['status']).toBe(400);

    expect((await postShown({
      ...payload,
      policy_version: 'old',
    }))['status']).toBe(400);

    expect((await postShown({
      ...payload,
      banner_id: 'nope',
    }))['status']).toBe(404);

    const oversized: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: 'x'.repeat(5000),
    }), env);

    expect(oversized['status']).toBe(413);

    const chunkedOversized: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: new ReadableStream({
        start(controller) {
          for (let i: Worker_IndexTest_Number = 0; i < 10; i += 1) {
            controller.enqueue(new TextEncoder().encode('x'.repeat(1000)));
          }

          controller.close();

          return;
        },
      }),
      duplex: 'half',
    } as RequestInit), env);

    expect(chunkedOversized['status']).toBe(413);

    const strangerOversized: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
      body: 'x'.repeat(5000),
    }), env);

    expect(strangerOversized['status']).toBe(403);

    expect(mockKv['puts']).toHaveLength(0);

    const failingKv: Worker_IndexTest_MockKv = {
      ...createMockKv(),
      put: async (): Worker_IndexTest_VoidPromise => Promise.reject(new Error('KV metadata too large')),
    };
    const failedPut: Worker_IndexTest_Response = await shownWorker.fetch(usVisitor(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: JSON.stringify(payload),
    })), {
      ...env,
      CONSENT_LOGS: failingKv as Worker_IndexTest_KvNamespace,
    });

    expect(failedPut['status']).toBe(202);

    expect(await failedPut.json()).toEqual({
      ok: true,
      logged: false,
    });

    const okRes: Worker_IndexTest_Response = await postShown(payload);
    const okBody: Worker_IndexTest_JsonBody = await okRes.json();

    expect(okRes['status']).toBe(202);

    expect(okRes['headers'].get('Access-Control-Allow-Origin')).toBe('https://example.com');

    expect(okBody).toEqual({
      ok: true,
      logged: true,
    });

    expect(mockKv['puts']).toHaveLength(1);

    const put: Worker_IndexTest_OptionalKvPutCall = (mockKv['puts'] ?? [])[0];

    if (put === undefined || put['options'] === undefined) {
      throw new Error('Expected one KV put with options.');
    }

    expect(put['key']).toBe(`banner_shown:main-site:${consentId}`);

    expect(put['value']).toBe('');

    expect(put['options']['expirationTtl']).toBe(30 * 86400);

    expect(put['options']['metadata']).toMatchObject({
      event: 'banner_shown',
      banner_id: 'main-site',
      consent_id: consentId,
      policy_version: '2026-12-12',
      page_path: '/pricing/',
      country: 'US',
      region: 'NY',
    });

    expect(JSON.stringify(put['options']['metadata']).length).toBeLessThan(1024);

    const quietReq: Worker_IndexTest_Request = new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://quiet.example.com' },
      body: JSON.stringify({
        ...payload,
        banner_id: 'quiet-site',
      }),
    });
    const quietRes: Worker_IndexTest_Response = await shownWorker.fetch(quietReq, env);

    expect(quietRes['status']).toBe(202);

    expect(await quietRes.json()).toEqual({
      ok: true,
      logged: false,
    });

    expect(mockKv['puts']).toHaveLength(1);

    // Visitors in opt-in regions are never stored, even if a script sends the event anyway.
    const euReq: Worker_IndexTest_Request = new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: JSON.stringify({
        ...payload,
        consent_id: '22222222-2222-4222-8222-222222222222',
      }),
    });

    Object.defineProperty(euReq, 'cf', {
      value: {
        country: 'DE',
        regionCode: 'BE',
      },
    });

    expect(await (await shownWorker.fetch(euReq, env)).json()).toEqual({
      ok: true,
      logged: false,
    });

    const unknownGeo: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: JSON.stringify({
        ...payload,
        consent_id: '33333333-3333-4333-8333-333333333333',
      }),
    }), env);

    expect(await unknownGeo.json()).toEqual({
      ok: true,
      logged: false,
    });

    expect(mockKv['puts']).toHaveLength(1);

    // A banner without log_banner_shown_path never stores a path, even if one is sent.
    const pathless: Worker_IndexTest_Response = await shownWorker.fetch(usVisitor(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://pathless.example.com' },
      body: JSON.stringify({
        ...payload,
        banner_id: 'pathless-site',
      }),
    })), env);

    expect(pathless['status']).toBe(202);

    expect(mockKv['puts']).toHaveLength(2);

    const pathlessPut: Worker_IndexTest_OptionalKvPutCall = (mockKv['puts'] ?? [])[1];

    if (pathlessPut === undefined || pathlessPut['options'] === undefined) {
      throw new Error('Missing pathless banner view put.');
    }

    expect(pathlessPut['options']['metadata']).toEqual(expect.objectContaining({ page_path: '' }));

    const preflight: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'OPTIONS',
      headers: { Origin: 'https://example.com' },
    }));

    expect(preflight['status']).toBe(204);

    const wrongMethod: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/banner-shown'));

    expect(wrongMethod['status']).toBe(405);

    const configBody: Worker_IndexTest_JsonBody = await (await shownWorker.fetch(new Request('https://consent.example.com/v1/banners/main-site/config?v=2'))).json();
    const quietConfigBody: Worker_IndexTest_JsonBody = await (await shownWorker.fetch(new Request('https://consent.example.com/v1/banners/quiet-site/config?v=2'))).json();

    expect(configBody['log_banner_shown']).toBe(true);

    expect(configBody['log_banner_shown_path']).toBe(true);

    expect(quietConfigBody['log_banner_shown']).toBe(false);

    return;
  });

  it('serves an authenticated weekly shown vs chosen vs no-choice report', async () => {
    const shownWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [createDefaultBanner({
        id: 'main-site',
        allowed_origins: ['https://example.com'],
        log_banner_shown: true,
        default_mode: 'opt-out',
      })],
    });
    const mockKv: Worker_IndexTest_MockKv = createMockKv();
    const env: Worker_IndexTest_Env = {
      CONSENT_LOGS: mockKv as Worker_IndexTest_KvNamespace,
      ADMIN_TOKEN: 'secret-admin-token',
    };
    const chosenId: Worker_IndexTest_String = '11111111-1111-4111-8111-111111111111';
    const leftId: Worker_IndexTest_String = '22222222-2222-4222-8222-222222222222';
    const regionId: Worker_IndexTest_String = '33333333-3333-4333-8333-333333333333';

    for (const consentId of [
      chosenId,
      leftId,
      regionId,
    ]) {
      const res: Worker_IndexTest_Response = await shownWorker.fetch(usVisitor(new Request('https://consent.example.com/v1/banner-shown', {
        method: 'POST',
        headers: { Origin: 'https://example.com' },
        body: JSON.stringify({
          event: 'banner_shown',
          banner_id: 'main-site',
          consent_id: consentId,
          policy_version: '2026-12-12',
          page_path: '/',
        }),
      })), env);

      expect(res['status']).toBe(202);
    }

    for (const choice of [
      {
        consent_id: chosenId,
        method: 'reject-all',
        reason: '',
      },
      {
        consent_id: regionId,
        method: 'default',
        reason: 'region',
      },
    ]) {
      const res: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/consent', {
        method: 'POST',
        headers: {
          'Origin': 'https://example.com',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          banner_id: 'main-site',
          policy_version: '2026-12-12',
          choices: {
            google_analytics: false,
            microsoft_clarity: false,
          },
          ...choice,
        }),
      }), env);

      expect(res['status']).toBe(201);
    }

    const unauthorized: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown', {
      headers: { Authorization: 'Bearer wrong' },
    }), env);

    expect(unauthorized['status']).toBe(401);

    const reportRes: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown?banner_id=main-site', {
      headers: { Authorization: 'Bearer secret-admin-token' },
    }), env);
    const report: Worker_IndexTest_JsonBody = await reportRes.json();

    expect(reportRes['status']).toBe(200);

    expect(reportRes['headers'].get('Cache-Control')).toBe('no-store');

    expect(report['total']).toBe(3);

    expect(report['weeks']).toEqual([expect.objectContaining({
      shown: 3,
      chosen: 1,
      no_choice: 2,
      no_choice_pct: 66.7,
    })]);

    expect(report['events']).toBeUndefined();

    const listPrefixes: Worker_IndexTest_StringList = [];
    const trackedEnv: Worker_IndexTest_Env = {
      ...env,
      CONSENT_LOGS: {
        ...mockKv,
        list: async (options?: Worker_IndexTest_KvListOptions): Worker_IndexTest_KvListResultPromise => {
          listPrefixes.push((options !== undefined && options['prefix'] !== undefined) ? options['prefix'] : '');

          return mockKv.list(options);
        },
      } as Worker_IndexTest_KvNamespace,
    };
    const withEvents: Worker_IndexTest_JsonBody = await (await shownWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown?banner_id=main-site&include=events', {
      headers: { Authorization: 'Bearer secret-admin-token' },
    }), trackedEnv)).json();

    expect(Array.isArray(withEvents['events'])).toBe(true);

    expect(withEvents['events']).toHaveLength(3);

    expect(listPrefixes).toContain('banner_shown:main-site:');

    expect(listPrefixes).not.toContain('banner_shown:');

    const otherBanner: Worker_IndexTest_JsonBody = await (await shownWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown?banner_id=other', {
      headers: { Authorization: 'Bearer secret-admin-token' },
    }), env)).json();

    expect(otherBanner['total']).toBe(0);

    expect(otherBanner['weeks']).toEqual([]);

    return;
  });

  it('rate limits consent and banner_shown posts per visitor with one shared limiter keyed by a hashed IP', async () => {
    const shownWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [createDefaultBanner({
        id: 'main-site',
        allowed_origins: ['https://example.com'],
        log_banner_shown: true,
        default_mode: 'opt-out',
      })],
    });
    const keys: Worker_IndexTest_StringList = [];
    let allow: Worker_IndexTest_Boolean = false;
    const limiter: Worker_IndexTest_RateLimiter = {
      limit: async (options: Worker_IndexTest_RateLimitOptions): Worker_IndexTest_RateLimitOutcomePromise => {
        keys.push(options['key']);

        return { success: allow };
      },
    };
    const mockKv: Worker_IndexTest_MockKv = createMockKv();
    const env: Worker_IndexTest_LimitedEnv = {
      CONSENT_LOGS: mockKv as Worker_IndexTest_KvNamespace,
      ADMIN_TOKEN: 'secret-admin-token',
      CONSENT_RATE_LIMITER: limiter,
    };
    const consentBody: Worker_IndexTest_String = JSON.stringify({
      banner_id: 'main-site',
      consent_id: '11111111-1111-4111-8111-111111111111',
      method: 'reject-all',
      reason: '',
      policy_version: '2026-12-12',
      choices: {
        google_analytics: false,
        microsoft_clarity: false,
      },
    });
    const shownBody: Worker_IndexTest_String = JSON.stringify({
      event: 'banner_shown',
      banner_id: 'main-site',
      consent_id: '11111111-1111-4111-8111-111111111111',
      policy_version: '2026-12-12',
      page_path: '/',
    });

    /**
     * Index - Post From IP.
     *
     * Sends a POST from the allowed origin with a CF-Connecting-IP header, so each
     * check below varies only the route, body, and visitor address.
     *
     * @param {Worker_IndexTest_String}         path       - Path.
     * @param {Worker_IndexTest_String}         body       - Body.
     * @param {Worker_IndexTest_NullableString} ip         - Ip.
     * @param {Worker_IndexTest_LimitedEnv}     limitedEnv - Limited env.
     *
     * @returns {Worker_IndexTest_ResponsePromise}
     *
     * @since UNRELEASED
     */
    const postFromIp: Worker_IndexTest_PostFromIp = async (path: Worker_IndexTest_String, body: Worker_IndexTest_String, ip: Worker_IndexTest_NullableString, limitedEnv: Worker_IndexTest_LimitedEnv): Worker_IndexTest_ResponsePromise => shownWorker.fetch(usVisitor(new Request(`https://consent.example.com${path}`, {
      method: 'POST',
      headers: {
        'Origin': 'https://example.com',
        'Content-Type': 'application/json',
        ...((ip !== null) ? { 'CF-Connecting-IP': ip } : {}),
      },
      body,
    })), limitedEnv);

    const limitedConsent: Worker_IndexTest_Response = await postFromIp('/v1/consent', consentBody, '203.0.113.7', env);
    const limitedShown: Worker_IndexTest_Response = await postFromIp('/v1/banner-shown', shownBody, '203.0.113.7', env);

    expect(limitedConsent['status']).toBe(429);

    expect(limitedShown['status']).toBe(429);

    expect(limitedConsent['headers'].get('Retry-After')).toBe('60');

    expect(limitedConsent['headers'].get('Access-Control-Allow-Origin')).toBe('https://example.com');

    expect(mockKv['puts']).toHaveLength(0);

    expect(keys).toHaveLength(2);

    expect(keys[0]).toBe(keys[1]);

    expect(keys[0]).toHaveLength(64);

    expect([...(keys[0] ?? '')].every((character) => '0123456789abcdef'.includes(character))).toBe(true);

    expect(keys.some((key) => key.includes('203.0.113.7'))).toBe(false);

    // The limit runs before the body is read, so even a malformed body is limited.
    expect((await postFromIp('/v1/consent', 'not json', '203.0.113.7', env))['status']).toBe(429);

    expect((await postFromIp('/v1/banner-shown', 'not json', '203.0.113.7', env))['status']).toBe(429);

    // Each visitor has their own bucket; IPv6 addresses in one /64 share one.

    /**
     * Index - Key For.
     *
     * Sends one consent post from the given address and returns the limit key the
     * Worker used, so addresses can be compared by their buckets.
     *
     * @param {Worker_IndexTest_String} ip - Ip.
     *
     * @returns {Worker_IndexTest_StringPromise}
     *
     * @since UNRELEASED
     */
    const keyFor: Worker_IndexTest_KeyFor = async (ip: Worker_IndexTest_String): Worker_IndexTest_StringPromise => {
      await postFromIp('/v1/consent', consentBody, ip, env);

      return keys.at(-1) ?? '';
    };
    const firstKey: Worker_IndexTest_String = await keyFor('203.0.113.7');

    expect(await keyFor('198.51.100.9')).not.toBe(firstKey);

    const v6Key: Worker_IndexTest_String = await keyFor('2001:db8:1:2::1');

    expect(await keyFor('2001:0db8:0001:0002:aaaa:bbbb:cccc:5')).toBe(v6Key);

    expect(await keyFor('2001:DB8:1:2:ffff::')).toBe(v6Key);

    expect(await keyFor('2001:db8:1:3::1')).not.toBe(v6Key);

    expect(await keyFor('::ffff:203.0.113.7')).not.toBe(await keyFor('::ffff:203.0.113.8'));

    // Other websites can't spend a visitor's quota: a disallowed origin is refused before the limiter runs.
    const keysBeforeStranger: Worker_IndexTest_Number = keys.length;
    const stranger: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/consent', {
      method: 'POST',
      headers: {
        'Origin': 'https://evil.example',
        'CF-Connecting-IP': '203.0.113.7',
      },
      body: consentBody,
    }), env);

    expect(stranger['status']).toBe(403);

    expect(stranger['headers'].get('Access-Control-Allow-Origin')).toBeNull();

    expect(keys).toHaveLength(keysBeforeStranger);

    allow = true;

    expect((await postFromIp('/v1/consent', consentBody, '203.0.113.7', env))['status']).toBe(201);

    expect((await postFromIp('/v1/banner-shown', shownBody, '203.0.113.7', env))['status']).toBe(202);

    allow = false;

    const callsBefore: Worker_IndexTest_Number = keys.length;
    const noIp: Worker_IndexTest_Response = await postFromIp('/v1/consent', consentBody, null, env);

    expect(noIp['status']).toBe(201);

    expect(keys).toHaveLength(callsBefore);

    const preflight: Worker_IndexTest_Response = await shownWorker.fetch(new Request('https://consent.example.com/v1/consent', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://example.com',
        'CF-Connecting-IP': '203.0.113.7',
      },
    }), env);

    expect(preflight['status']).toBe(204);

    expect(keys).toHaveLength(callsBefore);

    const throwingEnv: Worker_IndexTest_LimitedEnv = {
      ...env,
      CONSENT_RATE_LIMITER: {
        limit: async (): Worker_IndexTest_RateLimitOutcomePromise => Promise.reject(new Error('limiter unavailable')),
      },
    };

    expect((await postFromIp('/v1/consent', consentBody, '203.0.113.7', throwingEnv))['status']).toBe(201);

    const unboundEnv: Worker_IndexTest_LimitedEnv = {
      CONSENT_LOGS: mockKv as Worker_IndexTest_KvNamespace,
      ADMIN_TOKEN: 'secret-admin-token',
    };

    expect((await postFromIp('/v1/consent', consentBody, '203.0.113.7', unboundEnv))['status']).toBe(201);

    return;
  });

  it('follows KV list cursors so the banner views report counts every page of keys', async () => {
    const shownWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [createDefaultBanner({
        id: 'main-site',
        allowed_origins: ['https://example.com'],
        log_banner_shown: true,
        default_mode: 'opt-out',
      })],
    });
    const baseKv: Worker_IndexTest_MockKv = createMockKv();
    const pagedKv: Worker_IndexTest_MockKv = {
      ...baseKv,
      list: async (options?: Worker_IndexTest_KvListOptions): Worker_IndexTest_KvListResultPromise => {
        const all: Worker_IndexTest_KvListResult = await baseKv.list(options);
        const start: Worker_IndexTest_Number = (options !== undefined && options['cursor'] !== undefined) ? Number(options['cursor']) : 0;
        const keys: Worker_IndexTest_KvKeyList = all['keys'].slice(start, start + 1);
        const complete: Worker_IndexTest_Boolean = start + 1 >= all['keys'].length;

        return {
          keys,
          list_complete: complete,
          ...((complete === false) ? { cursor: String(start + 1) } : {}),
        };
      },
    };
    const env: Worker_IndexTest_Env = {
      CONSENT_LOGS: pagedKv as Worker_IndexTest_KvNamespace,
      ADMIN_TOKEN: 'secret-admin-token',
    };

    for (const consentId of [
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222',
      '33333333-3333-4333-8333-333333333333',
    ]) {
      await shownWorker.fetch(usVisitor(new Request('https://consent.example.com/v1/banner-shown', {
        method: 'POST',
        headers: { Origin: 'https://example.com' },
        body: JSON.stringify({
          event: 'banner_shown',
          banner_id: 'main-site',
          consent_id: consentId,
          policy_version: '2026-12-12',
          page_path: '/',
        }),
      })), env);
    }

    const report: Worker_IndexTest_JsonBody = await (await shownWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown', {
      headers: { Authorization: 'Bearer secret-admin-token' },
    }), env)).json();

    expect(report['total']).toBe(3);

    return;
  });

  it('stores no banner view under Sec-GPC: 1 or opt-in default_mode, stores unknown locations only when they fall back to opt-out, and hides paths once the switch is off', async () => {
    const env: Worker_IndexTest_Env = {
      CONSENT_LOGS: createMockKv() as Worker_IndexTest_KvNamespace,
      ADMIN_TOKEN: 'secret-admin-token',
    };
    const banner: Worker_IndexTest_Banner = createDefaultBanner({
      id: 'main-site',
      allowed_origins: ['https://example.com'],
      log_banner_shown: true,
      log_banner_shown_path: true,
      default_mode: 'opt-out',
      unknown_region_mode: 'opt-out',
      honor_gpc: true,
    });
    const pathWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [banner],
    });
    const optInWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [{
        ...banner,
        default_mode: 'opt-in',
      }],
    });
    const pathOffWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...createDefaultConfig(),
      banners: [{
        ...banner,
        log_banner_shown_path: false,
      }],
    });
    const body: Worker_IndexTest_JsonBody = {
      event: 'banner_shown',
      banner_id: 'main-site',
      policy_version: banner['policy_version'],
      page_path: '/pricing/',
    };

    const gpcRes: Worker_IndexTest_Response = await pathWorker.fetch(usVisitor(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: {
        'Origin': 'https://example.com',
        'Sec-GPC': '1',
      },
      body: JSON.stringify({
        ...body,
        consent_id: '11111111-1111-4111-8111-111111111111',
      }),
    })), env);

    expect(await gpcRes.json()).toEqual({
      ok: true,
      logged: false,
    });

    const optInRes: Worker_IndexTest_Response = await optInWorker.fetch(usVisitor(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: JSON.stringify({
        ...body,
        consent_id: '22222222-2222-4222-8222-222222222222',
      }),
    })), env);

    expect(await optInRes.json()).toEqual({
      ok: true,
      logged: false,
    });

    const unknownRes: Worker_IndexTest_Response = await pathWorker.fetch(new Request('https://consent.example.com/v1/banner-shown', {
      method: 'POST',
      headers: { Origin: 'https://example.com' },
      body: JSON.stringify({
        ...body,
        consent_id: '33333333-3333-4333-8333-333333333333',
      }),
    }), env);

    expect(await unknownRes.json()).toEqual({
      ok: true,
      logged: true,
    });

    const withPath: Worker_IndexTest_JsonBody = await (await pathWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown?include=events', {
      headers: { Authorization: 'Bearer secret-admin-token' },
    }), env)).json();

    expect(withPath['events']).toEqual([expect.objectContaining({ page_path: '/pricing/' })]);

    const withoutPath: Worker_IndexTest_JsonBody = await (await pathOffWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown?include=events', {
      headers: { Authorization: 'Bearer secret-admin-token' },
    }), env)).json();

    expect(withoutPath['events']).toEqual([expect.objectContaining({ page_path: '' })]);

    return;
  });

  it('drops banner views older than banner_shown_retention_days from the report, separate from log_retention_days', async () => {
    const defaults: Worker_IndexTest_Config = createDefaultConfig();
    const shownWorker: Worker_IndexTest_WorkerHandler = createWorker({
      ...defaults,
      settings: {
        ...defaults['settings'],
        log_retention_days: 365,
        banner_shown_retention_days: 30,
      },
      banners: [createDefaultBanner({
        id: 'main-site',
        allowed_origins: ['https://example.com'],
        log_banner_shown: true,
        default_mode: 'opt-out',
      })],
    });
    const env: Worker_IndexTest_Env = {
      CONSENT_LOGS: createMockKv() as Worker_IndexTest_KvNamespace,
      ADMIN_TOKEN: 'secret-admin-token',
    };

    vi.useFakeTimers({ toFake: ['Date'] });

    try {
      for (const view of [
        {
          at: '2026-10-01T12:00:00.000Z',
          consentId: '11111111-1111-4111-8111-111111111111',
        },
        {
          at: '2026-12-20T12:00:00.000Z',
          consentId: '22222222-2222-4222-8222-222222222222',
        },
      ]) {
        vi.setSystemTime(new Date(view['at']));

        await shownWorker.fetch(usVisitor(new Request('https://consent.example.com/v1/banner-shown', {
          method: 'POST',
          headers: { Origin: 'https://example.com' },
          body: JSON.stringify({
            event: 'banner_shown',
            banner_id: 'main-site',
            consent_id: view['consentId'],
            policy_version: '2026-12-12',
          }),
        })), env);
      }

      const report: Worker_IndexTest_JsonBody = await (await shownWorker.fetch(new Request('https://consent.example.com/v1/admin/banner-shown', {
        headers: { Authorization: 'Bearer secret-admin-token' },
      }), env)).json();

      expect(report['total']).toBe(1);
    } finally {
      vi.useRealTimers();
    }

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
