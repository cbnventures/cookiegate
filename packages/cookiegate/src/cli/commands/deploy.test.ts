import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import prompts from 'prompts';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { Runner as CloudflareClient } from '../../lib/cloudflare.js';
import { createDefaultConfig } from '../../lib/schema.js';
import { Runner as WranglerAdapter } from '../../lib/wrangler.js';
import { saveConfigSync } from './config-io.js';
import { deploy } from './deploy.js';

import type {
  Cli_Commands_DeployTest_Config,
  Cli_Commands_DeployTest_OptionalString,
  Cli_Commands_DeployTest_Spy,
  Cli_Commands_DeployTest_String,
} from '../../types/cli/commands/deploy.test.d.ts';

describe('CookieGate deploy orchestration', () => {
  let tempRoot: Cli_Commands_DeployTest_String = '';
  let originalXdg: Cli_Commands_DeployTest_OptionalString = undefined;
  let originalCfToken: Cli_Commands_DeployTest_OptionalString = undefined;
  let originalAdminToken: Cli_Commands_DeployTest_OptionalString = undefined;

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-deploy-'));
    originalXdg = process.env['XDG_CONFIG_HOME'];
    originalCfToken = process.env['CLOUDFLARE_API_TOKEN'];
    originalAdminToken = process.env['COOKIEGATE_ADMIN_TOKEN'];

    const xdgDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg');

    mkdirSync(xdgDir, { recursive: true });

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');
    Reflect.deleteProperty(process.env, 'COOKIEGATE_ADMIN_TOKEN');

    return;
  });

  afterEach(() => {
    vi.restoreAllMocks();

    if (originalXdg === undefined) {
      Reflect.deleteProperty(process.env, 'XDG_CONFIG_HOME');
    } else {
      Reflect.set(process.env, 'XDG_CONFIG_HOME', originalXdg);
    }

    if (originalCfToken === undefined) {
      Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');
    } else {
      Reflect.set(process.env, 'CLOUDFLARE_API_TOKEN', originalCfToken);
    }

    if (originalAdminToken === undefined) {
      Reflect.deleteProperty(process.env, 'COOKIEGATE_ADMIN_TOKEN');
    } else {
      Reflect.set(process.env, 'COOKIEGATE_ADMIN_TOKEN', originalAdminToken);
    }

    rmSync(tempRoot, {
      recursive: true,
      force: true,
    });

    return;
  });

  it('validates permissions, provisions KV, generates wrangler.toml, deploys, and sets ADMIN_TOKEN using per-folder .env', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-a');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');
    const config: Cli_Commands_DeployTest_Config = createDefaultConfig();

    saveConfigSync(configPath, config);

    writeFileSync(join(workerDir, '.env'), [
      'CLOUDFLARE_API_TOKEN=folder-cf-token',
      'COOKIEGATE_ADMIN_TOKEN=folder-admin-secret',
      '',
    ].join('\n'), 'utf-8');

    vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-1',
      accountId: 'acc-1',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'createKvNamespace').mockResolvedValue('kv-created-1');

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

    vi.spyOn(CloudflareClient, 'putWorkerSecret').mockResolvedValue('updated');

    await deploy(configPath, false);

    expect(CloudflareClient['verifyToken']).toHaveBeenCalledWith('folder-cf-token');

    expect(CloudflareClient['createKvNamespace']).toHaveBeenCalledWith('folder-cf-token', 'acc-1', 'cookiegate-consent-logs');

    expect(WranglerAdapter['deploy']).toHaveBeenCalledWith(join(workerDir, 'wrangler.toml'));

    expect(CloudflareClient['putWorkerSecret']).toHaveBeenCalledWith('folder-cf-token', 'acc-1', 'cookiegate', 'ADMIN_TOKEN', 'folder-admin-secret');

    expect(existsSync(join(workerDir, 'wrangler.toml'))).toBe(true);

    const toml: Cli_Commands_DeployTest_String = readFileSync(join(workerDir, 'wrangler.toml'), 'utf-8');

    expect(toml).toContain('id = "kv-created-1"');

    return;
  });

  it('fails fast on missing base_domain before auth and cascades shared root CLOUDFLARE_API_TOKEN with existing KV and ADMIN_TOKEN', async () => {
    const rootDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const workerDir: Cli_Commands_DeployTest_String = join(rootDir, 'client-b');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');
    const baseConfig: Cli_Commands_DeployTest_Config = createDefaultConfig();

    saveConfigSync(configPath, {
      ...baseConfig,
      settings: {
        ...baseConfig['settings'],
        base_domain: undefined,
      },
    });

    const verifySpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    await expect(deploy(configPath, false)).rejects.toThrow('settings.base_domain is required');

    expect(verifySpy).not.toHaveBeenCalled();

    saveConfigSync(configPath, baseConfig);

    writeFileSync(join(rootDir, '.env'), 'CLOUDFLARE_API_TOKEN=shared-root-cf-token\n', 'utf-8');
    writeFileSync(join(workerDir, '.env'), 'OTHER_VAR=1\n', 'utf-8');

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-2',
      accountId: 'acc-2',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-existing-2',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

    const putSecretSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'putWorkerSecret').mockResolvedValue('updated');

    await deploy(configPath, false);

    expect(verifySpy).toHaveBeenCalledWith('shared-root-cf-token');

    expect(putSecretSpy).not.toHaveBeenCalled();

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(false);

    await expect(deploy(configPath, false)).rejects.toThrow('Wrangler deployment failed.');

    return;
  });

  it('handles non-interactive auth/permission errors and interactive token prompt with 0600 .env and ADMIN_TOKEN generation', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-c');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    saveConfigSync(configPath, createDefaultConfig());

    await expect(deploy(configPath, false)).rejects.toThrow('No Cloudflare API token found');

    writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN="expired-token"\n', 'utf-8');

    vi.spyOn(CloudflareClient, 'verifyToken')
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);

    await expect(deploy(configPath, false)).rejects.toThrow('invalid or expired');

    prompts.inject([
      'fresh-cf-token',
      true,
    ]);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-3',
      accountId: 'acc-3',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions')
      .mockResolvedValueOnce(['Account > Workers KV Storage > Edit'])
      .mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-3',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'putWorkerSecret').mockResolvedValue('updated');

    await deploy(configPath, true);

    const envPath: Cli_Commands_DeployTest_String = join(workerDir, '.env');
    const envContent: Cli_Commands_DeployTest_String = readFileSync(envPath, 'utf-8');

    expect(envContent).toContain('CLOUDFLARE_API_TOKEN=fresh-cf-token');

    expect(envContent).toContain('COOKIEGATE_ADMIN_TOKEN=');

    expect(statSync(envPath).mode % 512).toBe(Number.parseInt('600', 8));

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue(['Account > Workers Scripts > Edit']);

    await expect(deploy(configPath, false)).rejects.toThrow('missing required permissions');

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue(undefined);

    await expect(deploy(configPath, false)).rejects.toThrow('Failed to find Cloudflare zone');

    return;
  });

  return;
});
