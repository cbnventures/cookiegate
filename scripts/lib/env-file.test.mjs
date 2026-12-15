import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { buildWranglerDevEnv, buildWranglerEnv, readTokenBesideConfig } from './env-file.mjs';

/**
 * Lib - Env File - Env File.
 *
 * The token for a chosen config.json comes only from the .env beside it, then
 * the shell, never from the working directory or another folder's .env.
 *
 * @since 0.0.0
 */
describe('Env file', () => {
  let tempRoot = '';

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-env-file-test-'));

    return;
  });

  afterEach(() => {
    rmSync(tempRoot, {
      recursive: true,
      force: true,
    });

    return;
  });

  it('reads the token from the env beside config.json', () => {
    const workerDir = join(tempRoot, 'worker');

    mkdirSync(workerDir, { recursive: true });
    writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN="worker-token"\n', 'utf-8');

    expect(readTokenBesideConfig(join(workerDir, 'config.json'), { CLOUDFLARE_API_TOKEN: 'shell-token' })).toBe('worker-token');

    return;
  });

  it('falls back to the shell and ignores other env files', () => {
    const workerDir = join(tempRoot, 'worker');

    mkdirSync(workerDir, { recursive: true });
    writeFileSync(join(tempRoot, '.env'), 'CLOUDFLARE_API_TOKEN=other-token\n', 'utf-8');

    expect(readTokenBesideConfig(join(workerDir, 'config.json'), { CLOUDFLARE_API_TOKEN: 'shell-token' })).toBe('shell-token');

    expect(readTokenBesideConfig(join(workerDir, 'config.json'), {})).toBeUndefined();

    return;
  });

  it('skips commented and look-alike keys before the real token line', () => {
    const workerDir = join(tempRoot, 'worker');

    mkdirSync(workerDir, { recursive: true });
    writeFileSync(join(workerDir, '.env'), [
      '# CLOUDFLARE_API_TOKEN=old',
      'OLD_CLOUDFLARE_API_TOKEN=stale',
      'CLOUDFLARE_API_TOKEN=real-token',
      '',
    ].join('\r\n'), 'utf-8');

    expect(readTokenBesideConfig(join(workerDir, 'config.json'), {})).toBe('real-token');

    return;
  });

  it('parses the token line exactly like Nova Bootstrap.loadEnv', () => {
    const workerDir = join(tempRoot, 'worker');
    const configPath = join(workerDir, 'config.json');
    const cases = [
      {
        lines: ['export CLOUDFLARE_API_TOKEN=exported-token'],
        expected: undefined,
      },
      {
        lines: ['CLOUDFLARE_API_TOKEN="abc#def" # note'],
        expected: 'abc#def',
      },
      {
        lines: ['CLOUDFLARE_API_TOKEN=\'abc#def\' # note'],
        expected: 'abc#def',
      },
      {
        lines: ['CLOUDFLARE_API_TOKEN=abc # note'],
        expected: 'abc # note',
      },
      {
        lines: [
          'CLOUDFLARE_API_TOKEN="first" junk',
          'CLOUDFLARE_API_TOKEN=second',
        ],
        expected: 'second',
      },
      {
        lines: ['CLOUDFLARE_API_TOKEN="a\\"b\\\\c"'],
        expected: 'a"b\\c',
      },
      {
        lines: ['CLOUDFLARE_API_TOKEN="never closed'],
        expected: undefined,
      },
      {
        lines: [
          'CLOUDFLARE_API_TOKEN=',
          'CLOUDFLARE_API_TOKEN=later',
        ],
        expected: undefined,
      },
    ];

    mkdirSync(workerDir, { recursive: true });

    for (const testCase of cases) {
      writeFileSync(join(workerDir, '.env'), `${testCase['lines'].join('\r\n')}\r\n`, 'utf-8');

      expect(readTokenBesideConfig(configPath, {}), testCase['lines'].join(' | ')).toBe(testCase['expected']);
    }

    return;
  });

  it('gives Wrangler the worker token instead of an exported shell token', () => {
    const workerDir = join(tempRoot, 'worker');
    const shellEnv = {
      CLOUDFLARE_API_TOKEN: 'shell-token',
      PATH: '/usr/bin',
    };

    mkdirSync(workerDir, { recursive: true });
    writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=worker-token\n', 'utf-8');

    const wranglerEnv = buildWranglerEnv(shellEnv, readTokenBesideConfig(join(workerDir, 'config.json'), shellEnv));

    expect(wranglerEnv['CLOUDFLARE_API_TOKEN']).toBe('worker-token');

    expect(wranglerEnv['PATH']).toBe('/usr/bin');

    expect(shellEnv['CLOUDFLARE_API_TOKEN']).toBe('shell-token');

    return;
  });

  it('gives Wrangler the account ID so it never calls /memberships', () => {
    const shellEnv = {
      CLOUDFLARE_ACCOUNT_ID: 'other-worker-account',
      PATH: '/usr/bin',
    };
    const wranglerEnv = buildWranglerEnv(shellEnv, 'worker-token', 'worker-account');

    expect(wranglerEnv['CLOUDFLARE_ACCOUNT_ID']).toBe('worker-account');

    expect(wranglerEnv['CLOUDFLARE_API_TOKEN']).toBe('worker-token');

    expect(shellEnv['CLOUDFLARE_ACCOUNT_ID']).toBe('other-worker-account');

    expect('CLOUDFLARE_ACCOUNT_ID' in buildWranglerEnv({ PATH: '/usr/bin' }, 'worker-token')).toBe(false);

    return;
  });

  it('copies the env unchanged when no token was found', () => {
    const shellEnv = { PATH: '/usr/bin' };
    const wranglerEnv = buildWranglerEnv(shellEnv, undefined);

    expect(wranglerEnv).toStrictEqual({ PATH: '/usr/bin' });

    expect(wranglerEnv).not.toBe(shellEnv);

    expect('CLOUDFLARE_API_TOKEN' in wranglerEnv).toBe(false);

    return;
  });

  it('returns a copy and never changes the base env', () => {
    const shellEnv = Object.freeze({
      CLOUDFLARE_API_TOKEN: 'shell-token',
      PATH: '/usr/bin',
    });
    const wranglerEnv = buildWranglerEnv(shellEnv, 'worker-token', '');

    expect(wranglerEnv).toStrictEqual({
      CLOUDFLARE_API_TOKEN: 'worker-token',
      PATH: '/usr/bin',
    });

    expect('CLOUDFLARE_ACCOUNT_ID' in wranglerEnv).toBe(false);

    expect(shellEnv).toStrictEqual({
      CLOUDFLARE_API_TOKEN: 'shell-token',
      PATH: '/usr/bin',
    });

    return;
  });

  it('stops wrangler dev from binding the worker .env into the local Worker', () => {
    const shellEnv = {
      CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'true',
      PATH: '/usr/bin',
    };
    const devEnv = buildWranglerDevEnv(shellEnv, 'worker-token');

    expect(devEnv).toStrictEqual({
      CLOUDFLARE_API_TOKEN: 'worker-token',
      CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
      PATH: '/usr/bin',
    });

    expect(shellEnv['CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV']).toBe('true');

    expect(buildWranglerDevEnv({}, undefined)).toStrictEqual({ CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false' });

    return;
  });

  return;
});
