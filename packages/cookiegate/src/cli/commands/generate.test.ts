import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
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
import { saveConfigSync } from './config-io.js';
import { generateWranglerToml, getWranglerTomlPath } from './generate.js';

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

    const bundleWorkerPath: Cli_Commands_GenerateTest_String = join(tempDir, '.wrangler', 'cookiegate', 'worker.js');
    const bundleConfigPath: Cli_Commands_GenerateTest_String = join(tempDir, '.wrangler', 'cookiegate', 'config.json');

    expect(existsSync(bundleWorkerPath)).toBe(true);

    expect(existsSync(bundleConfigPath)).toBe(true);

    const workerJs: Cli_Commands_GenerateTest_String = readFileSync(bundleWorkerPath, 'utf-8');

    expect(workerJs).toContain('createWorker');

    expect(workerJs).toContain('export default createWorker(config);');

    return;
  });

  return;
});
