import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { Runner as CloudflareClient } from './cloudflare.js';

import type {
  Lib_CloudflareTest_Accounts,
  Lib_CloudflareTest_Boolean,
  Lib_CloudflareTest_Fetch,
  Lib_CloudflareTest_FetchMock,
  Lib_CloudflareTest_KvNamespaces,
  Lib_CloudflareTest_Number,
  Lib_CloudflareTest_OptionalString,
  Lib_CloudflareTest_OptionalZoneInfo,
  Lib_CloudflareTest_SecretResult,
  Lib_CloudflareTest_String,
  Lib_CloudflareTest_StringList,
  Lib_CloudflareTest_WorkerDomains,
} from '../types/lib/cloudflare.test.d.ts';

describe('Cloudflare API adapter', () => {
  const originalFetch: Lib_CloudflareTest_Fetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();

    return;
  });

  it('verifies tokens, finds zones, and detects missing permissions', async () => {
    globalThis.fetch = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      if (url.endsWith('/user/tokens/verify') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { status: 'active' },
        });
      }

      if (url.includes('/zones?name=example.com') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [{
            id: 'zone-123',
            name: 'example.com',
            account: { id: '0123456789abcdef0123456789ab0456' },
          }],
        });
      }

      if (url.includes('/workers/scripts') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [],
        });
      }

      if (url.includes('/storage/kv/namespaces') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{ message: 'Forbidden' }],
        }), { status: 403 });
      }

      if (url.includes('/workers/routes') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [],
        });
      }

      return new Response('Not found', { status: 404 });
    });

    const valid: Lib_CloudflareTest_Boolean = await CloudflareClient.verifyToken('cf-token');

    expect(valid).toBe(true);

    const zone: Lib_CloudflareTest_OptionalZoneInfo = await CloudflareClient.findZone('cf-token', 'example.com');

    expect(zone).toEqual({
      zoneId: 'zone-123',
      accountId: '0123456789abcdef0123456789ab0456',
      zoneName: 'example.com',
    });

    const missing: Lib_CloudflareTest_StringList = await CloudflareClient.findMissingPermissions('cf-token', 'zone-123', 'acc-456');

    expect(missing).toEqual(['Account > Workers KV Storage > Edit']);

    return;
  });

  it('verifies a user token at the user endpoint without listing accounts', async () => {
    const fetchMock: Lib_CloudflareTest_FetchMock = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      if (url.endsWith('/user/tokens/verify') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { status: 'active' },
        });
      }

      return new Response('Not found', { status: 404 });
    });

    globalThis.fetch = fetchMock;

    expect(await CloudflareClient.verifyToken('user-token')).toBe(true);

    const calledUrls: Lib_CloudflareTest_StringList = fetchMock.mock.calls.map((call) => String(call[0]));

    expect(calledUrls).toEqual(['https://api.cloudflare.com/client/v4/user/tokens/verify']);

    return;
  });

  it('verifies an account-owned token at the account endpoint when the user endpoint rejects it', async () => {
    const fetchMock: Lib_CloudflareTest_FetchMock = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      if (url.endsWith('/user/tokens/verify') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 1000,
            message: 'Invalid API Token',
          }],
        }), { status: 401 });
      }

      if (url.includes('/accounts?page=1') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [
            {
              id: '00000000000000000000000000000001',
              name: 'Other Account',
            },
            {
              id: '00000000000000000000000000000002',
              name: 'Owning Account',
            },
          ],
          result_info: { total_pages: 1 },
        });
      }

      if (url.endsWith('/accounts/00000000000000000000000000000001/tokens/verify') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 1000,
            message: 'Invalid API Token',
          }],
        }), { status: 401 });
      }

      if (url.endsWith('/accounts/00000000000000000000000000000002/tokens/verify') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { status: 'active' },
        });
      }

      return new Response('Not found', { status: 404 });
    });

    globalThis.fetch = fetchMock;

    expect(await CloudflareClient.verifyToken('account-token')).toBe(true);

    const calledUrls: Lib_CloudflareTest_StringList = fetchMock.mock.calls.map((call) => String(call[0]));

    expect(calledUrls).toEqual([
      'https://api.cloudflare.com/client/v4/user/tokens/verify',
      'https://api.cloudflare.com/client/v4/accounts?page=1&per_page=50',
      'https://api.cloudflare.com/client/v4/accounts/00000000000000000000000000000001/tokens/verify',
      'https://api.cloudflare.com/client/v4/accounts/00000000000000000000000000000002/tokens/verify',
    ]);

    return;
  });

  it('rejects a user token that the user endpoint reports as not active without trying account endpoints', async () => {
    const fetchMock: Lib_CloudflareTest_FetchMock = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      if (url.endsWith('/user/tokens/verify') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { status: 'disabled' },
        });
      }

      return new Response('Not found', { status: 404 });
    });

    globalThis.fetch = fetchMock;

    expect(await CloudflareClient.verifyToken('disabled-user-token')).toBe(false);

    const calledUrls: Lib_CloudflareTest_StringList = fetchMock.mock.calls.map((call) => String(call[0]));

    expect(calledUrls).toEqual(['https://api.cloudflare.com/client/v4/user/tokens/verify']);

    return;
  });

  it('rejects a token that neither the user endpoint nor any account endpoint accepts as active', async () => {
    globalThis.fetch = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      if (url.endsWith('/user/tokens/verify') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 1000,
            message: 'Invalid API Token',
          }],
        }), { status: 401 });
      }

      if (url.includes('/accounts?page=1') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [{
            id: '00000000000000000000000000000003',
            name: 'Only Account',
          }],
          result_info: { total_pages: 1 },
        });
      }

      if (url.endsWith('/accounts/00000000000000000000000000000003/tokens/verify') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { status: 'expired' },
        });
      }

      return new Response('Not found', { status: 404 });
    });

    expect(await CloudflareClient.verifyToken('dead-token')).toBe(false);

    globalThis.fetch = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      if (url.endsWith('/user/tokens/verify') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 1000,
            message: 'Invalid API Token',
          }],
        }), { status: 401 });
      }

      return new Response(JSON.stringify({
        success: false,
        errors: [{
          code: 1000,
          message: 'Invalid API Token',
        }],
      }), { status: 401 });
    });

    expect(await CloudflareClient.verifyToken('bad-token')).toBe(false);

    globalThis.fetch = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      if (url.endsWith('/user/tokens/verify') === true) {
        return new Response('Unauthorized', { status: 401 });
      }

      return new Response('Bad gateway', { status: 502 });
    });

    expect(await CloudflareClient.verifyToken('unknown-token')).toBe(false);

    return;
  });

  it('lists and creates KV namespaces, manages Worker secrets, and lists Worker domains', async () => {
    globalThis.fetch = vi.fn(async (input, init) => {
      const url: Lib_CloudflareTest_String = String(input);
      const method: Lib_CloudflareTest_String = (init !== undefined && typeof init['method'] === 'string') ? init['method'] : 'GET';

      if (url.includes('/storage/kv/namespaces') === true && method === 'GET') {
        return Response.json({
          success: true,
          errors: [],
          result: [{
            id: 'kv-1',
            title: 'cookiegate-consent-logs',
          }],
        });
      }

      if (url.includes('/storage/kv/namespaces') === true && method === 'POST') {
        return Response.json({
          success: true,
          errors: [],
          result: {
            id: 'kv-2',
            title: 'new-ns',
          },
        });
      }

      if (url.includes('/workers/scripts/missing-worker/secrets') === true && method === 'PUT') {
        return new Response(JSON.stringify({
          success: false,
          errors: [{ message: 'Script not found' }],
        }), { status: 404 });
      }

      if (url.includes('/workers/scripts/cookiegate/secrets') === true && method === 'GET') {
        return Response.json({
          success: true,
          errors: [],
          result: [{ name: 'ADMIN_TOKEN' }],
        });
      }

      if (url.includes('/workers/scripts/cookiegate/secrets') === true && method === 'PUT') {
        return Response.json({
          success: true,
          errors: [],
          result: { name: 'ADMIN_TOKEN' },
        });
      }

      if (url.includes('/workers/domains') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [{
            hostname: 'consent.example.com',
            service: 'cookiegate',
          }],
        });
      }

      return new Response('Not found', { status: 404 });
    });

    const namespaces: Lib_CloudflareTest_KvNamespaces = await CloudflareClient.listKvNamespaces('cf-token', 'acc-456');

    expect(namespaces).toEqual([{
      id: 'kv-1',
      title: 'cookiegate-consent-logs',
    }]);

    const createdId: Lib_CloudflareTest_String = await CloudflareClient.createKvNamespace('cf-token', 'acc-456', 'new-ns');

    expect(createdId).toBe('kv-2');

    const secretNames: Lib_CloudflareTest_StringList = await CloudflareClient.listWorkerSecretNames('cf-token', 'acc-456', 'cookiegate');

    expect(secretNames).toEqual(['ADMIN_TOKEN']);

    const missingResult: Lib_CloudflareTest_SecretResult = await CloudflareClient.putWorkerSecret('cf-token', 'acc-456', 'missing-worker', 'ADMIN_TOKEN', 'secret-val');

    expect(missingResult).toBe('missing_worker');

    const updatedResult: Lib_CloudflareTest_SecretResult = await CloudflareClient.putWorkerSecret('cf-token', 'acc-456', 'cookiegate', 'ADMIN_TOKEN', 'secret-val');

    expect(updatedResult).toBe('updated');

    const domains: Lib_CloudflareTest_WorkerDomains = await CloudflareClient.listWorkerDomains('cf-token', 'acc-456', 'zone-123');

    expect(domains).toEqual([{
      hostname: 'consent.example.com',
      workerName: 'cookiegate',
    }]);

    return;
  });

  it('lists every account the token can see and reads the account workers.dev subdomain', async () => {
    const requestedUrls: Lib_CloudflareTest_StringList = [];

    globalThis.fetch = vi.fn(async (input) => {
      const url: Lib_CloudflareTest_String = String(input);

      requestedUrls.push(url);

      if (url.includes('/accounts?page=1&per_page=50') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: Array.from({ length: 50 }, (_unused, index) => ({
            id: String(index + 1).padStart(32, '0'),
            name: `Account ${String(index + 1)}`,
          })),
        });
      }

      if (url.includes('/accounts?page=2&per_page=50') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [{
            id: '51'.padStart(32, '0'),
            name: 'Account 51',
          }],
        });
      }

      if (url.endsWith('/accounts/acc-1/workers/subdomain') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { subdomain: 'acme' },
        });
      }

      if (url.endsWith('/accounts/acc-2/workers/subdomain') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 10007,
            message: 'This account does not have a workers.dev subdomain.',
          }],
        }), { status: 404 });
      }

      if (url.endsWith('/accounts/acc-404/workers/subdomain') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 7003,
            message: 'Could not route to /accounts/acc-404/workers/subdomain',
          }],
        }), { status: 404 });
      }

      if (url.endsWith('/accounts/acc-bad/workers/subdomain') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { subdomain: '' },
        });
      }

      if (url.endsWith('/accounts/acc-label/workers/subdomain') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: { subdomain: 'not.one-label' },
        });
      }

      if (url.endsWith('/accounts/acc-400/workers/subdomain') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 10007,
            message: 'This account does not have a workers.dev subdomain.',
          }],
        }), { status: 400 });
      }

      if (url.endsWith('/accounts/acc-esc/workers/subdomain') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 10000,
            message: 'Bad\u001b[2J request',
          }],
        }), { status: 403 });
      }

      if (url.endsWith('/accounts/acc-3/workers/subdomain') === true) {
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 10000,
            message: 'Authentication error',
          }],
        }), { status: 403 });
      }

      return new Response('Not found', { status: 404 });
    });

    const accounts: Lib_CloudflareTest_Accounts = await CloudflareClient.listAccounts('cf-token');

    expect(accounts).toHaveLength(51);

    expect(accounts[0]).toEqual({
      id: '1'.padStart(32, '0'),
      name: 'Account 1',
    });

    expect(accounts[50]).toEqual({
      id: '51'.padStart(32, '0'),
      name: 'Account 51',
    });

    expect(requestedUrls.filter((url) => url.includes('/accounts?'))).toHaveLength(2);

    const subdomain: Lib_CloudflareTest_OptionalString = await CloudflareClient.getWorkersSubdomain('cf-token', 'acc-1');

    expect(subdomain).toBe('acme');

    expect(await CloudflareClient.getWorkersSubdomain('cf-token', 'acc-2')).toBeUndefined();

    await expect(CloudflareClient.getWorkersSubdomain('cf-token', 'acc-3')).rejects.toThrow('Authentication error');

    expect(await CloudflareClient.getWorkersSubdomain('cf-token', 'acc-404')).toBeUndefined();

    expect(await CloudflareClient.getWorkersSubdomain('cf-token', 'acc-400')).toBeUndefined();

    await expect(CloudflareClient.getWorkersSubdomain('cf-token', 'acc-esc')).rejects.toThrow('failed: Bad[2J request');

    await expect(CloudflareClient.getWorkersSubdomain('cf-token', 'acc-bad')).rejects.toThrow('returned a workers.dev subdomain that could not be read');

    await expect(CloudflareClient.getWorkersSubdomain('cf-token', 'acc-label')).rejects.toThrow('returned a workers.dev subdomain that could not be read');

    return;
  });

  it('stops listing accounts at result_info.total_pages and rejects account IDs that are not 32 hex characters', async () => {
    const fullPage: Lib_CloudflareTest_FetchMock = vi.fn(async () => Response.json({
      success: true,
      errors: [],
      result: Array.from({ length: 50 }, (_unused, index) => ({
        id: String(index + 1).padStart(32, 'a'),
        name: `Account ${String(index + 1)}`,
      })),
      result_info: { total_pages: 1 },
    }));

    globalThis.fetch = fullPage;

    const accounts: Lib_CloudflareTest_Accounts = await CloudflareClient.listAccounts('cf-token');

    expect(fullPage).toHaveBeenCalledTimes(1);

    expect(accounts).toHaveLength(50);

    globalThis.fetch = vi.fn(async () => Response.json({
      success: true,
      errors: [],
      result: [{
        id: 'acc-not-hex',
        name: 'Broken',
      }],
    }));

    await expect(CloudflareClient.listAccounts('cf-token')).rejects.toThrow('returned an account list that could not be read');

    return;
  });

  it('rejects a zone whose account ID is not 32 hex characters', async () => {
    globalThis.fetch = vi.fn(async () => Response.json({
      success: true,
      errors: [],
      result: [{
        id: 'zone-bad',
        name: 'example.com',
        account: { id: 'acc-not-hex' },
      }],
    }));

    await expect(CloudflareClient.findZone('cf-token', 'example.com')).rejects.toThrow();

    return;
  });

  it('stops listing KV namespaces with an error after the page limit when every page is full', async () => {
    let page: Lib_CloudflareTest_Number = 0;
    const fetchMock: Lib_CloudflareTest_FetchMock = vi.fn(async () => {
      page += 1;

      return Response.json({
        success: true,
        errors: [],
        result: Array.from({ length: 100 }, (_unused, index) => ({
          id: `kv-${String(page)}-${String(index)}`,
          title: `ns-${String(page)}-${String(index)}`,
        })),
        result_info: { cursor: `cursor-${String(page)}` },
      });
    });

    globalThis.fetch = fetchMock;

    await expect(CloudflareClient.listKvNamespaces('cf-token', 'acc-456')).rejects.toThrow('Stopped listing Workers KV namespaces after 100 pages because the list did not end.');

    expect(fetchMock).toHaveBeenCalledTimes(100);

    return;
  });

  it('stops with an error after the page limit when every page is full', async () => {
    const fetchMock: Lib_CloudflareTest_FetchMock = vi.fn(async () => Response.json({
      success: true,
      errors: [],
      result: Array.from({ length: 50 }, (_unused, index) => ({
        id: String(index + 1).padStart(32, '0'),
        name: `Account ${String(index + 1)}`,
      })),
    }));

    globalThis.fetch = fetchMock;

    await expect(CloudflareClient.listAccounts('cf-token')).rejects.toThrow('Stopped listing Cloudflare accounts after 100 pages because the list did not end.');

    expect(fetchMock).toHaveBeenCalledTimes(100);

    return;
  });

  it('handles HTTP failures, empty zones, 404 secret lists, and API error envelopes', async () => {
    globalThis.fetch = vi.fn(async (input, init) => {
      const url: Lib_CloudflareTest_String = String(input);
      const method: Lib_CloudflareTest_String = (init !== undefined && typeof init['method'] === 'string') ? init['method'] : 'GET';

      if (url.endsWith('/user/tokens/verify') === true) {
        return new Response('Unauthorized', { status: 401 });
      }

      if (url.includes('/zones?name=missing.example') === true) {
        return Response.json({
          success: true,
          errors: [],
          result: [],
        });
      }

      if (url.includes('/zones?name=err.example') === true) {
        return new Response('Error', { status: 500 });
      }

      if (url.includes('/workers/scripts/new-worker/secrets') === true && method === 'GET') {
        return new Response(JSON.stringify({
          success: false,
          errors: [{ message: 'Not found' }],
        }), { status: 404 });
      }

      if (url.includes('/storage/kv/namespaces') === true && method === 'POST') {
        return new Response(JSON.stringify({
          success: false,
          errors: [{ message: 'Quota exceeded' }],
        }), { status: 400 });
      }

      return new Response(JSON.stringify({
        success: false,
        errors: [],
      }), { status: 500 });
    });

    expect(await CloudflareClient.verifyToken('bad')).toBe(false);

    expect(await CloudflareClient.findZone('t', 'missing.example')).toBeUndefined();

    expect(await CloudflareClient.findZone('t', 'err.example')).toBeUndefined();

    expect(await CloudflareClient.listWorkerSecretNames('t', 'acc', 'new-worker')).toEqual([]);

    await expect(CloudflareClient.createKvNamespace('t', 'acc', 'fail-ns')).rejects.toThrow('Quota exceeded');

    await expect(CloudflareClient.listKvNamespaces('t', 'acc')).rejects.toThrow('Unknown Cloudflare API error.');

    await expect(CloudflareClient.putWorkerSecret('t', 'acc', 'w', 'ADMIN_TOKEN', 'v')).rejects.toThrow('Failed to set Worker secret');

    await expect(CloudflareClient.listWorkerDomains('t', 'acc', 'z')).rejects.toThrow('Cloudflare API GET');

    await expect(CloudflareClient.listAccounts('t')).rejects.toThrow('Cloudflare API GET /accounts');

    return;
  });

  return;
});
