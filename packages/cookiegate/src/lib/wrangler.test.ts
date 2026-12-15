import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { getWranglerCliPath } from './package-runtime.js';
import { Runner as WranglerAdapter } from './wrangler.js';

import type {
  Lib_WranglerTest_ChildProcessModule,
  Lib_WranglerTest_OptionalString,
  Lib_WranglerTest_SpawnSyncMock,
  Lib_WranglerTest_String,
} from '../types/lib/wrangler.test.d.ts';

vi.mock('node:child_process', async (importOriginal) => {
  const actual: Lib_WranglerTest_ChildProcessModule = await importOriginal();

  return {
    ...actual,
    spawnSync: vi.fn(() => ({ status: 0 })),
  };
});

describe('Wrangler adapter', () => {
  let originalCfToken: Lib_WranglerTest_OptionalString = undefined;

  beforeEach(() => {
    originalCfToken = process.env['CLOUDFLARE_API_TOKEN'];

    vi.mocked(spawnSync).mockClear();

    return;
  });

  afterEach(() => {
    if (originalCfToken === undefined) {
      Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');
    } else {
      Reflect.set(process.env, 'CLOUDFLARE_API_TOKEN', originalCfToken);
    }

    return;
  });

  it('runs wrangler deploy with the token only in the subprocess env and keeps the parent env intact', () => {
    Reflect.set(process.env, 'CLOUDFLARE_API_TOKEN', 'shell-token');

    const spawnSyncMock: Lib_WranglerTest_SpawnSyncMock = vi.mocked(spawnSync);

    expect(WranglerAdapter.deploy('/tmp/cookiegate/wrangler.toml', 'worker-token')).toBe(true);

    expect(spawnSyncMock).toHaveBeenCalledTimes(1);

    expect(spawnSyncMock).toHaveBeenCalledWith(process.execPath, [
      getWranglerCliPath(),
      'deploy',
      '--config',
      '/tmp/cookiegate/wrangler.toml',
    ], expect.objectContaining({
      env: expect.objectContaining({
        CLOUDFLARE_API_TOKEN: 'worker-token',
        PATH: process.env['PATH'],
      }),
    }));

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBe('shell-token');

    return;
  });

  it('runs wrangler deploy from the folder that holds wrangler.toml, never the current folder', () => {
    const tomlPath: Lib_WranglerTest_String = join(tmpdir(), 'cookiegate-wrangler-cwd', 'worker-a', 'wrangler.toml');
    const spawnSyncMock: Lib_WranglerTest_SpawnSyncMock = vi.mocked(spawnSync);

    WranglerAdapter.deploy(tomlPath, 'worker-token');

    expect(spawnSyncMock).toHaveBeenCalledWith(process.execPath, [
      getWranglerCliPath(),
      'deploy',
      '--config',
      tomlPath,
    ], expect.objectContaining({
      cwd: dirname(tomlPath),
    }));

    expect(dirname(tomlPath)).not.toBe(process.cwd());

    return;
  });

  it('passes CLOUDFLARE_ACCOUNT_ID only to the Wrangler process when an account ID is given', () => {
    const originalAccountId: Lib_WranglerTest_OptionalString = process.env['CLOUDFLARE_ACCOUNT_ID'];
    const spawnSyncMock: Lib_WranglerTest_SpawnSyncMock = vi.mocked(spawnSync);

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_ACCOUNT_ID');

    try {
      WranglerAdapter.deploy('/tmp/cookiegate/wrangler.toml', 'worker-token', 'acc-wrangler');

      expect(spawnSyncMock).toHaveBeenCalledWith(process.execPath, expect.any(Array), expect.objectContaining({
        env: expect.objectContaining({
          CLOUDFLARE_API_TOKEN: 'worker-token',
          CLOUDFLARE_ACCOUNT_ID: 'acc-wrangler',
        }),
      }));

      expect(process.env['CLOUDFLARE_ACCOUNT_ID']).toBeUndefined();
    } finally {
      if (originalAccountId !== undefined) {
        Reflect.set(process.env, 'CLOUDFLARE_ACCOUNT_ID', originalAccountId);
      }
    }

    return;
  });

  it('reports a non-zero Wrangler exit as a failed deploy', () => {
    vi.mocked(spawnSync).mockReturnValueOnce({
      pid: 0,
      output: [],
      stdout: '',
      stderr: '',
      status: 1,
      signal: null,
    });

    expect(WranglerAdapter.deploy('/tmp/cookiegate/wrangler.toml', 'worker-token')).toBe(false);

    return;
  });

  return;
});
