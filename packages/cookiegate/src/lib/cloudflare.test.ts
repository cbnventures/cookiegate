import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { Runner as CloudflareClient } from './cloudflare.js';

import type {
  Lib_CloudflareTest_Boolean,
  Lib_CloudflareTest_Fetch,
  Lib_CloudflareTest_KvNamespaces,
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
            account: { id: 'acc-456' },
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
      accountId: 'acc-456',
      zoneName: 'example.com',
    });

    const missing: Lib_CloudflareTest_StringList = await CloudflareClient.findMissingPermissions('cf-token', 'zone-123', 'acc-456');

    expect(missing).toEqual(['Account > Workers KV Storage > Edit']);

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

    return;
  });

  return;
});
