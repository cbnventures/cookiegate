import { runInNewContext } from 'node:vm';

import {
  describe,
  expect,
  it,
} from 'vitest';

import { renderBannerScript } from './banner-script.js';

import type { Worker_BannerScriptTest_Script } from '../types/worker/banner-script.test.d.ts';

describe('CookieGate banner script', () => {
  it.each([
    'auto-on',
    'auto-toggle',
    'auto-header',
    'auto-refused',
    'auto-unknown',
    'auto-mode',
    'auto-region',
    'auto-invalid',
    'auto-ignored',
    'log-fresh',
    'log-returning',
    'log-stale',
    'log-off',
    'log-ignored',
    'dismiss',
    'mandatory',
    'mask',
    'stored',
    'gpc',
    'network',
    'date',
    'unknown',
    'opt-in',
    'always',
  ])('applies effective choices and navigation rules for %s', async (scenario) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const forced = scenario==='mandatory';
        const gpc = ['gpc','log-fresh','log-returning'].includes(scenario);
        const failure = scenario==='network' || scenario==='date';
        const stored = scenario!=='log-fresh' && (scenario.startsWith('log-') || scenario==='stored' || gpc || failure);
        const tree = () => {
          const node = {
            childNodes: [],
            get firstChild() { return this.childNodes[0]; },
            appendChild(n) { this.childNodes.push(n); },
            removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n),1); },
            setAttribute(k,v) { this[k]=v; },
            addEventListener(k,v) { this[k]=v; },
            focus() { this.focused=true; },
            attachShadow() { return shadow; },
            showModal() { this.modal=true; },
            close() {},
          };
          return node;
        };
        const shadow = tree();
        const nodes = node => [node, ...node.childNodes.flatMap(nodes)];
        const action = key => nodes(shadow).find(n => n['data-cg-action']===key);
        const config = {
          id:'test', policy_version:'1', banner:{}, tags:[{key:'google_analytics'}],
          honor_gpc:scenario!=='log-ignored', requires_opt_in:false, country:'US', region:'NY', show_location:true,
          reject_all:'as-required', dismissible:!forced
        };
        if (scenario==='unknown') config.country='XX';
        if (scenario==='opt-in') config.requires_opt_in=true;
        if (scenario==='always') config.reject_all='always';
        if (scenario==='mask') config.mask=true;
        const changes = [], events = {}, requests = [];
        const location = new URL('https://site.test/private?secret#secret');
        const history = {
          pushState(a,b,url) { location.href=new URL(url,location).href; },
          replaceState(a,b,url) { location.href=new URL(url,location).href; }
        };
        const navigator = {globalPrivacyControl:gpc || scenario==='log-ignored'};
        const window = {
          location, history, addEventListener(k,v) { events[k]=v; },
          CookieGateOptions:{
            disabledUrls:['/private','https://site.test/docs?hidden','#blocked'],
            policy:{markdown:'---\nsecret: true\n---\n# Heading\n<script>bad()</script> [bad](javascript:bad) [safe](https://site.test/)',lastUpdated:scenario==='date'?'2025-02-29':'2024-02-29'},
            onChange:s => changes.push(s)
          }
        };
        const document = {
          currentScript:{getAttribute:k => k==='data-banner-id'?'test':null},
          createElement:tag => Object.assign(tree(),{tag}),
          createTextNode:textContent => Object.assign(tree(),{textContent}),
          body:tree(), addEventListener(){},removeEventListener(){},
          querySelectorAll(){throw Error('legacy activation');}
        };
        let saved = stored ? JSON.stringify({consent_id:'abc',policy_version:'1',decided:true,choices:{google_analytics:true}}) : null;
        const localStorage = {getItem:()=>saved,setItem:(k,v)=>{saved=v;},removeItem:()=>{saved=null;}};
        if (scenario.startsWith('auto-')) {
          Object.assign(config, {
            default_mode:scenario==='auto-mode'?'opt-in':'opt-out',
            opt_out_default_on:scenario==='auto-invalid'?'true':true,
            country:scenario==='auto-unknown'?'ZZ':'US',
            requires_opt_in:scenario==='auto-region',
            gpc_detected:['auto-header','auto-ignored'].includes(scenario),
            honor_gpc:scenario!=='auto-ignored'
          });
          if (scenario==='auto-refused') saved=JSON.stringify({consent_id:'abc',policy_version:'1',decided:true,choices:{google_analytics:false}});
        }
        const fetch = async (url,opts) => {
          requests.push([url,opts]);
          return {ok:scenario!=='network',json:async()=>config};
        };
        ${script}
        const api = window.CookieGate;
        expect(api.getConsent().google_analytics).toBeFalsy();
        await new Promise(resolve=>setTimeout(resolve,0));
        expect(changes).toHaveLength(2);
        expect(changes[0].status).toBe('pending');
        expect(changes.at(-1).status).toBe(failure?'error':'ready');
        if (failure) {
          expect(api.hasConsent('google_analytics')).toBe(false);
          expect(api.getState().choices.google_analytics).toBeFalsy();
          return;
        }
        if (scenario.startsWith('auto-')) {
          let active=0;
          api.onConsent('google_analytics',()=>{active++;return ()=>{active--;}});
          expect(active).toBe(0);
          history.pushState(null,'','/public');
          const enabled=['auto-on','auto-ignored','auto-toggle'].includes(scenario);
          expect(api.hasConsent('google_analytics')).toBe(enabled);
          expect(active).toBe(Number(enabled));
          if (enabled) {
            expect(saved).toBeNull();
            expect(requests).toHaveLength(1);
            expect(api.getState().decided).toBe(false);
            history.pushState(null,'','/private');
            expect(active).toBe(0);
            history.pushState(null,'','/public');
            expect(active).toBe(1);
            if (scenario==='auto-toggle') {
              api.openPreferences();
              const toggle=nodes(shadow).find(n=>n.tag==='input');
              expect(toggle.checked).toBe(true);
              toggle.checked=false;
              toggle.change.call(toggle);
              expect(active).toBe(0);
              expect(saved).toBeNull();
              action('save').click();
            } else action('reject-all').click();
            expect(active).toBe(0);
            expect(JSON.parse(saved).choices.google_analytics).toBe(false);
            events.pageshow({persisted:true});
            expect(active).toBe(0);
          }
          return;
        }
        if (scenario.startsWith('log-')) {
          history.pushState(null,'','/docs');
          const posts = () => requests.filter(([,opts])=>opts.method==='POST').map(([,opts])=>JSON.parse(opts.body));
          const initial = posts();
          if (scenario==='log-fresh') {
            expect(initial).toMatchObject([{method:'default', reason:'gpc', choices:{google_analytics:false}}]);
          } else expect(initial).toEqual([]);
          api.openPreferences();
          const accept = action('accept-all');
          const save = action('save');
          const before = saved;
          const stale = scenario==='log-stale';
          const denied = gpc || stale;
          if (stale) navigator.globalPrivacyControl = true;
          const toggle = nodes(shadow).find(n=>n.tag==='input');
          toggle.checked = true;
          // Invoke even disabled handlers to exercise stale DOM references.
          accept.click();
          if (!denied) api.openPreferences();
          (denied ? save : action('save')).click();
          if (denied) {
            expect(posts()).toEqual(initial);
            expect(saved).toBe(before);
            expect(api.hasConsent('google_analytics')).toBe(false);
            expect(action('accept-all').disabled).toBe(true);
            expect(action('save').disabled).toBe(true);
            action('reject-all').click();
            expect(posts().slice(initial.length)).toMatchObject([{method:'reject-all',choices:{google_analytics:false}}]);
          } else {
            expect(!!accept.disabled).toBe(false);
            expect(!!save.disabled).toBe(false);
            expect(posts()).toMatchObject([
              {method:'accept-all',choices:{google_analytics:true}},
              {method:'custom',choices:{google_analytics:true}}
            ]);
          }
          return;
        }
        if (!stored) {
          expect(!!action('dismiss')).toBe(!forced);
          expect(nodes(shadow).some(n=>n.modal)).toBe(forced || scenario==='mask');
          if (forced) {
            let cancelled=false;
            nodes(shadow).find(n=>n.modal).cancel({preventDefault(){cancelled=true;}});
            expect(cancelled).toBe(true);
          }
          expect(nodes(shadow).some(n=>n.textContent?.includes('US-NY'))).toBe(scenario!=='unknown');
          expect(!!action('reject-all')).toBe(['opt-in','unknown','always'].includes(scenario));
          if (!forced) {
            action('dismiss').click();
            expect(JSON.parse(saved)?.decided).toBeFalsy();
            api.openPreferences();
          } else action('preferences').click();
          expect(action('reject-all')).toBeDefined();
          expect(nodes(shadow).find(n=>n.tag==='input').disabled).toBe(true);
          action('open-policy').click();
          expect(nodes(shadow).some(n=>n.tag==='script'||n.textContent?.includes('secret:'))).toBe(false);
          expect(nodes(shadow).filter(n=>n.tag==='a').map(n=>n.href)).toEqual(['https://site.test/']);
          expect(nodes(shadow).some(n=>n.textContent?.includes('2024-02-29'))).toBe(true);
          expect(nodes(shadow).find(n=>n.class==='cg-modal-backdrop')['aria-label']).toBe('Privacy Policy');
          expect(nodes(shadow).find(n=>n.class==='cg-modal').role).toBeUndefined();
          expect(nodes(shadow).find(n=>n.class==='cg-modal')['aria-modal']).toBeUndefined();
          expect(nodes(shadow).find(n=>n.class==='cg-modal-header').childNodes.map(n=>n.tag)).toEqual(['h2','button']);
          expect(nodes(shadow).some(n=>n.tag==='h3' && n.childNodes.some(c=>c.textContent==='Heading'))).toBe(true);
          expect(nodes(shadow).find(n=>n.textContent==='Close').focused).toBe(true);
          nodes(shadow).find(n=>n.textContent==='Close').click();
          const cardNode = nodes(shadow).find(n=>n.class==='cg-card');
          expect(cardNode.role).toBe(forced || scenario==='mask' ? undefined : 'dialog');
          expect(cardNode['aria-modal']).toBe(forced || scenario==='mask' ? undefined : 'false');
          action('preferences').click();
          expect(action('preferences').focused).toBe(true);
          action('accept-all').click();
        }
        expect(api.hasConsent('google_analytics')).toBe(false);
        expect(JSON.parse(saved).choices.google_analytics).toBe(true);
        history.pushState(null,'','/docs');
        expect(changes.at(-1).choices.google_analytics).toBe(!gpc);
        let late;
        const off=api.subscribe(s=>{late=s;});
        expect(late.choices.google_analytics).toBe(!gpc);
        history.replaceState(null,'','/docs?hidden#x');
        expect(late.choices.google_analytics).toBe(false);
        location.href='https://site.test/docs#blocked';
        events.hashchange();
        expect(api.getConsent().google_analytics).toBe(false);
        location.href='https://site.test//private//';
        events.popstate();
        expect(api.getConsent().google_analytics).toBe(false);
        location.href='https://site.test/docs';
        events.popstate();
        expect(api.getConsent().google_analytics).toBe(!gpc);
        off();
        api.openPreferences();
        action('reject-all').click();
        expect(changes.at(-1).choices.google_analytics).toBe(false);
        expect(late.choices.google_analytics).toBe(!gpc);
        api.resetConsent();
        expect(api.hasConsent('google_analytics')).toBe(false);
        expect(JSON.stringify(requests)).not.toContain('secret');
        expect(requests.every(([,opts])=>opts.referrerPolicy==='no-referrer')).toBe(true);
      })()
    `, {
      URL,
      setTimeout,
      expect,
      scenario,
    });

    return;
  });

  it.each([
    'honored GPC',
    'removed advertising',
    'no GPC',
    'ignored GPC',
  ])('filters returning Accept all before callbacks or tag insertion with %s', async (scenario) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const signal = scenario === 'honored GPC' || scenario === 'ignored GPC';
        const removed = scenario === 'removed advertising';
        const enabled = scenario !== 'honored GPC';
        const expected = !enabled ? [] : removed ? ['google_analytics'] : ['google_analytics', 'meta_pixel'];
        const keys = ['google_analytics', 'meta_pixel'];
        const saved = JSON.stringify({
          consent_id: '82b7286a-04fc-45e2-9e0d-56e09391f4f1',
          policy_version: '1', decided: true, choices: { google_analytics: true, meta_pixel: true }
        });
        for (const legacy of [true, false]) {
          const callbacks = [], executions = [], insertions = [], updates = [], late = [];
          const navigator = {globalPrivacyControl: signal};
          const window = {
            location: new URL('https://site.test/docs'),
            addEventListener() {},
            CookieGateOptions: legacy ? {legacyScripts: true} : {onChange: state => updates.push(state)}
          };
          const tags = keys.map(key => ({
            'data-cookiegate-tag': key,
            getAttribute(name) { return this[name]; },
            setAttribute(name, value) { this[name] = value; },
            textContent: 'executions.push(' + JSON.stringify(key) + ')',
            parentNode: {
              replaceChild(script) {
                insertions.push(key);
                runInNewContext(script.textContent, {executions});
              }
            }
          }));
          const document = {
            currentScript: {getAttribute: key => key === 'data-banner-id' ? 'test' : null},
            querySelectorAll: () => tags,
            createElement: tag => ({tag, setAttribute() {}, attachShadow: () => ({})}),
            body: {appendChild() {}}
          };
          const localStorage = {getItem: () => saved};
          const fetch = async () => ({
            ok: true,
            json: async () => ({
              id: 'test', policy_version: '1', banner: {}, requires_opt_in: true,
              honor_gpc: scenario !== 'ignored GPC',
              tags: (removed ? ['google_analytics'] : keys).map(key => ({key}))
            })
          });
          ${script}
          const api = window.CookieGate;
          keys.forEach(key => api.onConsent(key, () => callbacks.push(key)));
          expect(callbacks).toEqual([]);
          expect(insertions).toEqual([]);
          await new Promise(resolve => setTimeout(resolve, 0));
          const choices = api.getConsent();
          expect(callbacks).toEqual(expected);
          expect(insertions).toEqual(legacy ? expected : []);
          expect(executions).toEqual(legacy ? expected : []);
          api.subscribe(state => late.push(state));
          expect(api.getState().status).toBe('ready');
          expect(api.getState().gpc).toBe(!enabled);
          expect(choices).toEqual(removed ? {google_analytics: true} : {google_analytics: enabled, meta_pixel: enabled});
          expect(late.map(s => s.choices)).toEqual([choices]);
          if (!legacy) {
            expect(updates.map(s => s.status)).toEqual(['pending', 'ready']);
            expect(updates.map(s => s.choices)).toEqual([{}, choices]);
          }
          for (const key of keys) {
            expect(api.hasConsent(key)).toBe(expected.includes(key));
            expect(api.getState().choices[key] === true).toBe(expected.includes(key));
          }
          api.refresh();
          expect(callbacks).toEqual(expected);
          expect(executions).toEqual(legacy ? expected : []);
        }
      })()
    `, {
      URL,
      setTimeout,
      runInNewContext,
      expect,
      scenario,
    });

    return;
  });

  it('supports data-banner-id, all 4 designs, equal-prominence buttons, dark mode, responsive layout, embedded policy modal, GPC, and CIPA gating', () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com/');

    expect(script).toContain('data-banner-id');

    expect(script).toContain('/v1/banners/');

    expect(script).toContain('cg-design-minimal-bar');

    expect(script).toContain('cg-design-floating-card');

    expect(script).toContain('cg-design-frosted-glass');

    expect(script).toContain('cg-design-docs-native');

    expect(script).toContain('backdrop-filter: blur(12px)');

    expect(script).toContain('prefers-color-scheme: dark');

    expect(script).toContain('cg-btn-equal');

    expect(script).toContain('globalPrivacyControl');

    expect(script).toContain('embedded_privacy_policy');

    expect(script).toContain('data-cookiegate-tag');

    expect(script).not.toContain('data-cookiegate-category');

    expect(script).toContain('window.CookieGate');

    expect(script).toContain('accept-all');

    expect(script).toContain('reject-all');

    expect(script).not.toContain('innerHTML = state.config');

    expect(script).toContain('.cg-btn.cg-btn-equal, .cg-btn-prefs, .cg-design-minimal-bar .cg-btn.cg-btn-equal, .cg-design-minimal-bar .cg-btn-prefs { flex: none; min-width: 0; }');

    expect(script).toContain('.cg-wrap.cg-pos-bottom-left, .cg-wrap.cg-pos-bottom-right { left: 0; right: 0; max-width: 100%; }');

    expect(script).toContain('max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px); overflow-y: auto;');

    expect(script).toContain('.cg-wrap.cg-design-minimal-bar { left: 0; right: 0; max-width: 100%; padding: 0; }');

    expect(script.indexOf('.cg-wrap.cg-design-minimal-bar')).toBeGreaterThan(script.indexOf('.cg-wrap.cg-pos-bottom-right'));

    expect(script).toContain('if (dataSrc) {');

    expect(script).toContain('if (!isSafeHttpsUrl(dataSrc)) {');

    expect(script).toContain('cg-btn-prefs');

    expect(script).toContain('aria-expanded');

    expect(script).toContain('.cg-wrap .cg-card { padding: 12px; }');

    expect(script).toContain('accent-color: var(--cg-focus)');

    expect(script).toContain('Escape');

    expect(script).toContain('.cg-design-minimal-bar .cg-main');

    expect(script).toContain('.cg-design-minimal-bar .cg-prefs');

    expect(script).toContain('max-width: 1120px');

    expect(script).toContain('.cg-toggle:disabled');

    expect(script).toContain('cg-tag-disabled');

    expect(script).toContain('display: flex; flex-direction: column;');

    expect(script).toContain('overflow: hidden;');

    expect(script).toContain('overflow-y: auto; flex: 1 1 auto;');

    expect(script).not.toContain('.cg-modal-body { white-space: pre-wrap;');

    expect(script).toContain('/^[A-Z0-9]{1,4}$/');

    expect(script).toContain('/^[a-z][a-z0-9_-]{0,63}$/');

    expect(script).toContain('item.key !== \'constructor\'');

    expect(script).toContain('item.key !== \'prototype\'');

    return;
  });

  it('supports host-synced light/dark mode, MutationObserver, matchMedia changes, and setTheme()', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          attributes: {},
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; this.attributes[k] = v; },
          getAttribute(k) { return this.attributes[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          attachShadow() { return shadow; },
          showModal() { this.modal = true; },
          close() {},
        });
        const shadow = makeNode();
        const nodes = node => [node, ...node.childNodes.flatMap(nodes)];
        const docEl = {
          attributes: { 'data-theme': 'dark' },
          getAttribute(k) { return this.attributes[k] ?? null; },
          setAttribute(k, v) { this.attributes[k] = v; },
          removeAttribute(k) { delete this.attributes[k]; },
        };
        let observerCb = null;
        let observerOpts = null;
        class MutationObserver {
          constructor(cb) { observerCb = cb; }
          observe(target, opts) { observerOpts = { target, opts }; }
          disconnect() {}
        }
        let mediaMatches = false;
        const mediaListeners = [];
        const window = {
          location: new URL('https://site.test/'),
          addEventListener() {},
          matchMedia(query) {
            return {
              media: query,
              get matches() { return mediaMatches; },
              addEventListener(type, fn) { if (type === 'change') mediaListeners.push(fn); },
              removeEventListener() {},
            };
          },
          CookieGateOptions: {},
        };
        const document = {
          documentElement: docEl,
          currentScript: { getAttribute: k => k === 'data-banner-id' ? 'test' : null },
          createElement: tag => Object.assign(makeNode(), { tag }),
          createTextNode: textContent => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
        const fetch = async () => ({
          ok: true,
          json: async () => ({
            id: 'test', policy_version: '1', banner: {}, tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Measures page views.' }],
            honor_gpc: false, requires_opt_in: true, country: 'US', region: 'CA', show_location: true,
            reject_all: 'always', dismissible: true, design: 'docs-native', position: 'bottom-right',
          }),
        });
        const navigator = {};
        ${script}
        await new Promise(resolve => setTimeout(resolve, 0));

        const host = document.body.childNodes[0];
        const wrap = () => nodes(shadow).find(n => n.part === 'root');

        // Priority 1: <html data-theme="dark"> overrides light matchMedia
        expect(host.getAttribute('data-cg-theme')).toBe('dark');
        expect(wrap().getAttribute('data-cg-theme')).toBe('dark');
        expect(wrap().class).toContain('cg-theme-dark');
        expect(observerOpts.target).toBe(docEl);
        expect(observerOpts.opts.attributeFilter).toEqual(['data-theme', 'class', 'data-color-mode', 'lang']);

        // Flip <html data-theme="light"> via MutationObserver
        docEl.setAttribute('data-theme', 'light');
        observerCb();
        expect(host.getAttribute('data-cg-theme')).toBe('light');
        expect(wrap().getAttribute('data-cg-theme')).toBe('light');
        expect(wrap().class).toContain('cg-theme-light');

        // Priority 2: <html class="dark"> when data-theme removed
        docEl.removeAttribute('data-theme');
        docEl.setAttribute('class', 'site-root dark');
        observerCb();
        expect(host.getAttribute('data-cg-theme')).toBe('dark');

        // Priority 2b: <html data-color-mode="light">
        docEl.removeAttribute('class');
        docEl.setAttribute('data-color-mode', 'light');
        observerCb();
        expect(host.getAttribute('data-cg-theme')).toBe('light');

        // Priority 3: fallback to matchMedia when no host attribute is set
        docEl.removeAttribute('data-color-mode');
        mediaMatches = true;
        mediaListeners.forEach(fn => fn({ matches: true }));
        expect(host.getAttribute('data-cg-theme')).toBe('dark');

        // Explicit setTheme overrides host and matchMedia
        window.CookieGate.setTheme('light');
        expect(host.getAttribute('data-cg-theme')).toBe('light');
        expect(wrap().class).toContain('cg-theme-light');

        window.CookieGate.setTheme('dark');
        expect(host.getAttribute('data-cg-theme')).toBe('dark');
        expect(wrap().class).toContain('cg-theme-dark');

        // Returning to auto follows matchMedia again
        mediaMatches = false;
        window.CookieGate.setTheme('auto');
        expect(host.getAttribute('data-cg-theme')).toBe('light');
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('supports site style injection (customCss, validated stylesheets, styleMode) and Shadow DOM ::part hooks', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const runScenario = async (styleMode) => {
          const makeNode = () => ({
            childNodes: [],
            attributes: {},
            get firstChild() { return this.childNodes[0]; },
            appendChild(n) { this.childNodes.push(n); },
            removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
            setAttribute(k, v) { this[k] = v; this.attributes[k] = v; },
            getAttribute(k) { return this.attributes[k] ?? null; },
            addEventListener(k, v) { this[k] = v; },
            focus() { this.focused = true; },
            attachShadow() { return shadow; },
            showModal() { this.modal = true; },
            close() {},
          });
          const shadow = makeNode();
          const nodes = node => [node, ...node.childNodes.flatMap(nodes)];
          const window = {
            location: new URL('http://site.test/page'),
            addEventListener() {},
            CookieGateOptions: {
              theme: 'dark',
              styleMode,
              customCss: '.cg-card { border-radius: 24px; }',
              stylesheets: [
                'https://cdn.example.com/banner.css',
                '/local/banner.css',
                'http://site.test/same-origin.css',
                'http://localhost:3000/dev.css',
                'http://127.0.0.1:4000/dev2.css',
                'javascript:alert(1)',
                'data:text/css,body{color:red}',
                'blob:https://site.test/abc',
                'http://evil.example.com/bad.css',
                '//evil.example.com/proto-rel.css',
                '/\\\\evil.example.com/backslash-rel.css',
                'https://user:pass@cdn.example.com/creds.css',
                '',
                'http://[::1',
              ],
              policy: {
                title: 'Privacy Policy',
                markdown: '# Overview\nWe respect privacy.',
                lastUpdated: '2026-12-12',
              },
            },
          };
          const document = {
            documentElement: { getAttribute: () => null },
            currentScript: { getAttribute: k => k === 'data-banner-id' ? 'test' : null },
            createElement: tag => Object.assign(makeNode(), { tag }),
            createTextNode: textContent => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener() {},
            removeEventListener() {},
            querySelectorAll() { return []; },
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => ({
              id: 'test', policy_version: '1', banner: {},
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Measures page views.' }],
              honor_gpc: false, requires_opt_in: true, country: 'US', region: 'CA', show_location: true,
              mask: true, reject_all: 'always', dismissible: true, design: 'docs-native', position: 'bottom-right',
            }),
          });
          const navigator = {};
          ${script}
          await new Promise(resolve => setTimeout(resolve, 0));

          window.CookieGate.openPreferences();
          nodes(shadow).find(n => n['data-cg-action'] === 'open-policy').click();

          const all = nodes(shadow);
          const links = all.filter(n => n.tag === 'link');
          const styles = all.filter(n => n.tag === 'style');
          const parts = new Set(all.flatMap(n => (n.part ? n.part.split(/\s+/) : [])));

          return { links, styles, parts };
        };

        const extended = await runScenario('extend');
        expect(extended.links.map(l => l.href)).toEqual([
          'https://cdn.example.com/banner.css',
          'http://site.test/local/banner.css',
          'http://site.test/same-origin.css',
          'http://localhost:3000/dev.css',
          'http://127.0.0.1:4000/dev2.css',
        ]);
        expect(extended.links.every(l => l.rel === 'stylesheet')).toBe(true);
        expect(extended.links.every(l => l.referrerpolicy === 'no-referrer')).toBe(true);
        expect(extended.styles).toHaveLength(2);
        expect(extended.styles[0].textContent).toContain('.cg-modal-header .cg-btn { width: auto; flex: 0 0 auto; }');
        expect(extended.styles[0].textContent).toContain('.cg-design-minimal-bar .cg-header { justify-content: flex-start; }');
        expect(extended.styles[0].textContent).toContain('.cg-design-docs-native');
        expect(extended.styles[0].textContent).toContain('--cg-accent');
        expect(extended.styles[0].textContent).toContain('--cg-mask-bg');
        expect(extended.styles[1].textContent).toBe('.cg-card { border-radius: 24px; }');

        for (const requiredPart of [
          'root', 'mask', 'card', 'header', 'title', 'description', 'location',
          'links', 'actions', 'button', 'button-accept', 'button-reject',
          'button-preferences', 'button-save', 'preferences', 'tag',
          'toggle', 'modal', 'modal-header', 'modal-body', 'modal-close',
        ]) {
          expect(extended.parts.has(requiredPart)).toBe(true);
        }

        const replaced = await runScenario('replace');
        expect(replaced.styles).toHaveLength(2);
        expect(replaced.styles[0].textContent).toContain('[hidden]');
        expect(replaced.styles[0].textContent).toContain('box-sizing: border-box');
        expect(replaced.styles[0].textContent).not.toContain('.cg-design-docs-native');
        expect(replaced.styles[1].textContent).toBe('.cg-card { border-radius: 24px; }');
        expect(replaced.links).toHaveLength(5);
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('supports multi-language resolution, host <html lang> sync, setLocale(), host translations, built-in UI chrome, and RTL mirroring', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          attributes: {},
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; this.attributes[k] = v; },
          getAttribute(k) { return this.attributes[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          attachShadow() { return shadow; },
          showModal() { this.modal = true; },
          close() {},
        });
        const shadow = makeNode();
        const nodes = node => [node, ...node.childNodes.flatMap(nodes)];
        const docEl = {
          attributes: { lang: 'fr-CA' },
          getAttribute(k) { return this.attributes[k] ?? null; },
          setAttribute(k, v) { this.attributes[k] = v; },
          removeAttribute(k) { delete this.attributes[k]; },
        };
        let observerCb = null;
        let observerOpts = null;
        class MutationObserver {
          constructor(cb) { observerCb = cb; }
          observe(target, opts) { observerOpts = { target, opts }; }
          disconnect() {}
        }
        const requests = [];
        const window = {
          location: new URL('https://site.test/'),
          addEventListener() {},
          CookieGateOptions: {
            translations: {
              'fr-CA': {
                banner: { title: 'Préférences Québec' },
                tags: { google_analytics: { label: 'Google Analytics CA' } },
              },
            },
          },
        };
        const document = {
          documentElement: docEl,
          currentScript: { getAttribute: k => k === 'data-banner-id' ? 'test' : null },
          createElement: tag => Object.assign(makeNode(), { tag }),
          createTextNode: textContent => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
        const fetch = async (url, opts) => {
          requests.push([url, opts]);
          return {
            ok: true,
            json: async () => ({
              id: 'test', policy_version: '1', default_locale: 'en',
              banner: { title: 'Your privacy choices', description: 'Base desc', accept_all_label: 'Accept all', reject_all_label: 'Reject all', preferences_label: 'Preferences', save_label: 'Save preferences' },
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Base stats' }],
              honor_gpc: false, requires_opt_in: true, country: 'CA', region: 'QC', show_location: true,
              reject_all: 'always', dismissible: true, design: 'docs-native', position: 'bottom-right',
              translations: {
                fr: {
                  banner: { title: 'Choix de confidentialité', accept_all_label: 'Tout accepter', reject_all_label: 'Tout refuser', preferences_label: 'Préférences', save_label: 'Enregistrer' },
                  tags: { google_analytics: { label: 'Google Analytics FR', description: 'Mesure anonyme' } },
                },
                ar: {
                  banner: { title: 'خيارات الخصوصية', accept_all_label: 'قبول الكل', reject_all_label: 'رفض الكل' },
                },
              },
            }),
          };
        };
        const navigator = { languages: ['de-DE', 'en'], language: 'de-DE' };
        ${script}
        await new Promise(resolve => setTimeout(resolve, 0));

        const wrap = () => nodes(shadow).find(n => n.part === 'root');
        const byPart = part => nodes(shadow).find(n => (n.part || '').split(/\s+/).includes(part));

        // 1. Host <html lang="fr-CA"> merges host fr-CA -> config fr -> built-in fr UI chrome
        expect(observerOpts.opts.attributeFilter).toContain('lang');
        expect(wrap().getAttribute('lang')).toBe('fr-ca');
        expect(wrap().getAttribute('dir')).toBe('ltr');
        expect(byPart('title').textContent).toBe('Préférences Québec');
        expect(byPart('button-accept').textContent).toBe('Tout accepter');
        expect(byPart('location').getAttribute('aria-label')).toBe('Emplacement: CA-QC');
        expect(nodes(shadow).some(n => n.textContent === 'Fermer' || n.textContent === 'Ignorer')).toBe(true);

        window.CookieGate.openPreferences();
        expect(nodes(shadow).some(n => n.textContent === 'Google Analytics CA')).toBe(true);
        expect(nodes(shadow).some(n => n.textContent === 'Mesure anonyme')).toBe(true);

        // Theme-only mutation on <html> must NOT recreate Shadow DOM or reset unsaved toggles
        const toggleBefore = nodes(shadow).find(n => n.tag === 'input');
        toggleBefore.checked = true;
        docEl.setAttribute('data-theme', 'dark');
        observerCb();
        const toggleAfter = nodes(shadow).find(n => n.tag === 'input');
        expect(toggleAfter).toBe(toggleBefore);
        expect(toggleAfter.checked).toBe(true);

        // 2. Host <html lang="ar"> via MutationObserver switches to RTL + Arabic copy
        docEl.setAttribute('lang', 'ar');
        observerCb();
        expect(wrap().getAttribute('lang')).toBe('ar');
        expect(wrap().getAttribute('dir')).toBe('rtl');
        expect(byPart('title').textContent).toBe('خيارات الخصوصية');
        expect(byPart('button-accept').textContent).toBe('قبول الكل');

        // 3. Explicit setLocale('he') sets RTL and falls back cleanly to base copy
        window.CookieGate.setLocale('he');
        expect(wrap().getAttribute('lang')).toBe('he');
        expect(wrap().getAttribute('dir')).toBe('rtl');
        expect(byPart('title').textContent).toBe('Your privacy choices');

        // 4. Returning to 'auto' with no <html lang> falls back to navigator.languages ('de-DE' -> built-in 'de' UI chrome)
        docEl.removeAttribute('lang');
        window.CookieGate.setLocale('auto');
        expect(wrap().getAttribute('lang')).toBe('de-de');
        expect(wrap().getAttribute('dir')).toBe('ltr');

        // 5. Consent POST payload stays strictly privacy-safe (no locale field sent to KV)
        byPart('button-accept').click();
        const post = requests.find(([, opts]) => opts && opts.method === 'POST');
        expect(post).toBeDefined();
        const body = JSON.parse(post[1].body);
        expect(body.locale).toBeUndefined();
        expect(Object.keys(body).sort()).toEqual(['banner_id', 'choices', 'consent_id', 'method', 'policy_version', 'reason', 'recorded_at']);
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  return;
});
