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
    'auto-unknown-opt-out',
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
    'stored',
    'gpc',
    'network',
    'date',
    'unknown',
    'opt-in',
    'always',
    'preferences-only',
    'reject-region',
    'reject-region-off',
    'reject-region-no-opt-in',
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
            getAttribute(k) { return this[k] ?? null; },
            addEventListener(k,v) { this[k]=v; },
            focus() { this.focused=true; shadow.activeElement=this; },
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
        if (scenario==='unknown') { config.country='XX'; config.requires_opt_in=true; }
        if (scenario==='opt-in') config.requires_opt_in=true;
        if (scenario==='always') config.reject_all='always';
        if (scenario==='preferences-only') { config.reject_all='preferences-only'; config.requires_opt_in=true; }
        if (scenario==='reject-region') { config.requires_opt_in=true; config.requires_reject_all=true; }
        if (scenario==='reject-region-off') { config.requires_opt_in=true; config.requires_reject_all=false; }
        if (scenario==='reject-region-no-opt-in') config.requires_reject_all=true;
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
        let saved = stored ? JSON.stringify({consent_id:'abc',policy_version:'1',decided:true,decided_at:new Date().toISOString(),choices:{google_analytics:true}}) : null;
        const localStorage = {getItem:()=>saved,setItem:(k,v)=>{saved=v;},removeItem:()=>{saved=null;}};
        if (scenario.startsWith('auto-')) {
          Object.assign(config, {
            default_mode:scenario==='auto-mode'?'opt-in':'opt-out',
            unknown_region_mode:scenario==='auto-unknown-opt-out'?'opt-out':'opt-in',
            opt_out_default_on:scenario==='auto-invalid'?'true':true,
            country:['auto-unknown','auto-unknown-opt-out'].includes(scenario)?'ZZ':'US',
            requires_opt_in:scenario==='auto-region',
            gpc_detected:['auto-header','auto-ignored'].includes(scenario),
            honor_gpc:scenario!=='auto-ignored'
          });
          if (scenario==='auto-refused') saved=JSON.stringify({consent_id:'abc',policy_version:'1',decided:true,decided_at:new Date().toISOString(),choices:{google_analytics:false}});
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
          const enabled=['auto-on','auto-ignored','auto-toggle','auto-unknown-opt-out'].includes(scenario);
          expect(api.hasConsent('google_analytics')).toBe(enabled);
          expect(active).toBe(Number(enabled));
          if (enabled) {
            expect(saved).toBeNull();
            expect(requests).toHaveLength(1);
            expect(api.getState().decided).toBe(false);
            // reject_all: 'as-required' must NOT force Reject all onto the main bar solely because defaultOn is true.
            expect(action('reject-all')).toBeUndefined();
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
            } else {
              api.openPreferences();
              action('reject-all').click();
            }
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
          expect(nodes(shadow).some(n=>n.modal)).toBe(forced);
          if (forced) {
            let cancelled=false;
            nodes(shadow).find(n=>n.modal).cancel({preventDefault(){cancelled=true;}});
            expect(cancelled).toBe(true);
          }
          expect(nodes(shadow).some(n=>n.textContent?.includes('US-NY'))).toBe(scenario!=='unknown');
          expect(!!action('reject-all')).toBe(['opt-in','unknown','always','reject-region'].includes(scenario));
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
          expect(cardNode.role).toBe(forced ? undefined : 'dialog');
          expect(cardNode['aria-modal']).toBe(forced ? undefined : 'false');
          action('preferences').focus();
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
          policy_version: '1', decided: true, decided_at: new Date().toISOString(), choices: { google_analytics: true, meta_pixel: true }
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

  it.each([
    [
      'fresh within the 365-day limit',
      10,
      365,
      true,
    ],
    [
      'older than the 365-day limit',
      400,
      365,
      false,
    ],
    [
      'older than a custom 30-day limit',
      40,
      30,
      false,
    ],
    [
      'within a custom 30-day limit',
      20,
      30,
      true,
    ],
    [
      'older than 365 days with no limit in config',
      400,
      undefined,
      false,
    ],
    [
      'within 365 days with no limit in config',
      100,
      undefined,
      true,
    ],
    [
      'saved without a timestamp',
      null,
      365,
      false,
    ],
    [
      'saved with an invalid timestamp',
      'invalid',
      365,
      false,
    ],
    [
      'saved with a future timestamp',
      -5,
      365,
      false,
    ],
    [
      'within 365 days when the limit in config is 0',
      100,
      0,
      true,
    ],
    [
      'older than 365 days when the limit in config is 0',
      400,
      0,
      false,
    ],
    [
      'within 365 days when the limit in config is a string',
      100,
      '30',
      true,
    ],
    [
      'a rejection within the limit in an opt-out default-on region',
      10,
      365,
      true,
    ],
    [
      'a rejection older than the limit in an opt-out default-on region',
      400,
      365,
      false,
    ],
  ])('keeps or re-asks a saved decision that is %s', async (label, ageDays, maxAgeDays, kept) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const tree = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n),1); },
          setAttribute(k,v) { this[k]=v; },
          addEventListener(k,v) { this[k]=v; },
          focus() {},
          attachShadow() { return shadow; },
          showModal() {},
          close() {},
        });
        const shadow = tree();
        const nodes = node => [node, ...node.childNodes.flatMap(nodes)];
        const action = key => nodes(shadow).find(n => n['data-cg-action']===key);
        const decidedAt = ageDays === null ? undefined : ageDays === 'invalid' ? 'invalid' : new Date(Date.now() - ageDays * 86400000).toISOString();
        const optOutRegion = label.includes('opt-out default-on region');
        let saved = JSON.stringify({consent_id:'abc',policy_version:'1',decided:true,decided_at:decidedAt,choices:{google_analytics:!optOutRegion}});
        let removed = false;
        const localStorage = {getItem:()=>saved,setItem:(k,v)=>{saved=v;},removeItem:()=>{saved=null;removed=true;}};
        const config = {
          id:'test', policy_version:'1', banner:{}, tags:[{key:'google_analytics'}],
          honor_gpc:true, requires_opt_in:true, country:'DE', region:'BE', reject_all:'always', dismissible:true
        };
        if (maxAgeDays !== undefined) config.consent_max_age_days = maxAgeDays;
        if (optOutRegion) {
          Object.assign(config, {
            default_mode:'opt-out', opt_out_default_on:true, unknown_region_mode:'opt-in',
            requires_opt_in:false, country:'US', region:'NY', gpc_detected:false
          });
        }
        const location = new URL('https://site.test/');
        const history = {pushState(){}, replaceState(){}};
        const navigator = {globalPrivacyControl:false};
        const window = {location, history, addEventListener(){}, CookieGateOptions:{}};
        const document = {
          currentScript:{getAttribute:k => k==='data-banner-id'?'test':null},
          createElement:tag => Object.assign(tree(),{tag}),
          createTextNode:textContent => Object.assign(tree(),{textContent}),
          body:tree(), addEventListener(){}, removeEventListener(){},
        };
        const fetch = async () => ({ok:true,json:async()=>config});
        ${script}
        const api = window.CookieGate;
        await new Promise(resolve=>setTimeout(resolve,0));
        expect(api.getState().status).toBe('ready');
        expect(api.getState().decided).toBe(kept);
        expect(api.hasConsent('google_analytics')).toBe(optOutRegion ? !kept : kept);
        expect(!!action('accept-all')).toBe(!kept);
        expect(removed).toBe(!kept);
        if (kept) expect(JSON.parse(saved).consent_id).toBe('abc');
        else expect(saved === null ? null : JSON.parse(saved).consent_id).not.toBe('abc');
        const before = Date.now();
        api.openPreferences();
        action('accept-all').click();
        const stored = JSON.parse(saved);
        expect(stored.decided).toBe(true);
        expect(typeof stored.decided_at).toBe('string');
        expect(Date.parse(stored.decided_at)).toBeGreaterThanOrEqual(before - 1000);
        expect(Date.parse(stored.decided_at)).toBeLessThanOrEqual(Date.now());
        expect(api.hasConsent('google_analytics')).toBe(true);
      })()
    `, {
      URL,
      Date,
      setTimeout,
      expect,
      label,
      ageDays,
      maxAgeDays,
      kept,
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

  it('supports opt-in centered-screen modal position for dismissible and blocking banners without changing defaults', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    expect(script).toContain('.cg-wrap.cg-pos-center { top: 0; right: 0; bottom: 0; left: 0; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; place-items: safe center; padding: 16px; max-width: 100%; overflow-y: auto; overscroll-behavior: contain; background: var(--cg-mask-bg, var(--_cg-mask-bg)); }');

    expect(script).toContain('.cg-mask .cg-wrap.cg-pos-center { background: transparent; }');

    expect(script).toContain('.cg-wrap.cg-pos-center .cg-card { min-width: 0; width: min(100%, var(--cg-center-max-width, 576px)); max-width: var(--cg-center-max-width, 576px); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); }');

    expect(script).toContain('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-main { display: block; }');

    expect(script).toContain('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-header { justify-content: space-between; }');

    expect(script).toContain('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-desc, .cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-meta { margin-bottom: 10px; }');

    expect(script).toContain('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-links { margin-bottom: 14px; }');

    expect(script).toContain('.cg-wrap.cg-pos-center { padding: 12px; }');

    expect(script).toContain('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-card { padding: 12px; }');

    expect(script).toContain('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-btn.cg-btn-equal, .cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-btn-prefs { flex: none; min-width: 0; }');

    expect(script.indexOf('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-card { padding: 12px; }')).toBeGreaterThan(script.indexOf('@media (max-width: 640px)'));

    expect(script.indexOf('.cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-btn.cg-btn-equal, .cg-wrap.cg-pos-center.cg-design-minimal-bar .cg-btn-prefs { flex: none; min-width: 0; }')).toBeGreaterThan(script.indexOf('@media (max-width: 640px)'));

    await runInNewContext(String.raw`
      (async function () {
        const runScenario = async (serverOverrides = {}, hostOptions = {}) => {
          const makeNode = () => ({
            childNodes: [],
            attrs: {},
            listeners: {},
            get firstChild() { return this.childNodes[0]; },
            appendChild(n) { this.childNodes.push(n); },
            removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
            setAttribute(k, v) { this.attrs[k] = v; this[k] = v; },
            getAttribute(k) { return this.attrs[k] ?? null; },
            addEventListener(k, v) { this[k] = v; this.listeners[k] = v; },
            focus() { this.focused = true; },
            attachShadow() { return shadow; },
            showModal() { this.modal = true; },
            close() { this.modal = false; },
          });
          const shadow = makeNode();
          const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
          const docListeners = { keydown: new Set() };
          const window = {
            location: new URL('https://site.test/'),
            addEventListener() {},
            matchMedia: () => ({ matches: false, addEventListener() {} }),
            CookieGateOptions: hostOptions,
          };
          const document = {
            documentElement: { getAttribute() { return null; } },
            currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
            createElement: (tag) => Object.assign(makeNode(), { tag }),
            createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener(type, fn) {
              if (!docListeners[type]) docListeners[type] = new Set();
              docListeners[type].add(fn);
            },
            removeEventListener(type, fn) {
              if (docListeners[type]) docListeners[type].delete(fn);
            },
            querySelectorAll() { return []; },
          };
          const dispatchDocKeydown = (key) => {
            for (const fn of [...docListeners.keydown]) {
              fn({ key, preventDefault() {} });
            }
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => ({
              id: 'test',
              policy_version: '1',
              banner: {},
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
              honor_gpc: false,
              requires_opt_in: true,
              country: 'US',
              region: 'CA',
              show_location: false,
              reject_all: 'always',
              dismissible: true,
              design: 'docs-native',
              ...serverOverrides,
            }),
          });
          const navigator = {};
          ${script}
          await new Promise((resolve) => setTimeout(resolve, 0));
          return {
            host: document.body.childNodes[0],
            shadow,
            nodes: () => nodes(shadow),
            docKeydownCount: () => docListeners.keydown.size,
            dispatchDocKeydown,
            api: window.CookieGate,
          };
        };

        // 1. Omitting position preserves the neutral bottom-right default.
        const defaultRun = await runScenario();
        expect(defaultRun.host.getAttribute('data-cg-position')).toBe('bottom-right');
        expect(defaultRun.nodes().find((n) => n.part === 'root').class).toContain('cg-pos-bottom-right');
        expect(defaultRun.docKeydownCount()).toBe(0);

        // 2. Dismissible centered modal: document-level Escape on initial load dismisses and cleans up listener.
        const initialEsc = await runScenario({ position: 'center', dismissible: true });
        expect(initialEsc.host.getAttribute('data-cg-position')).toBe('center');
        expect(initialEsc.nodes().some((n) => n.modal)).toBe(false);
        expect(initialEsc.docKeydownCount()).toBe(1);
        initialEsc.dispatchDocKeydown('Escape');
        expect(initialEsc.nodes().find((n) => n.part === 'root')).toBeUndefined();
        expect(initialEsc.docKeydownCount()).toBe(0);

        // Re-rendering (openPreferences multiple times) does not leak duplicate document listeners.
        initialEsc.api.openPreferences();
        expect(initialEsc.docKeydownCount()).toBe(1);
        initialEsc.api.openPreferences();
        expect(initialEsc.docKeydownCount()).toBe(1);
        initialEsc.dispatchDocKeydown('Escape');
        expect(initialEsc.nodes().find((n) => n.part === 'root')).toBeUndefined();
        expect(initialEsc.docKeydownCount()).toBe(0);

        // 3. Dismissible centered modal: backdrop click dismisses, card click does not, and Escape with policy modal open closes only policy modal.
        const dismissibleCenter = await runScenario({
          position: 'center',
          dismissible: true,
          embedded_privacy_policy: {
            title: 'Privacy Policy',
            body: 'Policy text.',
            last_updated: '2026-12-12',
          },
        });
        const wrapEl = dismissibleCenter.nodes().find((n) => n.part === 'root');
        const cardEl = dismissibleCenter.nodes().find((n) => n.part === 'card');
        expect(wrapEl.class).toContain('cg-pos-center');

        // Click inside the card should NOT dismiss.
        if (typeof wrapEl.listeners.click === 'function') {
          wrapEl.listeners.click({ target: cardEl });
        }
        expect(dismissibleCenter.nodes().find((n) => n.part === 'root')).toBeDefined();

        // Open inline privacy policy modal; document-level Escape must NOT dismiss the underlying banner, while policy dialog cancel closes only the policy modal.
        const policyBtn = dismissibleCenter.nodes().find((n) => n['data-cg-action'] === 'open-policy');
        expect(policyBtn).toBeDefined();
        policyBtn.click();
        const policyDialog = dismissibleCenter.nodes().find((n) => n.class === 'cg-modal-backdrop');
        expect(policyDialog).toBeDefined();
        expect(policyDialog.modal).toBe(true);
        dismissibleCenter.dispatchDocKeydown('Escape');
        expect(dismissibleCenter.nodes().find((n) => n.part === 'root')).toBeDefined();
        expect(dismissibleCenter.nodes().find((n) => n.class === 'cg-modal-backdrop')).toBeDefined();
        policyDialog.listeners.cancel({ preventDefault() {} });
        expect(dismissibleCenter.nodes().find((n) => n.class === 'cg-modal-backdrop')).toBeUndefined();
        expect(dismissibleCenter.nodes().find((n) => n.part === 'root')).toBeDefined();

        // Click directly on the dimmed wrap backdrop SHOULD dismiss and remove the document listener.
        expect(typeof wrapEl.listeners.click).toBe('function');
        wrapEl.listeners.click({ target: wrapEl });
        expect(dismissibleCenter.nodes().find((n) => n.part === 'root')).toBeUndefined();
        expect(dismissibleCenter.docKeydownCount()).toBe(0);

        // 4. Blocking (dismissible: false) centered modal uses <dialog class="cg-mask">, attaches no document keydown listener, and ignores backdrop click & Escape.
        const blockingCenter = await runScenario({ position: 'center', dismissible: false });
        expect(blockingCenter.host.getAttribute('data-cg-position')).toBe('center');
        expect(blockingCenter.docKeydownCount()).toBe(0);
        const maskDialog = blockingCenter.nodes().find((n) => n.part === 'mask');
        expect(maskDialog).toBeDefined();
        expect(maskDialog.modal).toBe(true);
        const blockingWrap = blockingCenter.nodes().find((n) => n.part === 'root');
        expect(blockingWrap.class).toContain('cg-pos-center');
        if (typeof blockingWrap.listeners.click === 'function') {
          blockingWrap.listeners.click({ target: blockingWrap });
        }
        blockingCenter.dispatchDocKeydown('Escape');
        expect(blockingCenter.nodes().find((n) => n.part === 'root')).toBeDefined();
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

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
              reject_all: 'always', dismissible: false, design: 'docs-native', position: 'bottom-right',
            }),
          });
          const navigator = {};
          ${script}
          await new Promise(resolve => setTimeout(resolve, 0));

          window.CookieGate.openPreferences();
          const linkParts = nodes(shadow).filter(n => n.class === 'cg-link').map(n => n.part);
          const versionPart = nodes(shadow).find(n => n.class === 'cg-meta').part;
          nodes(shadow).find(n => n['data-cg-action'] === 'open-policy').click();
          const modalTitlePart = nodes(shadow).find(n => n.tag === 'h2' && (n.part || '').split(/\s+/).includes('modal-title'));

          const all = nodes(shadow);
          const links = all.filter(n => n.tag === 'link');
          const styles = all.filter(n => n.tag === 'style');
          const parts = new Set(all.flatMap(n => (n.part ? n.part.split(/\s+/) : [])));

          return { links, styles, parts, linkParts, versionPart, modalTitlePart };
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
          'modal-title', 'policy-version', 'link', 'link-policy',
        ]) {
          expect(extended.parts.has(requiredPart)).toBe(true);
        }

        expect(extended.linkParts).toEqual(['link link-policy']);
        expect(extended.versionPart).toBe('policy-version');
        expect(extended.modalTitlePart).toBeDefined();

        const css = extended.styles[0].textContent;
        expect(css).toContain('.cg-toggle { appearance: none; -webkit-appearance: none; position: relative; width: 42px; height: 24px; border-radius: 9999px; background: var(--cg-toggle-off-bg, var(--_cg-toggle-bg)); border: 1px solid var(--cg-toggle-border, var(--cg-border, var(--_cg-border)));');
        expect(css).toContain('background: var(--cg-toggle-knob, var(--_cg-toggle-knob));');
        expect(css).toContain('.cg-btn:enabled:hover { background: var(--cg-btn-hover, var(--_cg-btn-hover)); border-color: var(--cg-btn-hover-border, var(--cg-accent, var(--_cg-btn-border))); }');
        expect(css).toContain('outline: var(--cg-focus-width, 3px) solid var(--cg-focus, var(--cg-accent, var(--_cg-focus))); outline-offset: var(--cg-focus-offset, 2px);');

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
        expect(byPart('location').getAttribute('aria-label')).toBe('Localisation: CA-QC');
        expect(nodes(shadow).some(n => n.textContent === 'Fermer' || n.textContent === 'Masquer')).toBe(true);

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

        // 3. Explicit setLocale('he') sets RTL and resolves built-in Hebrew default copy
        window.CookieGate.setLocale('he');
        expect(wrap().getAttribute('lang')).toBe('he');
        expect(wrap().getAttribute('dir')).toBe('rtl');
        expect(byPart('title').textContent).toBe('העדפות הפרטיות שלך');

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

  it('applies config.theme and validates host-site presentation overrides while keeping compliance settings admin-only', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const runCase = async (hostOptions, serverOverrides = {}) => {
          const makeNode = () => ({
            childNodes: [],
            attrs: {},
            get firstChild() { return this.childNodes[0]; },
            appendChild(n) { this.childNodes.push(n); },
            removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
            setAttribute(k, v) { this.attrs[k] = v; this[k] = v; },
            getAttribute(k) { return this.attrs[k] ?? null; },
            addEventListener(k, v) { this[k] = v; },
            focus() { this.focused = true; },
            attachShadow() { return shadow; },
            showModal() { this.modal = true; },
            close() {},
          });
          const shadow = makeNode();
          const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
          const window = {
            location: new URL('https://site.test/'),
            addEventListener() {},
            matchMedia: () => ({ matches: false, addEventListener() {} }),
            CookieGateOptions: hostOptions,
          };
          const document = {
            documentElement: { getAttribute() { return null; } },
            currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
            createElement: (tag) => Object.assign(makeNode(), { tag }),
            createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener() {},
            removeEventListener() {},
            querySelectorAll() { return []; },
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => ({
              id: 'test',
              entity_name: 'Admin Org',
              policy_version: '2026-12-14',
              privacy_policy_url: 'https://site.test/privacy',
              banner: { title: 'Your privacy choices' },
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
              default_mode: 'opt-in',
              unknown_region_mode: 'opt-in',
              opt_out_default_on: false,
              honor_gpc: true,
              requires_opt_in: true,
              country: 'US',
              region: 'CA',
              show_location: false,
              reject_all: 'always',
              dismissible: true,
              theme: 'dark',
              design: 'docs-native',
              position: 'bottom-right',
              ...serverOverrides,
            }),
          });
          const navigator = {};
          ${script}
          await new Promise((resolve) => setTimeout(resolve, 0));
          return { shadow, nodes: nodes(shadow), api: window.CookieGate };
        };

        // 1. Admin config.theme ('dark') applies when host options.theme is omitted.
        const fromAdmin = await runCase({});
        const adminWrap = fromAdmin.nodes.find((n) => n.part === 'root');
        expect(adminWrap['data-cg-theme']).toBe('dark');
        expect(adminWrap.class).toContain('cg-design-docs-native');
        expect(adminWrap.class).toContain('cg-pos-bottom-right');
        expect(fromAdmin.nodes.some((n) => n.modal)).toBe(false);
        expect(fromAdmin.nodes.some((n) => n.part === 'location')).toBe(false);
        expect(fromAdmin.nodes.filter((n) => n.class === 'cg-link').map((n) => n.part)).toEqual(['link link-privacy', 'link link-dismiss']);

        // 2. Host presentation overrides apply when valid; compliance overrides are ignored.
        const fromHost = await runCase({
          theme: 'light',
          design: 'floating-card',
          position: 'bottom-left',
          dismissible: false,
          showLocation: true,
          // Attempted admin-only overrides must be ignored:
          reject_all: 'preferences-only',
          honor_gpc: false,
          default_mode: 'opt-out',
          opt_out_default_on: true,
          entity_name: 'Spoofed Org',
        });
        const hostWrap = fromHost.nodes.find((n) => n.part === 'root');
        expect(hostWrap['data-cg-theme']).toBe('light');
        expect(hostWrap.class).toContain('cg-design-floating-card');
        expect(hostWrap.class).toContain('cg-pos-bottom-left');
        expect(fromHost.nodes.some((n) => n.modal)).toBe(true);
        expect(fromHost.nodes.some((n) => n['data-cg-action'] === 'dismiss')).toBe(false);
        expect(fromHost.nodes.some((n) => n.part === 'location')).toBe(true);
        // Privacy Policy link remains inside the modal dialog and clickable before consenting.
        const policyLink = fromHost.nodes.find((n) => n.tag === 'a' && n.href === 'https://site.test/privacy');
        expect(policyLink).toBeDefined();
        // Compliance settings stayed admin-only:
        expect(fromHost.nodes.some((n) => n['data-cg-action'] === 'reject-all')).toBe(true);
        expect(fromHost.nodes.find((n) => n.part === 'description').textContent).not.toContain('Spoofed Org');
        expect(fromHost.api.hasConsent('google_analytics')).toBe(false);

        // 3. Invalid host presentation values (including prototype keys) fall back safely to server config.
        const invalidHost = await runCase({
          theme: 'neon',
          design: 'constructor',
          position: 'toString',
          dismissible: 'no',
          showLocation: 'yes',
        });
        const fallbackWrap = invalidHost.nodes.find((n) => n.part === 'root');
        expect(fallbackWrap['data-cg-theme']).toBe('dark');
        expect(fallbackWrap.class).toContain('cg-design-docs-native');
        expect(fallbackWrap.class).toContain('cg-pos-bottom-right');
        expect(invalidHost.nodes.some((n) => n.modal)).toBe(false);
        expect(invalidHost.nodes.some((n) => n.part === 'location')).toBe(false);
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it.each([
    'design:docs-native',
    'design:minimal-bar',
    'design:floating-card',
    'design:frosted-glass',
    'position:bottom-right',
    'position:bottom-left',
    'position:bottom-bar',
    'position:center',
    'defaults',
    'rerender',
  ])('exposes the resolved design and position on the host element for %s', async (scenario) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          attrs: {},
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this.attrs[k] = v; this[k] = v; },
          getAttribute(k) { return this.attrs[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          attachShadow() { return shadow; },
          showModal() { this.modal = true; },
          close() {},
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const [kind, value] = scenario.split(':');
        const hostOptions = {};
        const config = {
          id: 'test', policy_version: '1', banner: {}, tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
          honor_gpc: false, requires_opt_in: true, country: 'US', region: 'CA', show_location: false,
          reject_all: 'always', dismissible: true,
        };
        if (kind === 'design') config.design = value;
        if (kind === 'position') config.position = value;
        if (kind === 'rerender') Object.assign(config, { design: 'floating-card', position: 'bottom-left' });
        const window = {
          location: new URL('https://site.test/'),
          addEventListener() {},
          matchMedia: () => ({ matches: false, addEventListener() {} }),
          CookieGateOptions: hostOptions,
        };
        const document = {
          documentElement: { getAttribute() { return null; } },
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
        const fetch = async () => ({ ok: true, json: async () => config });
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        const host = document.body.childNodes[0];
        const wrap = () => nodes(shadow).find((n) => n.part === 'root');
        expect(host.getAttribute('id')).toBe('cookiegate-root');

        if (kind === 'design') {
          expect(host.getAttribute('data-cg-design')).toBe(value);
          expect(host.getAttribute('data-cg-position')).toBe('bottom-right');
          expect(wrap().class).toContain('cg-design-' + value);
          return;
        }
        if (kind === 'position') {
          expect(host.getAttribute('data-cg-position')).toBe(value);
          expect(host.getAttribute('data-cg-design')).toBe('docs-native');
          expect(wrap().class).toContain('cg-pos-' + value);
          return;
        }
        if (kind === 'defaults') {
          expect(host.getAttribute('data-cg-design')).toBe('docs-native');
          expect(host.getAttribute('data-cg-position')).toBe('bottom-right');
          return;
        }

        // Re-render: server values first, then host overrides on the next render.
        expect(host.getAttribute('data-cg-design')).toBe('floating-card');
        expect(host.getAttribute('data-cg-position')).toBe('bottom-left');
        hostOptions.design = 'frosted-glass';
        hostOptions.position = 'bottom-bar';
        window.CookieGate.openPreferences();
        expect(host.getAttribute('data-cg-design')).toBe('frosted-glass');
        expect(host.getAttribute('data-cg-position')).toBe('bottom-bar');
        expect(wrap().class).toContain('cg-design-frosted-glass');
        expect(wrap().class).toContain('cg-pos-bottom-bar');

        // After a choice the banner closes; the host still reflects the current values.
        hostOptions.design = 'minimal-bar';
        hostOptions.position = 'bottom-right';
        nodes(shadow).find((n) => n['data-cg-action'] === 'accept-all').click();
        expect(wrap()).toBeUndefined();
        expect(host.getAttribute('data-cg-design')).toBe('minimal-bar');
        expect(host.getAttribute('data-cg-position')).toBe('bottom-right');
      })()
    `, {
      scenario,
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('resolves exact BCP-47 subtags before primary fallbacks, applies built-in banner/tag defaults without overriding custom copy, and detects all 4 RTL locales', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          attrs: {},
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this.attrs[k] = v; this[k] = v; },
          getAttribute(k) { return this.attrs[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          attachShadow() { return shadow; },
          showModal() { this.modal = true; },
          close() {},
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const docEl = {
          attrs: { lang: 'zh-Hans' },
          getAttribute(k) { return this.attrs[k] ?? null; },
          setAttribute(k, v) { this.attrs[k] = v; },
          removeAttribute(k) { delete this.attrs[k]; },
        };
        const window = {
          location: new URL('https://site.test/'),
          addEventListener() {},
          CookieGateOptions: {},
        };
        const document = {
          documentElement: docEl,
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
        const fetch = async () => ({
          ok: true,
          json: async () => ({
            id: 'test',
            policy_version: '2026-12-14',
            default_locale: 'en',
            banner: {
              title: '',
              description: 'Review which optional cookies and similar technologies are active. You can reject all or change individual settings.',
              accept_all_label: 'Accept all',
              reject_all_label: 'Reject all',
              preferences_label: 'Preferences',
              save_label: 'Save preferences',
            },
            tags: [
              { key: 'google_analytics', label: 'Google Analytics', description: 'Measures page views and traffic trends on this site.' },
              { key: 'microsoft_clarity', label: 'Microsoft Clarity', description: 'Custom admin clarity note.' },
            ],
            honor_gpc: false,
            requires_opt_in: true,
            country: 'US',
            region: 'CA',
            show_location: true,
            reject_all: 'always',
            dismissible: false,
            design: 'docs-native',
            position: 'bottom-right',
          }),
        });
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        const wrap = () => nodes(shadow).find((n) => n.part === 'root');
        const meta = () => nodes(shadow).find((n) => n.class === 'cg-meta');
        const mask = () => nodes(shadow).find((n) => n.part === 'mask');

        // 1. Exact zh-Hans resolves to Simplified Chinese UI chrome.
        const location = () => nodes(shadow).find((n) => n.part === 'location');
        expect(wrap().getAttribute('lang')).toBe('zh-hans');
        expect(wrap().getAttribute('dir')).toBe('ltr');
        expect(meta().textContent).toContain('政策版本');
        expect(location().getAttribute('aria-label')).toBe('所在地区: US-CA');

        // 2. Exact zh-Hant resolves to its own zh-Hant locale bundle rather than falling back to zh-Hans.
        window.CookieGate.setLocale('ZH-HANT');
        expect(wrap().getAttribute('lang')).toBe('zh-hant');
        expect(location().getAttribute('aria-label')).toBe('所在地區: US-CA');

        // 3. Primary subtag fallback zh -> zh-Hans and pt -> pt-BR.
        window.CookieGate.setLocale('zh');
        expect(meta().textContent).toContain('政策版本');
        window.CookieGate.setLocale('pt-PT');
        expect(meta().textContent).toContain('Versão da política');
        window.CookieGate.setLocale('pt');
        expect(meta().textContent).toContain('Versão da política');

        // 4. All 4 RTL locales set dir="rtl".
        for (const rtlLocale of ['ar', 'fa', 'he', 'ur']) {
          window.CookieGate.setLocale(rtlLocale);
          expect(wrap().getAttribute('dir')).toBe('rtl');
          expect(mask().getAttribute('dir')).toBe('rtl');
        }
        window.CookieGate.setLocale('en');
        expect(wrap().getAttribute('dir')).toBe('ltr');
        expect(mask().getAttribute('aria-label')).toBe('Your privacy choices');
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('applies built-in localized banner and default tag copy only when not customized by admin, with config and host translations taking precedence', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com', {
      'en': {
        ui: {
          privacy_policy_link: 'Privacy Policy',
          dismiss_label: 'Dismiss',
          close_label: 'Close',
          location_prefix: 'Location',
          policy_version_prefix: 'Policy version',
          gpc_notice: 'Tracking off (Global Privacy Control)',
          blocked_notice: 'Tracking off on this page',
          last_updated_prefix: 'Last updated',
          privacy_modal_aria_label: 'Privacy choices',
        },
        banner: {
          title: 'Your privacy choices',
          description: 'Review which optional cookies and similar technologies are active. You can reject all or change individual settings.',
          description_without_reject_all: 'Review which optional cookies and similar technologies are active. You can turn each one on or off in Preferences.',
          accept_all_label: 'Accept all',
          reject_all_label: 'Reject all',
          preferences_label: 'Preferences',
          save_label: 'Save preferences',
        },
        tags: {
          google_analytics: {
            label: 'Google Analytics',
            description: 'Measures page views and traffic trends on this site.',
          },
          microsoft_clarity: {
            label: 'Microsoft Clarity',
            description: 'Records anonymized clicks and scrolling to help improve site usability.',
          },
        },
      },
      'pt-br': {
        ui: {
          privacy_policy_link: 'Política de Privacidade',
          dismiss_label: 'Dispensar',
          close_label: 'Fechar',
          location_prefix: 'Localização',
          policy_version_prefix: 'Versão da política',
          gpc_notice: 'Rastreamento desativado (Global Privacy Control)',
          blocked_notice: 'Rastreamento desativado nesta página',
          last_updated_prefix: 'Última atualização',
          privacy_modal_aria_label: 'Escolhas de privacidade BR',
        },
        banner: {
          title: 'Suas escolhas de privacidade (BR)',
          description: 'Descrição BR padrão.',
          description_without_reject_all: 'Descrição BR sem rejeitar tudo.',
          accept_all_label: 'Aceitar tudo BR',
          reject_all_label: 'Rejeitar tudo BR',
          preferences_label: 'Preferências BR',
          save_label: 'Salvar preferências BR',
        },
        tags: {
          google_analytics: {
            label: 'Google Analytics',
            description: 'Mede visualizações no Brasil.',
          },
          microsoft_clarity: {
            label: 'Microsoft Clarity',
            description: 'Registra cliques no Brasil.',
          },
        },
      },
      'pt-pt': {
        ui: {
          privacy_policy_link: 'Política de Privacidade PT',
          dismiss_label: 'Dispensar PT',
          close_label: 'Fechar PT',
          location_prefix: 'Localização PT',
          policy_version_prefix: 'Versão da política PT',
          gpc_notice: 'Rastreamento desativado PT',
          blocked_notice: 'Rastreamento desativado PT página',
          last_updated_prefix: 'Última atualização PT',
          privacy_modal_aria_label: 'Escolhas de privacidade PT',
        },
        banner: {
          title: 'As suas escolhas de privacidade (PT)',
          description: 'Descrição PT padrão.',
          description_without_reject_all: 'Descrição PT sem rejeitar tudo.',
          accept_all_label: 'Aceitar tudo PT',
          reject_all_label: 'Rejeitar tudo PT',
          preferences_label: 'Preferências PT',
          save_label: 'Guardar preferências PT',
        },
        tags: {
          google_analytics: {
            label: 'Google Analytics',
            description: 'Mede visualizações em Portugal.',
          },
          microsoft_clarity: {
            label: 'Microsoft Clarity',
            description: 'Regista cliques em Portugal.',
          },
        },
      },
    });

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          attrs: {},
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this.attrs[k] = v; this[k] = v; },
          getAttribute(k) { return this.attrs[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          attachShadow() { return shadow; },
          showModal() { this.modal = true; },
          close() {},
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const docEl = {
          attrs: { lang: 'pt-PT' },
          getAttribute(k) { return this.attrs[k] ?? null; },
          setAttribute(k, v) { this.attrs[k] = v; },
          removeAttribute(k) { delete this.attrs[k]; },
        };
        const window = {
          location: new URL('https://site.test/'),
          addEventListener() {},
          CookieGateOptions: {
            translations: {
              'pt-BR': {
                banner: { reject_all_label: 'Host Reject BR' },
              },
            },
          },
        };
        const document = {
          documentElement: docEl,
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
        const fetch = async () => ({
          ok: true,
          json: async () => ({
            id: 'test',
            policy_version: '2026-12-14',
            default_locale: 'en',
            banner: {
              title: 'Your privacy choices',
              description: 'Custom admin banner copy.',
              accept_all_label: 'Accept all',
              reject_all_label: 'Reject all',
              preferences_label: 'Preferences',
              save_label: 'Save preferences',
            },
            tags: [
              { key: 'google_analytics', label: 'Google Analytics', description: 'Measures page views and traffic trends on this site.' },
              { key: 'microsoft_clarity', label: 'Microsoft Clarity', description: 'Custom admin clarity note.' },
            ],
            translations: {
              'pt-BR': {
                banner: { accept_all_label: 'Config Accept BR' },
              },
            },
            honor_gpc: false,
            requires_opt_in: true,
            country: 'PT',
            region: '',
            show_location: false,
            reject_all: 'always',
            dismissible: true,
            design: 'docs-native',
            position: 'bottom-right',
          }),
        });
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        const byPart = (part) => nodes(shadow).find((n) => (n.part || '').split(/\s+/).includes(part));

        // 1. pt-PT uses built-in pt-PT for default banner fields and default google_analytics tag,
        //    while preserving admin custom banner description and custom microsoft_clarity description.
        expect(byPart('title').textContent).toBe('As suas escolhas de privacidade (PT)');
        expect(byPart('description').textContent).toBe('Custom admin banner copy.');
        expect(byPart('button-accept').textContent).toBe('Aceitar tudo PT');
        window.CookieGate.openPreferences();
        expect(nodes(shadow).some((n) => n.textContent === 'Mede visualizações em Portugal.')).toBe(true);
        expect(nodes(shadow).some((n) => n.textContent === 'Custom admin clarity note.')).toBe(true);

        // 2. pt-BR resolves distinctly from pt-PT, and config.translations + host CookieGateOptions.translations win.
        window.CookieGate.setLocale('pt-BR');
        expect(byPart('title').textContent).toBe('Suas escolhas de privacidade (BR)');
        expect(byPart('button-accept').textContent).toBe('Config Accept BR');
        expect(byPart('button-reject').textContent).toBe('Host Reject BR');
        expect(nodes(shadow).some((n) => n.textContent === 'Mede visualizações no Brasil.')).toBe(true);
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it.each([
    'first-paint',
    'non-blocking',
    'preferences',
    'preferences-click',
    'locale',
    'fallback',
  ])('manages keyboard focus across banner rebuilds for %s', async (scenario) => {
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
          focus() { shadow.activeElement = this; },
          attachShadow() { return shadow; },
          showModal() {
            this.modal = true;
            // Browsers focus the first autofocus element in the dialog, else its first focusable control.
            const inside = nodes(this);
            const target = inside.find((n) => n.attributes.autofocus !== undefined) ?? inside.find((n) => n.tag === 'a' || n.tag === 'button');
            if (target) target.focus();
          },
          close() {},
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const window = {
          location: new URL('https://site.test/'),
          addEventListener() {},
          CookieGateOptions: {},
        };
        const document = {
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
        const fetch = async () => ({
          ok: true,
          json: async () => ({
            id: 'test', policy_version: '1', default_locale: 'en',
            privacy_policy_url: 'https://site.test/privacy',
            banner: { title: 'Your privacy choices', description: 'Desc' },
            tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Stats' }],
            honor_gpc: false, requires_opt_in: false, country: 'US', region: 'NY', show_location: false,
            reject_all: 'as-required', dismissible: scenario === 'non-blocking',
          }),
        });
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        const byPart = (part) => nodes(shadow).find((n) => (n.part || '').split(/\s+/).includes(part));
        const action = (key) => nodes(shadow).find((n) => n['data-cg-action'] === key);

        if (scenario === 'non-blocking') {
          // A non-blocking banner must not steal focus from the host page.
          expect(shadow.activeElement).toBeUndefined();
          expect(byPart('title').getAttribute('autofocus')).toBeNull();
          window.CookieGate.openPreferences();
          window.CookieGate.setLocale('fr');
          expect(shadow.activeElement).toBeUndefined();
          return;
        }

        const title = byPart('title');
        expect(title.getAttribute('id')).toBe('cg-title');
        expect(title.getAttribute('tabindex')).toBe('-1');

        if (scenario === 'first-paint') {
          expect(shadow.activeElement).toBe(title);
          expect(shadow.activeElement.tag).not.toBe('a');
          const css = nodes(shadow).find((n) => n.tag === 'style').textContent;
          expect(css).toContain('.cg-title:focus { outline: none; }');
          return;
        }

        if (scenario === 'preferences') {
          action('preferences').focus();
          action('preferences').click();
          expect(shadow.activeElement).toBe(action('preferences'));
          expect(shadow.activeElement['aria-expanded']).toBe('true');
          const toggle = nodes(shadow).find((n) => n.tag === 'input');
          toggle.focus();
          window.CookieGate.setLocale('fr');
          const rebuilt = nodes(shadow).find((n) => n.tag === 'input');
          expect(rebuilt).not.toBe(toggle);
          expect(shadow.activeElement).toBe(rebuilt);
          return;
        }

        if (scenario === 'preferences-click') {
          // Safari does not focus a button on click, so the clicked Preferences button is refocused anyway.
          expect(shadow.activeElement).toBe(title);
          action('preferences').click();
          expect(shadow.activeElement).toBe(action('preferences'));
          window.CookieGate.setLocale('fr');
          expect(shadow.activeElement).toBe(action('preferences'));
          return;
        }

        if (scenario === 'locale') {
          const accept = action('accept-all');
          accept.focus();
          window.CookieGate.setLocale('fr');
          expect(action('accept-all')).not.toBe(accept);
          expect(shadow.activeElement).toBe(action('accept-all'));
          return;
        }

        // The focused control has no counterpart after the rebuild, so focus returns to the title.
        nodes(shadow).find((n) => n.tag === 'a').focus();
        window.CookieGate.setLocale('fr');
        expect(shadow.activeElement).toBe(byPart('title'));
      })()
    `, {
      scenario,
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it.each([
    [
      'hides Reject all in Preferences when preferences is "never"',
      '{ reject_all: { first_screen: \'as-required\', preferences: \'never\' } }',
      false,
      false,
    ],
    [
      'still shows first-screen Reject all where required when preferences is "never"',
      '{ reject_all: { first_screen: \'as-required\', preferences: \'never\' }, requires_opt_in: true, requires_reject_all: true }',
      true,
      true,
    ],
    [
      'shows Reject all in Preferences only where required when preferences is "as-required"',
      '{ reject_all: { first_screen: \'never\', preferences: \'as-required\' }, requires_opt_in: true, requires_reject_all: true }',
      false,
      true,
    ],
    [
      'keeps Reject all out of Preferences outside required regions when preferences is "as-required"',
      '{ reject_all: { first_screen: \'never\', preferences: \'as-required\' } }',
      false,
      false,
    ],
    [
      'shows Reject all on every first screen when first_screen is "always"',
      '{ reject_all: { first_screen: \'always\', preferences: \'never\' } }',
      true,
      true,
    ],
    [
      'never shows Reject all when both placements are "never"',
      '{ reject_all: { first_screen: \'never\', preferences: \'never\' }, requires_opt_in: true, requires_reject_all: true }',
      false,
      false,
    ],
    [
      'keeps the legacy "as-required" string showing Reject all in Preferences',
      '{ reject_all: \'as-required\' }',
      false,
      true,
    ],
    [
      'keeps the legacy "preferences-only" string off the first screen',
      '{ reject_all: \'preferences-only\', requires_opt_in: true, requires_reject_all: true }',
      false,
      true,
    ],
    [
      'keeps the legacy "always" string showing Reject all everywhere',
      '{ reject_all: \'always\' }',
      true,
      true,
    ],
    [
      'keeps the legacy "as-required" string on the first screen where required',
      '{ reject_all: \'as-required\', requires_opt_in: true, requires_reject_all: true }',
      true,
      true,
    ],
    [
      'falls back to showing Reject all for an unknown placement value',
      '{ reject_all: { first_screen: \'sometimes\', preferences: \'never\' } }',
      true,
      true,
    ],
    [
      'treats a missing placement key as "always"',
      '{ reject_all: { preferences: \'never\' } }',
      true,
      true,
    ],
    [
      'shows Reject all everywhere when reject_all is missing',
      '{ reject_all: undefined }',
      true,
      true,
    ],
  ])('%s', async (_name, overridesSource, onFirstScreen, inPreferences) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          addEventListener(k, v) { this[k] = v; },
          focus() {},
          attachShadow() { return shadow; },
          showModal() {},
          close() {},
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const window = { location: new URL('https://site.test/'), addEventListener() {}, CookieGateOptions: {} };
        const document = {
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
        const fetch = async (url) => ({
          ok: url.endsWith('/v1/banners/test/config?v=2'),
          json: async () => Object.assign({
            id: 'test', policy_version: '1', banner: {}, tags: [{ key: 'google_analytics' }],
            honor_gpc: false, requires_opt_in: false, requires_reject_all: false, country: 'US', region: 'NY',
            dismissible: false,
          }, ${overridesSource}),
        });
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        const rejectShown = () => nodes(shadow).some((n) => n['data-cg-action'] === 'reject-all');
        expect(rejectShown()).toBe(onFirstScreen);
        window.CookieGate.openPreferences();
        expect(nodes(shadow).some((n) => n.part === 'preferences')).toBe(true);
        expect(rejectShown()).toBe(inPreferences);
      })()
    `, {
      onFirstScreen,
      inPreferences,
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it.each([
    'collapse-preferences',
    'toggle',
    'dismissible',
  ])('keeps a banner reopened from the footer link open after a saved choice (%s)', async (scenario) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          addEventListener(k, v) { this[k] = v; },
          focus() {},
          attachShadow() { return shadow; },
          showModal() { this.modal = true; },
          close() {},
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const action = (key) => nodes(shadow).find((n) => n['data-cg-action'] === key);
        const card = () => nodes(shadow).find((n) => n.part === 'card');
        const window = { location: new URL('https://site.test/'), addEventListener() {}, CookieGateOptions: {} };
        const document = {
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        let saved = JSON.stringify({
          consent_id: 'abc', policy_version: '1', decided: true, decided_at: new Date().toISOString(),
          choices: { google_analytics: true },
        });
        const localStorage = { getItem: () => saved, setItem: (k, v) => { saved = v; }, removeItem: () => { saved = null; } };
        const fetch = async () => ({
          ok: true,
          json: async () => ({
            id: 'test', policy_version: '1', banner: {}, tags: [{ key: 'google_analytics' }],
            honor_gpc: false, requires_opt_in: false, requires_reject_all: false, country: 'US', region: 'NY',
            reject_all: { first_screen: 'as-required', preferences: 'never' }, dismissible: scenario === 'dismissible',
          }),
        });
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        // A saved choice hides the banner until the footer link reopens it.
        expect(card()).toBeUndefined();
        window.CookieGate.openPreferences();
        expect(card()).toBeDefined();
        expect(nodes(shadow).some((n) => n.part === 'preferences')).toBe(true);

        if (scenario === 'toggle') {
          const toggle = nodes(shadow).find((n) => n.tag === 'input');
          toggle.checked = false;
          toggle.change.call(toggle);
          expect(card()).toBeDefined();
          expect(nodes(shadow).some((n) => n.part === 'preferences')).toBe(true);
          action('save').click();
          expect(card()).toBeUndefined();
          expect(JSON.parse(saved).choices.google_analytics).toBe(false);
          return;
        }

        // Pressing Preferences only collapses the panel; the banner stays until a choice or Dismiss.
        action('preferences').click();
        expect(card()).toBeDefined();
        expect(nodes(shadow).some((n) => n.part === 'preferences')).toBe(false);
        expect(action('preferences')['aria-expanded']).toBe('false');
        action('preferences').click();
        expect(nodes(shadow).some((n) => n.part === 'preferences')).toBe(true);

        if (scenario === 'dismissible') {
          action('dismiss').click();
          expect(card()).toBeUndefined();
          return;
        }

        action('accept-all').click();
        expect(card()).toBeUndefined();
        window.CookieGate.refresh();
        expect(card()).toBeUndefined();
      })()
    `, {
      scenario,
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it.each([
    'browser-close',
    'untrusted-click',
  ])('keeps a blocking banner choice-only and never records a choice without the visitor (%s)', async (scenario) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          handlers: {},
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          addEventListener(k, v) { this.handlers[k] = v; },
          focus() {},
          attachShadow() { return shadow; },
          showModal() { this.open = true; this.shown = (this.shown || 0) + 1; },
          close() { this.open = false; },
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const action = (key) => nodes(shadow).find((n) => n['data-cg-action'] === key);
        const window = { location: new URL('https://site.test/'), addEventListener() {}, CookieGateOptions: {} };
        const document = {
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        let saved = null;
        const posts = [];
        const localStorage = { getItem: () => saved, setItem: (k, v) => { saved = v; }, removeItem: () => { saved = null; } };
        const fetch = async (url, opts) => {
          if (opts && opts.method === 'POST') posts.push(JSON.parse(opts.body).method);
          return {
            ok: true,
            json: async () => ({
              id: 'test', policy_version: '1', banner: {}, tags: [{ key: 'google_analytics' }],
              honor_gpc: false, requires_opt_in: true, requires_reject_all: true, country: 'DE', region: '',
              reject_all: { first_screen: 'always', preferences: 'always' }, dismissible: false,
            }),
          };
        };
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        const mask = nodes(shadow).find((n) => n.tag === 'dialog');
        expect(mask.open).toBe(true);
        // An opt-in region logs its off-by-default start once; nothing the visitor chose.
        expect(posts).toEqual(['default']);
        const storedDefault = saved;

        if (scenario === 'browser-close') {
          // Escape: the cancel event is blocked and records nothing.
          let prevented = false;
          mask.handlers.cancel({ preventDefault() { prevented = true; } });
          expect(prevented).toBe(true);
          // Chrome closes a modal anyway after repeated Escape presses with no tap in between.
          mask.close();
          mask.handlers.close({});
          expect(mask.open).toBe(true);
          expect(mask.shown).toBe(2);
          expect(saved).toBe(storedDefault);
          expect(posts).toEqual(['default']);
          expect(window.CookieGate.getState().decided).toBe(false);
          return;
        }

        // A script or automation tool calling .click() must not record a choice.
        action('reject-all').handlers.click({ isTrusted: false });
        action('accept-all').handlers.click({ isTrusted: false });
        expect(saved).toBe(storedDefault);
        expect(posts).toEqual(['default']);
        expect(mask.open).toBe(true);
        action('reject-all').handlers.click({ isTrusted: true });
        expect(posts).toEqual([
          'default',
          'reject-all',
        ]);
        expect(JSON.parse(saved).choices.google_analytics).toBe(false);
      })()
    `, {
      scenario,
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it.each([
    [
      'US-NY with preferences "never"',
      '{ reject_all: { first_screen: \'as-required\', preferences: \'never\' } }',
      false,
      false,
    ],
    [
      'an EU region with preferences "never"',
      '{ reject_all: { first_screen: \'as-required\', preferences: \'never\' }, requires_opt_in: true, requires_reject_all: true }',
      true,
      true,
    ],
    [
      'US-NY with preferences "always"',
      '{ reject_all: { first_screen: \'as-required\', preferences: \'always\' } }',
      true,
      false,
    ],
  ])('applies reject_all to a banner reopened from the footer link in %s', async (_name, overridesSource, inOpenPanel, onCollapsedReopen) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          addEventListener(k, v) { this[k] = v; },
          focus() {},
          attachShadow() { return shadow; },
          showModal() {},
        });
        const shadow = makeNode();
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const action = (key) => nodes(shadow).find((n) => n['data-cg-action'] === key);
        const window = { location: new URL('https://site.test/'), addEventListener() {}, CookieGateOptions: {} };
        const document = {
          currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
          createElement: (tag) => Object.assign(makeNode(), { tag }),
          createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
          body: makeNode(),
          addEventListener() {},
          removeEventListener() {},
          querySelectorAll() { return []; },
        };
        let saved = JSON.stringify({
          consent_id: 'abc', policy_version: '1', decided: true, decided_at: new Date().toISOString(),
          choices: { google_analytics: true },
        });
        const localStorage = { getItem: () => saved, setItem: (k, v) => { saved = v; }, removeItem: () => { saved = null; } };
        const fetch = async () => ({
          ok: true,
          json: async () => Object.assign({
            id: 'test', policy_version: '1', banner: {}, tags: [{ key: 'google_analytics' }],
            honor_gpc: false, requires_opt_in: false, requires_reject_all: false, country: 'US', region: 'NY',
            dismissible: false,
          }, ${overridesSource}),
        });
        const navigator = {};
        ${script}
        await new Promise((resolve) => setTimeout(resolve, 0));

        // Reopening from the footer opens Preferences, so the panel rule applies on top of the first-screen rule.
        window.CookieGate.openPreferences();
        expect(nodes(shadow).some((n) => n.part === 'preferences')).toBe(true);
        expect(!!action('reject-all')).toBe(inOpenPanel);

        // Collapsing Preferences leaves the first screen, which follows first_screen only.
        action('preferences').click();
        expect(nodes(shadow).some((n) => n.part === 'card')).toBe(true);
        expect(nodes(shadow).some((n) => n.part === 'preferences')).toBe(false);
        expect(!!action('reject-all')).toBe(onCollapsedReopen);
      })()
    `, {
      inOpenPanel,
      onCollapsedReopen,
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('switches the default banner description when Reject all is unavailable on both layers while preserving custom descriptions', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const runCase = async (overrides, locale = 'en') => {
          const makeNode = () => ({
            childNodes: [],
            get firstChild() { return this.childNodes[0]; },
            appendChild(n) { this.childNodes.push(n); },
            removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
            setAttribute(k, v) { this[k] = v; },
            getAttribute(k) { return this[k] ?? null; },
            addEventListener(k, v) { this[k] = v; },
            focus() {},
            attachShadow() { return shadow; },
            showModal() {},
            close() {},
          });
          const shadow = makeNode();
          const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
          const docEl = makeNode();
          docEl.setAttribute('lang', locale);
          const window = {
            location: new URL('https://site.test/'),
            addEventListener() {},
            CookieGateOptions: {},
          };
          const document = {
            documentElement: docEl,
            currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
            createElement: (tag) => Object.assign(makeNode(), { tag }),
            createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener() {},
            removeEventListener() {},
            querySelectorAll() { return []; },
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => Object.assign({
              id: 'test',
              entity_name: 'Example Co',
              policy_version: '1',
              default_locale: 'en',
              banner: {
                title: 'Your privacy choices',
                description: 'Review which optional cookies and similar technologies are active. You can reject all or change individual settings.',
                accept_all_label: 'Accept all',
                reject_all_label: 'Reject all',
                preferences_label: 'Preferences',
                save_label: 'Save preferences',
              },
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
              honor_gpc: false,
              requires_opt_in: false,
              requires_reject_all: false,
              country: 'US',
              region: 'NY',
              dismissible: true,
            }, overrides),
          });
          const navigator = {};
          ${script}
          await new Promise((resolve) => setTimeout(resolve, 0));

          const desc = nodes(shadow).find((n) => n.part === 'description');
          return desc ? desc.textContent : '';
        };

        // 1. Reject all hidden on both first screen and Preferences (US visitor, as-required + never).
        const usHiddenEn = await runCase({
          reject_all: { first_screen: 'as-required', preferences: 'never' },
          requires_opt_in: false,
          requires_reject_all: false,
        }, 'en');
        expect(usHiddenEn).toBe('Review which optional cookies and similar technologies are active. You can turn each one on or off in Preferences.');
        expect(usHiddenEn.toLowerCase()).not.toContain('reject all');

        // 2. Localized Arabic when Reject all is hidden on both layers.
        const usHiddenAr = await runCase({
          reject_all: { first_screen: 'as-required', preferences: 'never' },
          requires_opt_in: false,
          requires_reject_all: false,
        }, 'ar');
        expect(usHiddenAr).toBe('راجع ملفات تعريف الارتباط الاختيارية والتقنيات المماثلة المفعّلة حالياً. يمكنك تفعيل كلٍّ منها أو إيقافه من التفضيلات.');

        // 3. Reject all shown on first screen (EU visitor, as-required + never).
        const euShownEn = await runCase({
          reject_all: { first_screen: 'as-required', preferences: 'never' },
          requires_opt_in: true,
          requires_reject_all: true,
          country: 'DE',
          region: '',
        }, 'en');
        expect(euShownEn).toBe('Review which optional cookies and similar technologies are active. You can reject all or change individual settings.');

        // 4. Localized Arabic when Reject all IS shown.
        const euShownAr = await runCase({
          reject_all: { first_screen: 'as-required', preferences: 'never' },
          requires_opt_in: true,
          requires_reject_all: true,
          country: 'DE',
          region: '',
        }, 'ar');
        expect(euShownAr).toBe('راجع ملفات تعريف الارتباط الاختيارية والتقنيات المماثلة المفعّلة حالياً. يمكنك رفض الكل أو تعديل كل خيار على حدة.');

        // 5. Reject all hidden everywhere (never + never) even in an opt-in region.
        const neverEn = await runCase({
          reject_all: { first_screen: 'never', preferences: 'never' },
          requires_opt_in: true,
          requires_reject_all: true,
          country: 'DE',
          region: '',
        }, 'en');
        expect(neverEn).toBe('Review which optional cookies and similar technologies are active. You can turn each one on or off in Preferences.');

        // 6. Reject all available inside Preferences (as-required + always outside opt-in region).
        const prefsAvailableEn = await runCase({
          reject_all: { first_screen: 'as-required', preferences: 'always' },
          requires_opt_in: false,
          requires_reject_all: false,
        }, 'en');
        expect(prefsAvailableEn).toBe('Review which optional cookies and similar technologies are active. You can reject all or change individual settings.');

        // 7. Custom user description is preserved unchanged even when Reject all is hidden.
        const customEn = await runCase({
          reject_all: { first_screen: 'never', preferences: 'never' },
          banner: {
            title: 'Your privacy choices',
            description: 'Custom privacy summary.',
            accept_all_label: 'Accept all',
            reject_all_label: 'Reject all',
            preferences_label: 'Preferences',
            save_label: 'Save preferences',
          },
        }, 'en');
        expect(customEn).toBe('Custom privacy summary.');
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('omits entity_name prefix, Required label, and terms link, and supports host-page policy pass-through via options.policy and data-policy-element', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          getAttribute(k) { return this[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          showModal() { this.modal = true; },
          close() {},
        });
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];

        const runCase = async ({ hostOptions = {}, scriptAttrs = {}, elementsById = {}, serverOverrides = {} }) => {
          const shadow = makeNode();
          const host = makeNode();
          host.attachShadow = () => shadow;
          const window = {
            location: new URL('https://site.test/'),
            addEventListener() {},
            CookieGateOptions: hostOptions,
          };
          const document = {
            documentElement: makeNode(),
            currentScript: {
              getAttribute: (k) => {
                if (k === 'data-banner-id') return 'test';
                return Object.prototype.hasOwnProperty.call(scriptAttrs, k) ? scriptAttrs[k] : null;
              },
            },
            getElementById: (id) => (Object.prototype.hasOwnProperty.call(elementsById, id) ? elementsById[id] : null),
            createElement: (tag) => (tag === 'div' && !host.used ? (host.used = true, host) : Object.assign(makeNode(), { tag })),
            createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener() {},
            removeEventListener() {},
            querySelectorAll() { return []; },
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => Object.assign({
              id: 'test',
              entity_name: 'CBN Ventures LLC',
              policy_version: '2026-12-17',
              privacy_policy_url: 'https://site.test/privacy',
              terms_url: 'https://site.test/terms',
              dismissible: false,
              banner: {
                title: 'Your privacy choices',
                description: 'Review which optional cookies and similar technologies are active.',
              },
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
              honor_gpc: true,
              requires_opt_in: true,
              country: 'US',
              region: 'NY',
            }, serverOverrides),
          });
          const navigator = {};
          ${script}
          await new Promise((resolve) => setTimeout(resolve, 0));
          return { shadow, all: nodes(shadow), api: window.CookieGate };
        };

        // 1. No entity_name prefix, no "Required" text on blocking banner, no terms link.
        const base = await runCase({});
        const desc = base.all.find((n) => n.part === 'description');
        const meta = base.all.find((n) => n.part === 'policy-version');
        expect(desc.textContent).toBe('Review which optional cookies and similar technologies are active.');
        expect(desc.textContent).not.toContain('CBN Ventures LLC');
        expect(meta.textContent).toBe('Policy version 2026-12-17');
        expect(meta.textContent).not.toContain('Required');
        expect(base.all.some((n) => n.part === 'link link-terms')).toBe(false);

        // 2. Host options.policy without lastUpdated renders Markdown cleanly without a Last updated line.
        const undated = await runCase({
          hostOptions: {
            policy: {
              title: 'Site Privacy',
              markdown: '# Heading\n\nHello **world** <img src=x onerror=alert(1)> [ok](https://example.com) [bad](javascript:alert(1))',
            },
          },
        });
        expect(undated.api.getState().status).toBe('ready');
        const undatedBtn = undated.all.find((n) => n['data-cg-action'] === 'open-policy');
        expect(undatedBtn).toBeDefined();
        expect(undatedBtn.textContent).toBe('Site Privacy');
        expect(undated.all.some((n) => n.part === 'link link-privacy')).toBe(false);
        undatedBtn.click();
        const undatedNodes = nodes(undated.shadow);
        expect(undatedNodes.some((n) => n.tag === 'h3')).toBe(true);
        expect(undatedNodes.some((n) => n.tag === 'strong' && n.textContent === 'world')).toBe(true);
        expect(undatedNodes.some((n) => n.tag === 'img')).toBe(false);
        expect(undatedNodes.filter((n) => n.tag === 'a').map((n) => n.href)).toEqual(['https://example.com']);
        expect(undatedNodes.some((n) => n.textContent && n.textContent.includes('Last updated'))).toBe(false);

        // 3. Declarative <script type="application/json"> via data-policy-element passes policy into modal (including \u003c escaping).
        const declarative = await runCase({
          scriptAttrs: { 'data-policy-element': 'cg-policy-json' },
          elementsById: {
            'cg-policy-json': {
              tagName: 'SCRIPT',
              getAttribute: (k) => (k === 'type' ? 'application/json' : null),
              textContent: JSON.stringify({
                title: 'Declarative Policy',
                lastUpdated: '2026-12-15',
                markdown: '## Section 1\n\nBody text <script>x()</script>.',
              }).replace(/</g, '\\u003c'),
            },
          },
        });
        expect(declarative.api.getState().status).toBe('ready');
        const decBtn = declarative.all.find((n) => n['data-cg-action'] === 'open-policy');
        expect(decBtn.textContent).toBe('Declarative Policy');
        expect(declarative.all.some((n) => n.part === 'link link-privacy')).toBe(false);
        decBtn.click();
        const decNodes = nodes(declarative.shadow);
        expect(decNodes.some((n) => n.textContent && n.textContent.includes('2026-12-15'))).toBe(true);
        expect(decNodes.some((n) => n.tag === 'h4')).toBe(true);
        expect(decNodes.some((n) => n.tag === 'script')).toBe(false);

        // 4. window.CookieGateOptions.policy takes precedence over data-policy-element when both are set.
        const precedence = await runCase({
          hostOptions: {
            policy: {
              title: 'JS Policy Wins',
              markdown: '# From JS',
            },
          },
          scriptAttrs: { 'data-policy-element': 'cg-policy-json' },
          elementsById: {
            'cg-policy-json': {
              tagName: 'SCRIPT',
              getAttribute: (k) => (k === 'type' ? 'application/json' : null),
              textContent: JSON.stringify({ title: 'JSON Policy', markdown: '# From JSON' }),
            },
          },
        });
        expect(precedence.api.getState().status).toBe('ready');
        expect(precedence.all.find((n) => n['data-cg-action'] === 'open-policy').textContent).toBe('JS Policy Wins');

        // 5. Missing, non-JSON, invalid JSON, or invalid-policy data-policy-element falls back gracefully to Worker config.
        const missingElement = await runCase({
          scriptAttrs: { 'data-policy-element': 'missing-policy' },
        });
        expect(missingElement.api.getState().status).toBe('ready');
        expect(missingElement.all.some((n) => n.part === 'link link-privacy' && n.href === 'https://site.test/privacy')).toBe(true);

        const wrongTypeElement = await runCase({
          scriptAttrs: { 'data-policy-element': 'cg-policy-js' },
          elementsById: {
            'cg-policy-js': {
              tagName: 'SCRIPT',
              getAttribute: (k) => (k === 'type' ? 'text/javascript' : null),
              textContent: JSON.stringify({ markdown: '# Policy' }),
            },
          },
        });
        expect(wrongTypeElement.api.getState().status).toBe('ready');
        expect(wrongTypeElement.all.some((n) => n.part === 'link link-privacy' && n.href === 'https://site.test/privacy')).toBe(true);

        const malformedJsonFallback = await runCase({
          scriptAttrs: { 'data-policy-element': 'cg-policy-bad' },
          elementsById: {
            'cg-policy-bad': {
              tagName: 'SCRIPT',
              getAttribute: (k) => (k === 'type' ? 'application/json' : null),
              textContent: '{bad json',
            },
          },
          serverOverrides: {
            privacy_policy_url: undefined,
            embedded_privacy_policy: {
              title: 'Worker Fallback Policy',
              last_updated: '2026-12-10',
              body: '# Fallback Heading\n\nFallback body.',
            },
          },
        });
        expect(malformedJsonFallback.api.getState().status).toBe('ready');
        const fallbackBtn = malformedJsonFallback.all.find((n) => n['data-cg-action'] === 'open-policy');
        expect(fallbackBtn.textContent).toBe('Worker Fallback Policy');
        fallbackBtn.click();
        expect(nodes(malformedJsonFallback.shadow).some((n) => n.tag === 'h3')).toBe(true);

        const invalidPolicyFallback = await runCase({
          scriptAttrs: { 'data-policy-element': 'cg-policy-invalid-date' },
          elementsById: {
            'cg-policy-invalid-date': {
              tagName: 'SCRIPT',
              getAttribute: (k) => (k === 'type' ? 'application/json' : null),
              textContent: JSON.stringify({ markdown: '# Policy', lastUpdated: '2025-02-29' }),
            },
          },
        });
        expect(invalidPolicyFallback.api.getState().status).toBe('ready');
        expect(invalidPolicyFallback.all.some((n) => n.part === 'link link-privacy' && n.href === 'https://site.test/privacy')).toBe(true);

        // 6. Setext headings (=== / ---) and _italic_ render cleanly without mangling snake_case identifiers.
        const setext = await runCase({
          hostOptions: {
            policy: {
              title: 'Privacy Policy',
              markdown: 'Privacy Policy\n==============\n\n_Effective December 16, 2026_\n\nSubheading\n----------\n\nUses visit_id and google_analytics with _emphasis_ here.',
            },
          },
        });
        expect(setext.api.getState().status).toBe('ready');
        setext.all.find((n) => n['data-cg-action'] === 'open-policy').click();
        const setextNodes = nodes(setext.shadow);
        expect(setextNodes.some((n) => n.tag === 'h3' && n.childNodes.some((c) => c.textContent === 'Privacy Policy'))).toBe(true);
        expect(setextNodes.some((n) => n.tag === 'h4' && n.childNodes.some((c) => c.textContent === 'Subheading'))).toBe(true);
        expect(setextNodes.some((n) => n.textContent && n.textContent.includes('==='))).toBe(false);
        expect(setextNodes.some((n) => n.textContent && n.textContent.includes('---'))).toBe(false);
        expect(setextNodes.some((n) => n.tag === 'em' && n.textContent === 'Effective December 16, 2026')).toBe(true);
        expect(setextNodes.some((n) => n.tag === 'em' && n.textContent === 'emphasis')).toBe(true);
        expect(setextNodes.some((n) => n.tag === 'em' && n.textContent && n.textContent.includes('id'))).toBe(false);
        expect(setextNodes.some((n) => n.textContent && n.textContent.includes('visit_id and google_analytics'))).toBe(true);
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('renders Markdown pipe tables and inline code in the policy modal without parsing or injecting their content', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          getAttribute(k) { return this[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          showModal() { this.modal = true; },
          close() {},
        });
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const text = (node) => (typeof node.textContent === 'string' ? node.textContent : '') + node.childNodes.map(text).join('');
        const kids = (node, tag) => node.childNodes.filter((n) => n.tag === tag);

        const openPolicy = async (markdown) => {
          const shadow = makeNode();
          const host = makeNode();
          host.attachShadow = () => shadow;
          const window = {
            location: new URL('https://site.test/'),
            addEventListener() {},
            CookieGateOptions: { policy: { title: 'Site Privacy', markdown } },
          };
          const document = {
            documentElement: makeNode(),
            currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
            getElementById: () => null,
            createElement: (tag) => (tag === 'div' && !host.used ? (host.used = true, host) : Object.assign(makeNode(), { tag })),
            createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener() {},
            removeEventListener() {},
            querySelectorAll() { return []; },
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => ({
              id: 'test',
              entity_name: 'CBN Ventures LLC',
              policy_version: '2026-12-21',
              dismissible: true,
              banner: { title: 'Your privacy choices', description: 'Review optional cookies.' },
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
              honor_gpc: true,
              requires_opt_in: true,
              country: 'US',
              region: 'NY',
            }),
          });
          const navigator = {};
          ${script}
          await new Promise((resolve) => setTimeout(resolve, 0));
          const button = nodes(shadow).find((n) => n['data-cg-action'] === 'open-policy');
          button.click();
          const body = nodes(shadow).find((n) => typeof n.class === 'string' && n.class.split(' ').includes('cg-modal-body'));
          return { all: nodes(shadow), body };
        };

        // 1. Inline code renders as <code> with raw text, never parsed for links, bold, or HTML.
        const inline = await openPolicy([
          'Served from ' + '\x60https://crumbs.test/\x60' + ' and ' + '\x60<img src=x onerror=alert(1)>\x60' + '.',
          '',
          'Also ' + '\x60[x](javascript:alert(1))\x60' + ', ' + '\x60[ok](https://ok.test/)\x60' + ', ' + '\x60**not bold**\x60' + ' and ' + '\x60<script>bad()</script>\x60' + ' with a [real](https://real.test/) link.',
          '',
          'Unclosed \x60tick stays literal.',
        ].join('\n'));
        const inlineCode = inline.all.filter((n) => n.tag === 'code');
        expect(inlineCode.map((n) => n.textContent)).toEqual([
          'https://crumbs.test/',
          '<img src=x onerror=alert(1)>',
          '[x](javascript:alert(1))',
          '[ok](https://ok.test/)',
          '**not bold**',
          '<script>bad()</script>',
        ]);
        expect(inlineCode.every((n) => n.childNodes.length === 0)).toBe(true);
        expect(inline.all.some((n) => n.tag === 'img' || n.tag === 'script')).toBe(false);
        expect(inline.all.some((n) => n.tag === 'strong' && n.textContent === 'not bold')).toBe(false);
        expect(inline.all.filter((n) => n.tag === 'a').map((n) => n.href)).toEqual(['https://real.test/']);
        expect(inline.all.some((n) => n.tag === 'p' && text(n) === 'Unclosed \x60tick stays literal.')).toBe(true);

        // 2. Pipe tables: header, alignment, escaped pipes, inline formatting in cells, padded and trimmed rows.
        const table = await openPolicy([
          'Intro paragraph.',
          '',
          '| Tag | Provider | Storage |',
          '|:----|:-------:|------:|',
          '| GA4 | **Google LLC** | \x60_ga\x60, \x60_ga_*\x60 cookies |',
          '| a \\| b | [Docs](https://docs.test/) | <script>bad()</script> |',
          '| short |',
          '| x | y | z | extra |',
          '| \x60a\\|b\x60 | [js](javascript:alert(1)) | <img src=x onerror=alert(1)> |',
          '',
          'A | B',
          '--- | ---',
          '1 | 2',
          '',
          'Just a | pipe without a delimiter row.',
          '',
          '| one | two |',
          '|---|',
          '| mismatched | delimiter |',
          '',
          '| bad | marks |',
          '| --- | -x- |',
          '',
          'Setext stays a heading',
          '---',
          'Paragraph right before a table.',
          '| Empty | Cells |',
          '| --- | --- |',
          '|  | filled |',
          '## Heading | with pipe ends the table',
          '- bullet | with pipe',
          '',
          'After the tables.',
          '',
          '| End | Of | File |',
          '| - | - | - |',
          '| 1 | 2 | 3 |',
        ].join('\n'));
        expect(table.all.some((n) => n.tag === 'img' || n.tag === 'script')).toBe(false);
        expect(table.all.filter((n) => n.tag === 'a').map((n) => n.href)).toEqual(['https://docs.test/']);

        const wraps = kids(table.body, 'div').filter((n) => n.class === 'cg-table-wrap');
        expect(wraps.length).toBe(4);
        expect(wraps.every((n) => n.tabindex === '0' && n.role === 'group')).toBe(true);
        expect(wraps.map((n) => n['aria-label'])).toEqual(['Tag, Provider, Storage', 'A, B', 'Empty, Cells', 'End, Of, File']);
        const tables = wraps.map((w) => kids(w, 'table')[0]);
        expect(tables.every(Boolean)).toBe(true);

        const first = tables[0];
        const headRow = kids(kids(first, 'thead')[0], 'tr')[0];
        const headCells = kids(headRow, 'th');
        expect(headCells.map(text)).toEqual(['Tag', 'Provider', 'Storage']);
        expect(headCells.map((n) => n.class)).toEqual(['cg-align-left', 'cg-align-center', 'cg-align-right']);
        expect(headCells.every((n) => n.scope === 'col')).toBe(true);
        const rows = kids(kids(first, 'tbody')[0], 'tr');
        expect(rows.length).toBe(5);
        expect(rows.every((r) => kids(r, 'td').length === 3)).toBe(true);
        expect(rows.map((r) => kids(r, 'td').map((n) => n.class))).toEqual(rows.map(() => ['cg-align-left', 'cg-align-center', 'cg-align-right']));
        const cells = rows.map((r) => kids(r, 'td'));
        expect(cells[0][1].childNodes.some((n) => n.tag === 'strong' && n.textContent === 'Google LLC')).toBe(true);
        expect(cells[0][2].childNodes.filter((n) => n.tag === 'code').map((n) => n.textContent)).toEqual(['_ga', '_ga_*']);
        expect(text(cells[0][2])).toBe('_ga, _ga_* cookies');
        expect(text(cells[1][0])).toBe('a | b');
        expect(cells[1][1].childNodes.some((n) => n.tag === 'a' && n.href === 'https://docs.test/' && n.textContent === 'Docs' && n.rel === 'noopener noreferrer')).toBe(true);
        expect(text(cells[1][2])).toBe('<script>bad()</script>');
        expect(cells[2].map(text)).toEqual(['short', '', '']);
        expect(cells[3].map(text)).toEqual(['x', 'y', 'z']);
        expect(cells[4][0].childNodes.filter((n) => n.tag === 'code').map((n) => n.textContent)).toEqual(['a|b']);
        expect(text(cells[4][1])).toBe('[js](javascript:alert(1))');
        expect(text(cells[4][2])).toBe('<img src=x onerror=alert(1)>');

        const second = tables[1];
        expect(kids(kids(kids(second, 'thead')[0], 'tr')[0], 'th').map(text)).toEqual(['A', 'B']);
        expect(kids(kids(kids(second, 'thead')[0], 'tr')[0], 'th').every((n) => n.class === undefined)).toBe(true);
        expect(kids(kids(second, 'tbody')[0], 'tr').map((r) => kids(r, 'td').map(text))).toEqual([['1', '2']]);

        const third = tables[2];
        expect(kids(kids(third, 'tbody')[0], 'tr').map((r) => kids(r, 'td').map(text))).toEqual([['', 'filled']]);

        const fourth = tables[3];
        expect(kids(kids(kids(fourth, 'thead')[0], 'tr')[0], 'th').map(text)).toEqual(['End', 'Of', 'File']);
        expect(kids(kids(fourth, 'tbody')[0], 'tr').map((r) => kids(r, 'td').map(text))).toEqual([['1', '2', '3']]);

        expect(kids(table.body, 'h4').map(text)).toEqual(['Setext stays a heading', 'Heading | with pipe ends the table']);
        expect(kids(kids(table.body, 'ul')[0], 'li').map(text)).toEqual(['bullet | with pipe']);

        // 3. Size caps: over 32 columns is not a table, body rows stop at 300, and adversarial delimiter lines stay fast.
        const wide = Array.from({ length: 33 }, (_, n) => 'c' + n);
        const startedAt = Date.now();
        const capped = await openPolicy([
          '| ' + wide.join(' | ') + ' |',
          '|' + wide.map(() => '---').join('|') + '|',
          '',
          '| a | b |',
          '|---|---|',
          ...Array.from({ length: 305 }, (_, n) => '| r' + n + ' | x |'),
          '',
          '| slow |',
          '|' + ' '.repeat(200000) + 'x|',
        ].join('\n'));
        expect(Date.now() - startedAt < 2000).toBe(true);
        const cappedWraps = kids(capped.body, 'div').filter((n) => n.class === 'cg-table-wrap');
        expect(cappedWraps.length).toBe(1);
        expect(kids(kids(kids(cappedWraps[0], 'table')[0], 'tbody')[0], 'tr').length).toBe(300);
        expect(kids(capped.body, 'p').map(text).slice(2, 7)).toEqual(['| r300 | x |', '| r301 | x |', '| r302 | x |', '| r303 | x |', '| r304 | x |']);

        const paragraphs = kids(table.body, 'p').map(text);
        expect(paragraphs).toEqual([
          'Intro paragraph.',
          'Just a | pipe without a delimiter row.',
          '| one | two |',
          '|---|',
          '| mismatched | delimiter |',
          '| bad | marks |',
          '| --- | -x- |',
          'Paragraph right before a table.',
          'After the tables.',
        ]);
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('renders plain mailto links in the policy modal without a new tab and rejects unsafe schemes and mailto header injection', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          getAttribute(k) { return this[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          showModal() { this.modal = true; },
          close() {},
        });
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const text = (node) => (typeof node.textContent === 'string' ? node.textContent : '') + node.childNodes.map(text).join('');
        const kids = (node, tag) => node.childNodes.filter((n) => n.tag === tag);

        const openPolicy = async (markdown) => {
          const shadow = makeNode();
          const host = makeNode();
          host.attachShadow = () => shadow;
          const window = {
            location: new URL('https://site.test/'),
            addEventListener() {},
            CookieGateOptions: { policy: { title: 'Site Privacy', markdown } },
          };
          const document = {
            documentElement: makeNode(),
            currentScript: { getAttribute: (k) => (k === 'data-banner-id' ? 'test' : null) },
            getElementById: () => null,
            createElement: (tag) => (tag === 'div' && !host.used ? (host.used = true, host) : Object.assign(makeNode(), { tag })),
            createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener() {},
            removeEventListener() {},
            querySelectorAll() { return []; },
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => ({
              id: 'test',
              entity_name: 'CBN Ventures LLC',
              policy_version: '2026-12-21',
              dismissible: true,
              banner: { title: 'Your privacy choices', description: 'Review optional cookies.' },
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
              honor_gpc: true,
              requires_opt_in: true,
              country: 'US',
              region: 'NY',
            }),
          });
          const navigator = {};
          ${script}
          await new Promise((resolve) => setTimeout(resolve, 0));
          const button = nodes(shadow).find((n) => n['data-cg-action'] === 'open-policy');
          button.click();
          const body = nodes(shadow).find((n) => typeof n.class === 'string' && n.class.split(' ').includes('cg-modal-body'));
          return { all: nodes(shadow), body };
        };

        // 1. Plain addresses render as mailto links in paragraphs, lists, and table cells, with no target.
        const safe = await openPolicy([
          'Email [privacy@cbnventures.io](mailto:privacy@cbnventures.io) or [Support](MAILTO:Help.Desk+cg@mail.example.co.uk).',
          '',
          '- [List <b>link</b>](mailto:list@example.com)',
          '',
          '| Contact | Address |',
          '| --- | --- |',
          '| Privacy | [privacy@cbnventures.io](mailto:privacy@cbnventures.io) |',
        ].join('\n'));
        const links = safe.all.filter((n) => n.tag === 'a');
        expect(links.map((n) => n.href)).toEqual([
          'mailto:privacy@cbnventures.io',
          'mailto:Help.Desk+cg@mail.example.co.uk',
          'mailto:list@example.com',
          'mailto:privacy@cbnventures.io',
        ]);
        expect(links.map((n) => n.textContent)).toEqual(['privacy@cbnventures.io', 'Support', 'List <b>link</b>', 'privacy@cbnventures.io']);
        expect(links.every((n) => n.childNodes.length === 0)).toBe(true);
        expect(links.every((n) => n.target === undefined)).toBe(true);
        expect(links.every((n) => n.rel === 'noopener noreferrer' && n.className === 'cg-link')).toBe(true);
        expect(safe.all.some((n) => n.tag === 'b')).toBe(false);
        const tableWrap = kids(safe.body, 'div').find((n) => n.class === 'cg-table-wrap');
        const cell = kids(kids(kids(tableWrap, 'table')[0], 'tbody')[0], 'tr').map((r) => kids(r, 'td'))[0][1];
        expect(cell.childNodes.some((n) => n.tag === 'a' && n.href === 'mailto:privacy@cbnventures.io' && n.target === undefined)).toBe(true);

        // 2. https links still open in a new tab.
        const https = await openPolicy('[Site](https://site.test/) and [Mail](mailto:a@b.co)');
        expect(https.all.filter((n) => n.tag === 'a').map((n) => [n.href, n.target])).toEqual([['https://site.test/', '_blank'], ['mailto:a@b.co', undefined]]);

        // 3. Unsafe schemes and mailto header injection stay as plain text.
        const unsafe = [
          '[js](javascript:alert(1))',
          '[js2](JaVaScRiPt:alert)',
          '[data](data:text/html,hi)',
          '[vb](vbscript:msgbox)',
          '[tel](tel:+15555550100)',
          '[http](http://site.test/)',
          '[bcc](mailto:a@b.co?bcc=evil@x.co)',
          '[subject](mailto:a@b.co?subject=Hi)',
          '[cc](mailto:a@b.co&cc=evil@x.co)',
          '[lf](mailto:a@b.co%0Abcc:evil@x.co)',
          '[cr](mailto:a@b.co%0D%0Abcc:evil@x.co)',
          '[pct](mailto:a%40b.co)',
          '[two](mailto:a@b.co,evil@x.co)',
          '[semi](mailto:a@b.co;evil@x.co)',
          '[noat](mailto:privacy)',
          '[empty](mailto:)',
          '[nodomain](mailto:a@)',
          '[notld](mailto:a@localhost)',
          '[slashes](mailto://a@b.co)',
          '[quote](mailto:a"b@c.co)',
          '[angle](mailto:<a@b.co>)',
          '[hash](mailto:a@b.co#x)',
          '[js-in-mailto](mailto:javascript:alert@x.co)',
          '[long](mailto:' + 'a'.repeat(65) + '@b.co)',
          '[toolong](mailto:' + 'a'.repeat(64) + '@' + ['b', 'c', 'd'].map((c) => c.repeat(63)).join('.') + '.co)',
          '[label](mailto:a@' + 'b'.repeat(64) + '.co)',
          '[dot](mailto:a@b.co.)',
        ];
        const rejected = await openPolicy(unsafe.join(' '));
        expect(rejected.all.some((n) => n.tag === 'a')).toBe(false);
        expect(kids(rejected.body, 'p').map(text)).toEqual([unsafe.join(' ')]);

        // 4. A raw newline cannot sit inside a link target, so it never becomes a link.
        const newline = await openPolicy('[nl](mailto:a@b.co\nbcc:evil@x.co)');
        expect(newline.all.some((n) => n.tag === 'a')).toBe(false);
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('renders safe same-origin root-relative Markdown links in the embedded policy modal and rejects unsafe paths and origins', async () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const makeNode = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n), 1); },
          setAttribute(k, v) { this[k] = v; },
          getAttribute(k) { return this[k] ?? null; },
          addEventListener(k, v) { this[k] = v; },
          focus() { this.focused = true; },
          showModal() { this.modal = true; },
          close() {},
        });
        const nodes = (node) => [node, ...node.childNodes.flatMap(nodes)];
        const text = (node) => (typeof node.textContent === 'string' ? node.textContent : '') + node.childNodes.map(text).join('');
        const kids = (node, tag) => node.childNodes.filter((n) => n.tag === tag);

        const openPolicy = async (markdown, opts = {}) => {
          const mode = opts.mode ?? 'option';
          const location = opts.location ?? new URL('https://bsl.cbnventures.io/');
          const origin = Object.prototype.hasOwnProperty.call(opts, 'origin') ? opts.origin : location.origin;
          const shadow = makeNode();
          const host = makeNode();
          host.attachShadow = () => shadow;
          const policyScriptEl = mode === 'declarative' ? {
            tagName: 'SCRIPT',
            getAttribute: (k) => (k === 'type' ? 'application/json' : null),
            textContent: JSON.stringify({
              title: 'Website Privacy Addendum',
              lastUpdated: '2026-12-25',
              markdown,
            }),
          } : null;
          const window = {
            origin,
            location,
            addEventListener() {},
            CookieGateOptions: mode === 'option' ? { policy: { title: 'Website Privacy Addendum', markdown } } : {},
          };
          const document = {
            documentElement: makeNode(),
            currentScript: {
              getAttribute: (k) => {
                if (k === 'data-banner-id') return 'test';
                if (k === 'data-policy-element' && mode === 'declarative') return 'cookiegate-policy';
                return null;
              },
            },
            getElementById: (id) => (id === 'cookiegate-policy' ? policyScriptEl : null),
            createElement: (tag) => (tag === 'div' && !host.used ? (host.used = true, host) : Object.assign(makeNode(), { tag })),
            createTextNode: (textContent) => Object.assign(makeNode(), { textContent }),
            body: makeNode(),
            addEventListener() {},
            removeEventListener() {},
            querySelectorAll() { return []; },
          };
          const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
          const fetch = async () => ({
            ok: true,
            json: async () => ({
              id: 'test',
              entity_name: 'CBN Ventures LLC',
              policy_version: '2026-12-25',
              dismissible: true,
              banner: { title: 'Your privacy choices', description: 'Review optional cookies.' },
              tags: [{ key: 'google_analytics', label: 'Google Analytics', description: 'Analytics.' }],
              honor_gpc: true,
              requires_opt_in: true,
              country: 'US',
              region: 'NY',
              ...(mode === 'config' ? {
                embedded_privacy_policy: {
                  title: 'Website Privacy Addendum',
                  last_updated: '2026-12-25',
                  body: markdown,
                },
              } : {}),
            }),
          });
          const navigator = {};
          ${script}
          await new Promise((resolve) => setTimeout(resolve, 0));
          const button = nodes(shadow).find((n) => n['data-cg-action'] === 'open-policy');
          button.click();
          const body = nodes(shadow).find((n) => typeof n.class === 'string' && n.class.split(' ').includes('cg-modal-body'));
          return { all: nodes(shadow), body, links: nodes(shadow).filter((n) => n.tag === 'a') };
        };

        // 1. Exact live bsl.cbnventures.io regression across declarative JSON script, CookieGateOptions.policy, and Worker config embedded policy.
        const bslParagraph = 'This Addendum covers the website only. The Branded Short Links app has its own [App Privacy Policy Addendum](/privacy-policy/), which this Addendum does not change.';
        for (const mode of ['declarative', 'option', 'config']) {
          const rendered = await openPolicy(bslParagraph, { mode });
          expect(rendered.links.map((n) => [n.href, n.target, n.rel, n.className, n.textContent])).toEqual([
            ['https://bsl.cbnventures.io/privacy-policy/', '_blank', 'noopener noreferrer', 'cg-link', 'App Privacy Policy Addendum'],
          ]);
          const para = kids(rendered.body, 'p').find((n) => text(n).includes('This Addendum covers the website only.'));
          expect(text(para)).toBe('This Addendum covers the website only. The Branded Short Links app has its own App Privacy Policy Addendum, which this Addendum does not change.');
        }

        // 2. Root-relative links work alongside https:// and mailto:, query/hash, lists, tables, bold/italic, and inline code.
        const mixed = await openPolicy([
          'Read [App Privacy Policy Addendum](/privacy-policy/), [Docs](/docs/privacy?tab=1#section), [General Policy](https://www.cbnventures.io/privacy/), or [privacy@cbnventures.io](mailto:privacy@cbnventures.io).',
          '',
          '- **Important:** See [Home](/) and _also_ ' + '\x60[raw](/privacy-policy/)\x60' + '.',
          '',
          '| Policy | Link |',
          '| --- | --- |',
          '| App | [App Policy](/privacy-policy/?ref=table#top) |',
        ].join('\n'));
        expect(mixed.links.map((n) => [n.href, n.target, n.rel, n.className, n.textContent])).toEqual([
          ['https://bsl.cbnventures.io/privacy-policy/', '_blank', 'noopener noreferrer', 'cg-link', 'App Privacy Policy Addendum'],
          ['https://bsl.cbnventures.io/docs/privacy?tab=1#section', '_blank', 'noopener noreferrer', 'cg-link', 'Docs'],
          ['https://www.cbnventures.io/privacy/', '_blank', 'noopener noreferrer', 'cg-link', 'General Policy'],
          ['mailto:privacy@cbnventures.io', undefined, 'noopener noreferrer', 'cg-link', 'privacy@cbnventures.io'],
          ['https://bsl.cbnventures.io/', '_blank', 'noopener noreferrer', 'cg-link', 'Home'],
          ['https://bsl.cbnventures.io/privacy-policy/?ref=table#top', '_blank', 'noopener noreferrer', 'cg-link', 'App Policy'],
        ]);
        expect(mixed.all.filter((n) => n.tag === 'code').map((n) => n.textContent)).toEqual(['[raw](/privacy-policy/)']);

        // 3. Rejects protocol-relative, backslash, whitespace, control characters, dot-segment protocol tricks, and unsafe schemes.
        const unsafe = [
          '[proto](//evil.com)',
          '[triple](///evil.com)',
          '[bslash](/\\evil.com)',
          '[midbslash](/foo\\bar)',
          '[dotproto](/.//evil.com)',
          '[dotdotproto](/..//evil.com)',
          '[space](/foo bar)',
          '[tab](/foo\tbar)',
          '[nul](/foo\x00bar)',
          '[ctrl](/foo\x1fbar)',
          '[del](/foo\x7fbar)',
          '[js](javascript:alert(1))',
          '[data](data:text/html,hi)',
          '[http](http://example.com/privacy)',
          '[creds](//user:pass@evil.com)',
        ];
        const rejected = await openPolicy(unsafe.join(' '));
        expect(rejected.links).toEqual([]);
        expect(kids(rejected.body, 'p').map(text)).toEqual([unsafe.join(' ')]);

        // 4. Rejects root-relative links on opaque, sandboxed-iframe, mismatched, missing, or non-http(s) origins.
        for (const badOrigin of ['null', 'file://']) {
          const opaque = await openPolicy('[App](/privacy-policy/) and [External](https://example.com/)', {
            location: { href: badOrigin === 'null' ? 'about:blank' : 'file:///index.html', origin: badOrigin },
          });
          expect(opaque.links.map((n) => n.href)).toEqual(['https://example.com/']);
          expect(text(opaque.body)).toContain('[App](/privacy-policy/)');
        }
        for (const sandboxOrigin of ['null', 'https://other.example.com', undefined]) {
          const sandboxed = await openPolicy('[App](/privacy-policy/) and [External](https://example.com/)', {
            location: new URL('https://bsl.cbnventures.io/'),
            origin: sandboxOrigin,
          });
          expect(sandboxed.links.map((n) => n.href)).toEqual(['https://example.com/']);
          expect(text(sandboxed.body)).toContain('[App](/privacy-policy/)');
        }
      })()
    `, {
      URL,
      setTimeout,
      expect,
    });

    return;
  });

  it('styles policy tables and inline code from the existing theme tokens with a horizontal scroll wrapper', () => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    expect(script).toContain('.cg-modal-body { overflow-y: auto; flex: 1 1 auto; font-size: 14px; line-height: 1.65; color: var(--cg-muted, var(--_cg-muted)); margin-top: 7px; margin-inline: -6px; padding-block: 5px; padding-inline: 6px 10px; scroll-padding-block: 8px; }');

    expect(script).toContain('.cg-modal-body .cg-table-wrap { overflow-x: auto; overscroll-behavior-x: contain; margin: 0 0 12px; border: 1px solid var(--cg-border, var(--_cg-border));');

    expect(script).toContain('.cg-modal-body th, .cg-modal-body td { min-width: 7em;');

    expect(script).toContain('border-bottom: 1px solid var(--cg-border, var(--_cg-border)); border-inline-end: 1px solid var(--cg-border, var(--_cg-border)); }');

    expect(script).toContain('.cg-modal-body th { color: var(--cg-fg, var(--_cg-fg)); font-weight: 600; background: var(--cg-surface, var(--_cg-surface)); }');

    expect(script).toContain('.cg-modal-body code { font-family: ui-monospace,');

    expect(script).toContain('.cg-modal-body .cg-align-left { text-align: start; } .cg-modal-body .cg-align-center { text-align: center; } .cg-modal-body .cg-align-right { text-align: end; }');

    expect(script).toContain('overscroll-behavior-x: contain;');

    expect(script).toContain('.cg-modal-body .cg-table-wrap:focus-visible { outline: var(--cg-focus-width, 3px) solid var(--cg-focus, var(--cg-accent, var(--_cg-focus))); outline-offset: calc(-1 * var(--cg-focus-width, 3px)); }');

    return;
  });

  it.each([
    'fresh',
    'fresh-mandatory',
    'region',
    'off',
    'stored',
    'gpc',
    'webdriver',
    'dismissed',
    'reset',
    'storage-cleared',
    'blocked-route',
    'gpc-reset',
    'rate-limited',
    'unknown-location',
    'no-path',
  ])('sends one pseudonymous banner_shown event per page view only when allowed (%s)', async (scenario) => {
    const script: Worker_BannerScriptTest_Script = renderBannerScript('https://consent.example.com');

    await runInNewContext(String.raw`
      (async function () {
        const tree = () => ({
          childNodes: [],
          get firstChild() { return this.childNodes[0]; },
          appendChild(n) { this.childNodes.push(n); },
          removeChild(n) { this.childNodes.splice(this.childNodes.indexOf(n),1); },
          setAttribute(k,v) { this[k]=v; },
          getAttribute(k) { return this[k] ?? null; },
          addEventListener(k,v) { this[k]=v; },
          focus() {},
          attachShadow() { return shadow; },
          showModal() { this.modal=true; },
          close() {},
        });
        const shadow = tree();
        const nodes = node => [node, ...node.childNodes.flatMap(nodes)];
        const action = key => nodes(shadow).find(n => n['data-cg-action']===key);
        const config = {
          id:'test', policy_version:'1', banner:{}, tags:[{key:'google_analytics'}],
          honor_gpc:true, requires_opt_in:scenario==='region', country:'US', region:'NY',
          reject_all:'always', dismissible:scenario!=='fresh-mandatory',
          log_banner_shown:scenario!=='off', log_banner_shown_path:scenario!=='no-path'
        };
        // An older Worker or an unknown location may leave requires_opt_in out; treat that as opt-in.
        if (scenario==='unknown-location') delete config.requires_opt_in;
        const requests = [];
        const location = new URL('https://site.test/pricing/plans?email=me%40example.com#top');
        const navigator = {globalPrivacyControl:scenario==='gpc' || scenario==='gpc-reset', webdriver:scenario==='webdriver'};
        const events = {};
        const window = {
          location, history:{pushState() {}, replaceState() {}}, addEventListener(k,v) { events[k]=v; },
          CookieGateOptions:scenario==='blocked-route' ? {disabledUrls:['/pricing/plans']} : {}
        };
        const document = {
          currentScript:{getAttribute:k => k==='data-banner-id'?'test':null},
          createElement:tag => Object.assign(tree(),{tag}),
          createTextNode:textContent => Object.assign(tree(),{textContent}),
          body:tree(), addEventListener(){}, removeEventListener(){},
          querySelectorAll(){return [];}
        };
        let saved = ['stored','reset','storage-cleared'].includes(scenario) ? JSON.stringify({consent_id:'abc',policy_version:'1',decided:true,decided_at:new Date().toISOString(),choices:{google_analytics:true}}) : null;
        const writes = [];
        const localStorage = {getItem:()=>saved,setItem:(k,v)=>{writes.push(v);saved=v;},removeItem:()=>{saved=null;}};
        const fetch = async (url,opts) => {
          requests.push([url,opts]);
          // A rate-limited Worker answers 429; the banner must behave exactly the same for the visitor.
          if (scenario==='rate-limited' && opts && opts.method==='POST') return {ok:false,status:429,json:async()=>({status:'error',message:'Too many requests'})};
          return {ok:true,json:async()=>config};
        };
        ${script}
        const api = window.CookieGate;
        await new Promise(resolve=>setTimeout(resolve,0));
        const shownRequests = () => requests.filter(([url])=>url==='https://consent.example.com/v1/banner-shown');
        const consentPosts = () => requests.filter(([url])=>url==='https://consent.example.com/v1/consent').map(([,opts])=>JSON.parse(opts.body));
        if (scenario==='gpc-reset') {
          // GPC applied the default before any view was sent; a reset with GPC switched off must not count a new view.
          navigator.globalPrivacyControl = false;
          config.honor_gpc = false;
          api.resetConsent();
          expect(nodes(shadow).some(n => n['data-cg-action']==='accept-all')).toBe(true);
          expect(shownRequests()).toHaveLength(0);
          return;
        }
        if (scenario==='reset' || scenario==='storage-cleared') {
          // A saved choice was made earlier; clearing it must never resend that choice's ID as a new view.
          if (scenario==='reset') api.resetConsent();
          else { saved = null; events.storage({key:null}); }
          expect(nodes(shadow).some(n => n['data-cg-action']==='accept-all')).toBe(true);
          expect(shownRequests()).toHaveLength(0);
          return;
        }
        if (scenario==='blocked-route') {
          // Pages listed in disabledUrls still show the banner, but their path is never sent.
          expect(nodes(shadow).some(n => n['data-cg-action']==='accept-all')).toBe(true);
          api.refresh();
          expect(shownRequests()).toHaveLength(0);
          return;
        }
        if (scenario==='dismissed') {
          expect(shownRequests()).toHaveLength(1);
          action('dismiss').click();
          api.openPreferences();
          api.refresh();
          expect(shownRequests()).toHaveLength(1);
          return;
        }
        if (scenario==='region' || scenario==='unknown-location') {
          // Opt-in regions (EU/EEA, UK, CH, QC, CA, PA, ...) never get a pre-choice view event.
          expect(nodes(shadow).some(n => n['data-cg-action']==='accept-all')).toBe(true);
          if (scenario==='region') expect(consentPosts()).toMatchObject([{method:'default', reason:'region'}]);
          api.openPreferences();
          api.refresh();
          expect(shownRequests()).toHaveLength(0);
          return;
        }
        if (['off','stored','gpc','webdriver'].includes(scenario)) {
          api.openPreferences();
          api.refresh();
          expect(shownRequests()).toHaveLength(0);
          return;
        }
        expect(shownRequests()).toHaveLength(1);
        const [url, opts] = shownRequests()[0];
        expect(opts.method).toBe('POST');
        expect(opts.keepalive).toBe(true);
        expect(opts.credentials).toBe('omit');
        expect(opts.referrerPolicy).toBe('no-referrer');
        expect(opts.headers['Content-Type']).toBe('text/plain;charset=UTF-8');
        const body = JSON.parse(opts.body);
        if (scenario==='no-path') {
          expect(Object.keys(body).sort()).toEqual(['banner_id','consent_id','event','policy_version','recorded_at']);
        } else {
          expect(Object.keys(body).sort()).toEqual(['banner_id','consent_id','event','page_path','policy_version','recorded_at']);
          expect(body.page_path).toBe('/pricing/plans');
        }
        expect(body).toMatchObject({event:'banner_shown', banner_id:'test', policy_version:'1'});
        expect(body.consent_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
        // Nothing is stored before a choice; the ID lives in memory only.
        expect(writes).toHaveLength(0);
        expect(saved).toBeNull();
        api.openPreferences();
        api.refresh();
        expect(shownRequests()).toHaveLength(1);
        action('reject-all').click();
        expect(consentPosts().at(-1)).toMatchObject({method:'reject-all', consent_id:body.consent_id});
        expect(JSON.parse(saved).consent_id).toBe(body.consent_id);
        await new Promise(resolve=>setTimeout(resolve,0));
        expect(api.getState().decided).toBe(true);
        expect(api.getState().status).toBe('ready');
        expect(nodes(shadow).some(n => n['data-cg-action']==='accept-all')).toBe(false);
        api.openPreferences();
        expect(shownRequests()).toHaveLength(1);
      })();
    `, {
      expect,
      URL,
      setTimeout,
      scenario,
    });

    return;
  });

  return;
});
