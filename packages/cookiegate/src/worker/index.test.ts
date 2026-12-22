import { runInNewContext } from 'node:vm';

import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  createDefaultBanner,
  createDefaultConfig,
} from '../lib/schema.js';
import { renderBannerScript } from './banner-script.js';
import handler, { createWorker } from './index.js';
import { policyMarkdownRendererSource } from './policy-markdown.js';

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
  Worker_IndexTest_ScriptBlocks,
  Worker_IndexTest_String,
  Worker_IndexTest_StringList,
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
