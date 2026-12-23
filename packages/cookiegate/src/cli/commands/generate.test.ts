import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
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
import { loadConfigSync, saveConfigSync } from './config-io.js';
import {
  generateWranglerToml,
  getWranglerTomlPath,
  resolveRateLimitNamespaceId,
} from './generate.js';

import type {
  Cli_Commands_GenerateTest_Config,
  Cli_Commands_GenerateTest_String,
} from '../../types/cli/commands/generate.test.d.ts';

describe('CookieGate wrangler.toml and Worker bundle generator', () => {
  let tempDir: Cli_Commands_GenerateTest_String = '';

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cookiegate-generate-'));

    return;
  });

  afterEach(() => {
    rmSync(tempDir, {
      recursive: true,
      force: true,
    });

    return;
  });

  it('generates wrangler.toml beside config.json and bundles worker.js + config.json without [vars]', () => {
    const configPath: Cli_Commands_GenerateTest_String = join(tempDir, 'config.json');
    const config: Cli_Commands_GenerateTest_Config = createDefaultConfig();

    saveConfigSync(configPath, config);

    const wranglerPath: Cli_Commands_GenerateTest_String = getWranglerTomlPath(configPath);

    generateWranglerToml(configPath, wranglerPath, 'acc-123', 'kv-456');

    expect(wranglerPath).toBe(join(tempDir, 'wrangler.toml'));

    expect(existsSync(wranglerPath)).toBe(true);

    const toml: Cli_Commands_GenerateTest_String = readFileSync(wranglerPath, 'utf-8');

    expect(toml).toContain('name = "cookiegate"');

    expect(toml).toContain('main = ".wrangler/cookiegate/worker.js"');

    expect(toml).toContain('account_id = "acc-123"');

    expect(toml).toContain('{ pattern = "consent.example.com", custom_domain = true }');

    expect(toml).toContain('binding = "CONSENT_LOGS"');

    expect(toml).toContain('id = "kv-456"');

    expect(toml).not.toContain('COOKIEGATE_CONFIG');

    expect(toml).toContain('workers_dev = false');

    expect(toml.indexOf('workers_dev = false')).toBeLessThan(toml.indexOf('routes = ['));

    expect(toml).not.toContain('preview_urls');

    const bundleWorkerPath: Cli_Commands_GenerateTest_String = join(tempDir, '.wrangler', 'cookiegate', 'worker.js');
    const bundleConfigPath: Cli_Commands_GenerateTest_String = join(tempDir, '.wrangler', 'cookiegate', 'config.json');

    expect(existsSync(bundleWorkerPath)).toBe(true);

    expect(existsSync(bundleConfigPath)).toBe(true);

    const workerJs: Cli_Commands_GenerateTest_String = readFileSync(bundleWorkerPath, 'utf-8');

    expect(workerJs).toContain('createWorker');

    expect(workerJs).toContain('export default createWorker(config);');

    return;
  });

  it('binds one shared CONSENT_RATE_LIMITER (300 per 60 seconds) with a stable namespace_id per worker name', () => {
    const configPath: Cli_Commands_GenerateTest_String = join(tempDir, 'config.json');
    const baseConfig: Cli_Commands_GenerateTest_Config = createDefaultConfig();

    saveConfigSync(configPath, baseConfig);

    generateWranglerToml(configPath, getWranglerTomlPath(configPath), 'acc-123');

    const toml: Cli_Commands_GenerateTest_String = readFileSync(getWranglerTomlPath(configPath), 'utf-8');

    expect(toml).toContain([
      '[[ratelimits]]',
      'name = "CONSENT_RATE_LIMITER"',
      `namespace_id = "${resolveRateLimitNamespaceId('cookiegate')}"`,
      '',
      '  [ratelimits.simple]',
      '  limit = 300',
      '  period = 60',
    ].join('\n'));

    expect(toml).not.toContain('[[kv_namespaces]]');

    const namespaceId: Cli_Commands_GenerateTest_String = resolveRateLimitNamespaceId('cookiegate');

    expect(namespaceId).toHaveLength(9);

    expect(String(Number(namespaceId))).toBe(namespaceId);

    expect(resolveRateLimitNamespaceId('cookiegate')).toBe(namespaceId);

    expect(resolveRateLimitNamespaceId('cookiegate-docs')).not.toBe(namespaceId);

    return;
  });

  it('turns on workers.dev and writes no routes when settings.base_domain is missing', () => {
    const configPath: Cli_Commands_GenerateTest_String = join(tempDir, 'config.json');
    const baseConfig: Cli_Commands_GenerateTest_Config = createDefaultConfig();

    saveConfigSync(configPath, {
      ...baseConfig,
      settings: {
        ...baseConfig['settings'],
        base_domain: undefined,
      },
    });

    generateWranglerToml(configPath, getWranglerTomlPath(configPath), 'acc-123', 'kv-456');

    const toml: Cli_Commands_GenerateTest_String = readFileSync(getWranglerTomlPath(configPath), 'utf-8');

    expect(toml).toContain('workers_dev = true');

    expect(toml).not.toContain('preview_urls');

    expect(toml).not.toContain('routes');

    expect(toml).not.toContain('custom_domain');

    expect(toml.indexOf('workers_dev = true')).toBeLessThan(toml.indexOf('[[kv_namespaces]]'));

    return;
  });

  it('replaces an existing 0644 bundled config.json with a 0600 file and leaves no temporary file behind', () => {
    const configPath: Cli_Commands_GenerateTest_String = join(tempDir, 'config.json');
    const bundleDir: Cli_Commands_GenerateTest_String = join(tempDir, '.wrangler', 'cookiegate');
    const bundleConfigPath: Cli_Commands_GenerateTest_String = join(bundleDir, 'config.json');
    const config: Cli_Commands_GenerateTest_Config = createDefaultConfig();

    saveConfigSync(configPath, config);

    mkdirSync(bundleDir, { recursive: true });

    writeFileSync(bundleConfigPath, '{}\n', 'utf-8');

    chmodSync(bundleConfigPath, Number.parseInt('644', 8));

    generateWranglerToml(configPath, getWranglerTomlPath(configPath), 'acc-123', 'kv-456');

    if (process.platform !== 'win32') {
      expect(statSync(bundleConfigPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    expect(JSON.parse(readFileSync(bundleConfigPath, 'utf-8'))).toEqual(loadConfigSync(configPath));

    expect(readdirSync(bundleDir).filter((entry) => entry.endsWith('.tmp'))).toEqual([]);

    return;
  });

  return;
});
