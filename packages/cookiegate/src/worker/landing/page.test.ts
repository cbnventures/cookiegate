import {
  describe,
  expect,
  it,
} from 'vitest';

import { landingPage } from './page.js';

import type {
  Worker_Landing_PageTest_HeaderNames,
  Worker_Landing_PageTest_NullableString,
  Worker_Landing_PageTest_Response,
  Worker_Landing_PageTest_String,
} from '../../types/worker/landing/page.test.d.ts';

describe('landingPage', () => {
  it('renders the branded service card', async () => {
    const response: Worker_Landing_PageTest_Response = landingPage('CookieGate', 'https://github.com/cbnventures/cookiegate');
    const html: Worker_Landing_PageTest_String = await response.text();

    expect(response['status']).toBe(200);

    expect(response['headers'].get('Content-Type')).toBe('text/html; charset=utf-8');

    expect(html).toContain('<title>CookieGate</title>');

    expect(html).toContain('<h1>CookieGate</h1>');

    expect(html).toContain('class="card"');

    expect(html).toContain('<svg class="logo" role="img" aria-labelledby="logo-title"');

    expect(html).toContain('<title id="logo-title">CookieGate logo</title>');

    expect(html).toContain('Self-hosted, privacy-first cookie consent on Cloudflare Workers. This Worker serves the consent banner for your sites.');

    expect(html).toContain('<span class="status"><span class="status-dot" aria-hidden="true"></span>Serving banners</span>');

    expect(html).toContain('<footer class="footer">A CBN Ventures project</footer>');

    expect(html).toContain('radial-gradient');

    expect(html).toContain('@media (max-width: 360px)');

    return;
  });

  it('links to the documentation and the repository', async () => {
    const html: Worker_Landing_PageTest_String = await landingPage('CookieGate', 'https://github.com/cbnventures/cookiegate').text();

    expect(html).toContain('<a class="button button-primary" href="https://cookiegate.cbnventures.io/" target="_blank" rel="noopener noreferrer">Documentation</a>');

    expect(html).toContain('<a class="button button-ghost" href="https://github.com/cbnventures/cookiegate" target="_blank" rel="noopener noreferrer">');

    expect(html).toContain('GitHub');

    return;
  });

  it('omits the repository button when no repository is given', async () => {
    const html: Worker_Landing_PageTest_String = await landingPage('CookieGate').text();

    expect(html).toContain('https://cookiegate.cbnventures.io/');

    expect(html).not.toContain('button-ghost" href');

    return;
  });

  it('does not show any API paths', async () => {
    const html: Worker_Landing_PageTest_String = await landingPage('CookieGate', 'https://github.com/cbnventures/cookiegate').text();

    expect(html).not.toContain('/v1/');

    expect(html).not.toContain('/health');

    expect(html).not.toContain('class="endpoint');

    return;
  });

  it('escapes the project name and repository', async () => {
    const html: Worker_Landing_PageTest_String = await landingPage('<b>"x"\'&</b>', 'https://example.com/"><script>').text();

    expect(html).toContain('<title>&lt;b&gt;&quot;x&quot;&#39;&amp;&lt;/b&gt;</title>');

    expect(html).toContain('<h1>&lt;b&gt;&quot;x&quot;&#39;&amp;&lt;/b&gt;</h1>');

    expect(html).toContain('href="https://example.com/&quot;&gt;&lt;script&gt;"');

    expect(html).not.toContain('<script');

    expect(html).not.toContain('<b>');

    return;
  });

  it('loads nothing from the network', async () => {
    const html: Worker_Landing_PageTest_String = await landingPage('CookieGate', 'https://github.com/cbnventures/cookiegate').text();

    expect(html).not.toContain('<script');

    expect(html).not.toContain('<link');

    expect(html).not.toContain('<img');

    expect(html).not.toContain('@import');

    expect(html).not.toContain('url(http');

    expect(html).not.toContain(' src=');

    return;
  });

  it('sends strict security headers', () => {
    const response: Worker_Landing_PageTest_Response = landingPage('CookieGate');
    const csp: Worker_Landing_PageTest_NullableString = response['headers'].get('Content-Security-Policy');

    expect(csp).toBe('default-src \'none\'; base-uri \'none\'; form-action \'none\'; frame-ancestors \'none\'; style-src \'unsafe-inline\'');

    expect(response['headers'].get('Permissions-Policy')).toBe('camera=(), geolocation=(), microphone=()');

    expect(response['headers'].get('Referrer-Policy')).toBe('no-referrer');

    expect(response['headers'].get('X-Content-Type-Options')).toBe('nosniff');

    expect(response['headers'].get('X-Frame-Options')).toBe('DENY');

    return;
  });

  it('returns headers without a body for HEAD', async () => {
    const getResponse: Worker_Landing_PageTest_Response = landingPage('CookieGate', 'https://github.com/cbnventures/cookiegate');
    const headResponse: Worker_Landing_PageTest_Response = landingPage('CookieGate', 'https://github.com/cbnventures/cookiegate', true);
    const getHeaders: Worker_Landing_PageTest_HeaderNames = [...getResponse['headers'].keys()];
    const headHeaders: Worker_Landing_PageTest_HeaderNames = [...headResponse['headers'].keys()];

    expect(headResponse['status']).toBe(200);

    expect(await headResponse.text()).toBe('');

    expect(headHeaders).toEqual(getHeaders);

    return;
  });

  return;
});
