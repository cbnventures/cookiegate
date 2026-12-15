import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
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

import { createDefaultConfig } from '../../lib/schema.js';
import {
  getDeploymentRecordPath,
  resolveDefaultEndpoint,
  saveDeployedUrl,
} from './endpoint.js';

import type {
  Cli_Commands_EndpointTest_Config,
  Cli_Commands_EndpointTest_String,
} from '../../types/cli/commands/endpoint.test.d.ts';

describe('CookieGate default Worker endpoint', () => {
  let tempDir: Cli_Commands_EndpointTest_String = '';

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cookiegate-endpoint-'));

    return;
  });

  afterEach(() => {
    rmSync(tempDir, {
      recursive: true,
      force: true,
    });

    return;
  });

  it('prefers settings.base_domain, then the recorded workers.dev URL for this Worker, and ignores other or broken records', () => {
    const configPath: Cli_Commands_EndpointTest_String = join(tempDir, 'config.json');
    const baseConfig: Cli_Commands_EndpointTest_Config = createDefaultConfig();
    const workersDevConfig: Cli_Commands_EndpointTest_Config = {
      ...baseConfig,
      settings: {
        ...baseConfig['settings'],
        base_domain: undefined,
      },
    };

    expect(getDeploymentRecordPath(configPath)).toBe(join(tempDir, '.wrangler', 'cookiegate', 'deployment.json'));

    expect(resolveDefaultEndpoint(baseConfig, configPath)).toBe('https://consent.example.com');

    expect(resolveDefaultEndpoint(workersDevConfig, configPath)).toBeUndefined();

    expect(resolveDefaultEndpoint(workersDevConfig, undefined)).toBeUndefined();

    saveDeployedUrl(configPath, 'https://cookiegate.acme.workers.dev');

    expect(JSON.parse(readFileSync(getDeploymentRecordPath(configPath), 'utf-8'))).toEqual({ url: 'https://cookiegate.acme.workers.dev' });

    expect(resolveDefaultEndpoint(workersDevConfig, configPath)).toBe('https://cookiegate.acme.workers.dev');

    expect(resolveDefaultEndpoint(baseConfig, configPath)).toBe('https://consent.example.com');

    saveDeployedUrl(configPath, 'https://someone-else.acme.workers.dev');

    expect(resolveDefaultEndpoint(workersDevConfig, configPath)).toBeUndefined();

    if (process.platform !== 'win32') {
      expect(statSync(getDeploymentRecordPath(configPath)).mode % 512).toBe(Number.parseInt('600', 8));
    }

    saveDeployedUrl(configPath, 'https://consent.example.com');

    expect(resolveDefaultEndpoint(workersDevConfig, configPath)).toBeUndefined();

    mkdirSync(join(tempDir, '.wrangler', 'cookiegate'), { recursive: true });

    writeFileSync(getDeploymentRecordPath(configPath), 'not json', 'utf-8');

    expect(resolveDefaultEndpoint(workersDevConfig, configPath)).toBeUndefined();

    writeFileSync(getDeploymentRecordPath(configPath), '{"url":"http://cookiegate.acme.workers.dev"}', 'utf-8');

    expect(resolveDefaultEndpoint(workersDevConfig, configPath)).toBeUndefined();

    return;
  });

  return;
});
