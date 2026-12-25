import { runInNewContext } from 'node:vm';

import {
  describe,
  expect,
  it,
} from 'vitest';

import { policyMarkdownRendererSource } from './policy-markdown.js';

import type { Worker_PolicyMarkdownTest_Source } from '../types/worker/policy-markdown.test.d.ts';

describe('policyMarkdownRendererSource', () => {
  it('renders safe same-origin root-relative links only when explicitly enabled and rejects unsafe paths and origins', () => {
    const source: Worker_PolicyMarkdownTest_Source = policyMarkdownRendererSource;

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

        const render = (markdown, { allowRelativeLinks, win, baseURI } = {}) => {
          const root = makeNode('div');
          const document = {
            baseURI: baseURI ?? 'https://bsl.cbnventures.io/',
            createElement: (tag) => makeNode(tag),
            createTextNode: (textContent) => Object.assign(makeNode(undefined), { textContent }),
          };
          const runner = new Function('document', 'window', 'URL', source + '\nreturn { append: function (parent, body, headingOffset, allow) { appendMarkdown(parent, body, headingOffset, allow); }, isSafeHttpsUrl: isSafeHttpsUrl };');
          const api = runner(document, win, URL);
          api.append(root, markdown, 2, allowRelativeLinks);
          return {
            root,
            all: nodes(root),
            links: nodes(root).filter((n) => n.tag === 'a'),
            isSafeHttpsUrl: api.isSafeHttpsUrl,
          };
        };

        const httpsWindow = { origin: 'https://bsl.cbnventures.io', location: new URL('https://bsl.cbnventures.io/docs/overview') };
        const httpWindow = { origin: 'http://localhost:3000', location: new URL('http://localhost:3000/docs/overview') };

        // 1. Default and non-true allowRelativeLinks values keep root-relative links as plain text.
        const sample = 'The app has its own [App Privacy Policy Addendum](/privacy-policy/), plus [General](https://www.cbnventures.io/privacy/) and [Email](mailto:privacy@cbnventures.io).';
        for (const flag of [undefined, false, 1, 'true', {}]) {
          const disabled = render(sample, { allowRelativeLinks: flag, win: httpsWindow });
          expect(disabled.links.map((n) => [n.href, n.target, n.textContent])).toEqual([
            ['https://www.cbnventures.io/privacy/', '_blank', 'General'],
            ['mailto:privacy@cbnventures.io', undefined, 'Email'],
          ]);
          expect(text(disabled.root)).toContain('[App Privacy Policy Addendum](/privacy-policy/)');
        }

        // 2. When enabled, safe root-relative paths resolve against http(s) window.location.origin and open in a new tab.
        const enabled = render([
          'This Addendum covers the website only. The Branded Short Links app has its own [App Privacy Policy Addendum](/privacy-policy/), which this Addendum does not change.',
          '',
          'See [Home](/), [Docs](/docs/privacy?tab=1#section), [External](https://example.com/privacy), and [Mail](mailto:privacy@cbnventures.io).',
          '',
          'Order check: [First](https://first.test/) then [Rel](/second) then [Third](https://third.test/) then [Rel2](/fourth#top).',
          '',
          '- Bullet [App Policy](/privacy-policy/) and **bold** and _italic_ and ' + '\x60[code](/not-a-link)\x60',
          '',
          '| [Header Link](/header-path) | Details |',
          '| --- | --- |',
          '| [Cell <b>Link</b>](/cell-path?a=1) | [Mail](mailto:a@b.co) |',
        ].join('\n'), { allowRelativeLinks: true, win: httpsWindow });

        expect(enabled.links.map((n) => [n.href, n.target, n.rel, n.className, n.textContent])).toEqual([
          ['https://bsl.cbnventures.io/privacy-policy/', '_blank', 'noopener noreferrer', 'cg-link', 'App Privacy Policy Addendum'],
          ['https://bsl.cbnventures.io/', '_blank', 'noopener noreferrer', 'cg-link', 'Home'],
          ['https://bsl.cbnventures.io/docs/privacy?tab=1#section', '_blank', 'noopener noreferrer', 'cg-link', 'Docs'],
          ['https://example.com/privacy', '_blank', 'noopener noreferrer', 'cg-link', 'External'],
          ['mailto:privacy@cbnventures.io', undefined, 'noopener noreferrer', 'cg-link', 'Mail'],
          ['https://first.test/', '_blank', 'noopener noreferrer', 'cg-link', 'First'],
          ['https://bsl.cbnventures.io/second', '_blank', 'noopener noreferrer', 'cg-link', 'Rel'],
          ['https://third.test/', '_blank', 'noopener noreferrer', 'cg-link', 'Third'],
          ['https://bsl.cbnventures.io/fourth#top', '_blank', 'noopener noreferrer', 'cg-link', 'Rel2'],
          ['https://bsl.cbnventures.io/privacy-policy/', '_blank', 'noopener noreferrer', 'cg-link', 'App Policy'],
          ['https://bsl.cbnventures.io/header-path', '_blank', 'noopener noreferrer', 'cg-link', 'Header Link'],
          ['https://bsl.cbnventures.io/cell-path?a=1', '_blank', 'noopener noreferrer', 'cg-link', 'Cell <b>Link</b>'],
          ['mailto:a@b.co', undefined, 'noopener noreferrer', 'cg-link', 'Mail'],
        ]);
        expect(enabled.all.some((n) => n.tag === 'b')).toBe(false);
        expect(enabled.all.filter((n) => n.tag === 'code').map((n) => n.textContent)).toEqual(['[code](/not-a-link)']);

        // 3. Works on local http: origins such as http://localhost:3000.
        const localHttp = render('See [Local](/privacy-policy/).', { allowRelativeLinks: true, win: httpWindow });
        expect(localHttp.links.map((n) => [n.href, n.target])).toEqual([
          ['http://localhost:3000/privacy-policy/', '_blank'],
        ]);

        // 4. Rejects unsafe paths even when allowRelativeLinks is true.
        const unsafePaths = [
          '[proto](//evil.com)',
          '[proto-path](//evil.com/privacy)',
          '[triple](///evil.com)',
          '[creds](//user:pass@evil.com)',
          '[bslash](/\\evil.com)',
          '[bslash-mid](/foo\\bar)',
          '[bslash-combo](/\\/evil.com)',
          '[dot-proto](/.//evil.com)',
          '[dotdot-proto](/..//evil.com)',
          '[nested-dotdot](/a/..//evil.com)',
          '[pct-dot](/%2e//evil.com)',
          '[pct-dotdot](/%2e%2e//evil.com)',
          '[pct-mixed](/a/.%2E//evil.com)',
          '[https-userpass](https://user:pass@example.com)',
          '[https-spoof](https://bsl.cbnventures.io@evil.com/privacy)',
          '[https-passonly](https://:secret@example.com/privacy)',
          '[https-nul](https://example.com/\x00foo)',
          '[https-ctrl](https://example.com/\x1ffoo)',
          '[https-del](https://example.com/\x7ffoo)',
          '[https-c1](https://example.com/\x85foo)',
          '[space](/foo bar)',
          '[tab](/foo\tbar)',
          '[tab-proto](/\t/evil.com)',
          '[nul](/foo\x00bar)',
          '[us](/foo\x1fbar)',
          '[del](/foo\x7fbar)',
          '[c1](/foo\x85bar)',
          '[js](javascript:alert(1))',
          '[data](data:text/html,<script>alert(1)</script>)',
          '[vbs](vbscript:msgbox(1))',
          '[http](http://example.com/privacy)',
          '[http-same](http://bsl.cbnventures.io/privacy)',
          '[bare](privacy-policy/)',
          '[dot](./privacy-policy/)',
          '[dotdot](../privacy-policy/)',
          '[query](?tab=1)',
          '[hash](#section)',
        ];
        const rejected = render(unsafePaths.join(' '), { allowRelativeLinks: true, win: httpsWindow });
        expect(rejected.links).toEqual([]);
        expect(rejected.all.some((n) => n.tag === 'script')).toBe(false);
        expect(text(rejected.root)).toBe(unsafePaths.join(' '));

        const newlinePath = render('[lf](/\n/evil.com) and [cr](/\r/evil.com)', { allowRelativeLinks: true, win: httpsWindow });
        expect(newlinePath.links).toEqual([]);

        // 4b. isSafeHttpsUrl rejects credentialed, control-char, and whitespace HTTPS URLs directly while allowing normal HTTPS URLs.
        const httpsCheck = render('', { win: httpsWindow }).isSafeHttpsUrl;
        expect(httpsCheck('https://example.com/privacy')).toBe(true);
        for (const badHttps of [
          'https://user:pass@example.com',
          'https://bsl.cbnventures.io@evil.com/privacy',
          'https://:secret@example.com/privacy',
          'https://example.com/\x00foo',
          'https://example.com/\x1ffoo',
          'https://example.com/\x7ffoo',
          'https://example.com/\x85foo',
          'https://example.com/foo bar',
          'https://example.com/foo\tbar',
          'https://example.com/foo\nbar',
        ]) {
          expect(httpsCheck(badHttps)).toBe(false);
        }

        // 4c. Cross-origin <base href> does not hijack root-relative link resolution.
        const hostileBase = 'https://evil.example.com/sub/';
        const withHostileBase = render('See [App Privacy Policy Addendum](/privacy-policy/).', {
          allowRelativeLinks: true,
          win: httpsWindow,
          baseURI: hostileBase,
        });
        expect(withHostileBase.links).toHaveLength(1);
        expect(withHostileBase.links[0].href).toBe('https://bsl.cbnventures.io/privacy-policy/');
        expect(new URL(withHostileBase.links[0].href, hostileBase).href).toBe('https://bsl.cbnventures.io/privacy-policy/');

        // 5. Rejects root-relative links when window, window.origin, or window.location.origin is missing, opaque, mismatched, non-http(s), malformed, or throws.
        const badWindows = [
          undefined,
          null,
          {},
          { origin: 'https://bsl.cbnventures.io', location: null },
          { origin: 'null', location: new URL('https://bsl.cbnventures.io/docs/overview') },
          { origin: 'https://other.example.com', location: new URL('https://bsl.cbnventures.io/docs/overview') },
          { location: new URL('https://bsl.cbnventures.io/docs/overview') },
          { origin: 42, location: new URL('https://bsl.cbnventures.io/docs/overview') },
          { get origin() { throw new Error('opaque'); }, location: new URL('https://bsl.cbnventures.io/docs/overview') },
          { origin: 'null', location: { origin: 'null' } },
          { origin: '', location: { origin: '' } },
          { origin: 'file://', location: { origin: 'file://' } },
          { origin: 'chrome-extension://abcdefghijklmnop', location: { origin: 'chrome-extension://abcdefghijklmnop' } },
          { origin: 'javascript:alert(1)', location: { origin: 'javascript:alert(1)' } },
          { origin: 'https://user:pass@bsl.cbnventures.io', location: { origin: 'https://user:pass@bsl.cbnventures.io' } },
          { origin: 'https://bsl.cbnventures.io/extra', location: { origin: 'https://bsl.cbnventures.io/extra' } },
          { origin: 'https://bsl.cbnventures.io', get location() { throw new Error('cross-origin'); } },
          { origin: 'https://bsl.cbnventures.io', location: { get origin() { throw new Error('opaque'); } } },
        ];
        for (const badWin of badWindows) {
          const res = render('See [App](/privacy-policy/) and [Site](https://example.com/).', { allowRelativeLinks: true, win: badWin });
          expect(res.links.map((n) => n.href)).toEqual(['https://example.com/']);
          expect(text(res.root)).toContain('[App](/privacy-policy/)');
        }

        // 6. Adversarial long unclosed link input stays fast (no catastrophic backtracking).
        const startedAt = Date.now();
        const adversarial = '[a](/' + 'x'.repeat(100000) + ' ' + '[b](/'.repeat(2000);
        const fast = render(adversarial, { allowRelativeLinks: true, win: httpsWindow });
        expect(Date.now() - startedAt < 2000).toBe(true);
        expect(fast.links).toEqual([]);
      })()
    `, {
      URL,
      expect,
      source,
    });

    return;
  });

  return;
});
