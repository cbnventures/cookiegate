import { spawnSync } from 'node:child_process';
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

import { Logger } from '@cbnventures/nova/toolkit';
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
import {
  buildAccountChoices,
  deploy,
  getWorkersDevUrl,
  resolveAccountId,
} from './deploy.js';

import type {
  Cli_Commands_DeployTest_ChildProcessModule,
  Cli_Commands_DeployTest_Config,
  Cli_Commands_DeployTest_Number,
  Cli_Commands_DeployTest_OptionalString,
  Cli_Commands_DeployTest_SaveWorkersDevConfig,
  Cli_Commands_DeployTest_SpawnSyncMock,
  Cli_Commands_DeployTest_Spy,
  Cli_Commands_DeployTest_String,
} from '../../types/cli/commands/deploy.test.d.ts';

vi.mock('node:child_process', async (importOriginal) => {
  const actual: Cli_Commands_DeployTest_ChildProcessModule = await importOriginal();

  return {
    ...actual,
    spawnSync: vi.fn(() => ({ status: 0 })),
  };
});

describe('CookieGate deploy orchestration', () => {
  let tempRoot: Cli_Commands_DeployTest_String = '';
  let originalXdg: Cli_Commands_DeployTest_OptionalString = undefined;
  let originalAppData: Cli_Commands_DeployTest_OptionalString = undefined;
  let originalCwd: Cli_Commands_DeployTest_String = '';
  let originalCfToken: Cli_Commands_DeployTest_OptionalString = undefined;
  let originalAdminToken: Cli_Commands_DeployTest_OptionalString = undefined;
  let originalAccountId: Cli_Commands_DeployTest_OptionalString = undefined;

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-deploy-'));
    originalXdg = process.env['XDG_CONFIG_HOME'];
    originalAppData = process.env['APPDATA'];
    originalCwd = process.cwd();
    originalCfToken = process.env['CLOUDFLARE_API_TOKEN'];
    originalAdminToken = process.env['COOKIEGATE_ADMIN_TOKEN'];
    originalAccountId = process.env['CLOUDFLARE_ACCOUNT_ID'];

    const xdgDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg');
    const workDir: Cli_Commands_DeployTest_String = join(tempRoot, 'work');

    mkdirSync(xdgDir, { recursive: true });
    mkdirSync(workDir, { recursive: true });

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
    Reflect.set(process.env, 'APPDATA', xdgDir);

    process.chdir(workDir);

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');
    Reflect.deleteProperty(process.env, 'COOKIEGATE_ADMIN_TOKEN');
    Reflect.deleteProperty(process.env, 'CLOUDFLARE_ACCOUNT_ID');

    return;
  });

  afterEach(() => {
    process.chdir(originalCwd);

    vi.restoreAllMocks();

    if (originalXdg === undefined) {
      Reflect.deleteProperty(process.env, 'XDG_CONFIG_HOME');
    } else {
      Reflect.set(process.env, 'XDG_CONFIG_HOME', originalXdg);
    }

    if (originalAppData === undefined) {
      Reflect.deleteProperty(process.env, 'APPDATA');
    } else {
      Reflect.set(process.env, 'APPDATA', originalAppData);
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

    if (originalAccountId === undefined) {
      Reflect.deleteProperty(process.env, 'CLOUDFLARE_ACCOUNT_ID');
    } else {
      Reflect.set(process.env, 'CLOUDFLARE_ACCOUNT_ID', originalAccountId);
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

    expect(WranglerAdapter['deploy']).toHaveBeenCalledWith(join(workerDir, 'wrangler.toml'), 'folder-cf-token', 'acc-1');

    expect(CloudflareClient['putWorkerSecret']).toHaveBeenCalledWith('folder-cf-token', 'acc-1', 'cookiegate', 'ADMIN_TOKEN', 'folder-admin-secret');

    expect(existsSync(join(workerDir, 'wrangler.toml'))).toBe(true);

    const toml: Cli_Commands_DeployTest_String = readFileSync(join(workerDir, 'wrangler.toml'), 'utf-8');

    expect(toml).toContain('id = "kv-created-1"');

    return;
  });

  it('ignores the shared root CLOUDFLARE_API_TOKEN and uses the worker .env token with existing KV and ADMIN_TOKEN', async () => {
    const rootDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const workerDir: Cli_Commands_DeployTest_String = join(rootDir, 'client-b');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');
    const baseConfig: Cli_Commands_DeployTest_Config = createDefaultConfig();
    const verifySpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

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

    await expect(deploy(configPath, false)).rejects.toThrow('No Cloudflare API token found.');

    expect(verifySpy).not.toHaveBeenCalled();

    writeFileSync(join(workerDir, '.env'), [
      'OTHER_VAR=1',
      'CLOUDFLARE_API_TOKEN=worker-b-cf-token',
      '',
    ].join('\n'), 'utf-8');

    await deploy(configPath, false);

    expect(verifySpy).toHaveBeenCalledWith('worker-b-cf-token');

    expect(verifySpy).not.toHaveBeenCalledWith('shared-root-cf-token');

    expect(putSecretSpy).not.toHaveBeenCalled();

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(false);

    await expect(deploy(configPath, false)).rejects.toThrow('Wrangler deployment failed.');

    return;
  });

  it('does not use a CLOUDFLARE_API_TOKEN from the cwd or project root .env for a worker without its own .env', async () => {
    const projectDir: Cli_Commands_DeployTest_String = join(tempRoot, 'project');
    const nestedCwd: Cli_Commands_DeployTest_String = join(projectDir, 'nested');
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-no-env');
    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    mkdirSync(nestedCwd, { recursive: true });
    mkdirSync(workerDir, { recursive: true });

    writeFileSync(join(projectDir, 'package.json'), '{"name":"project","workspaces":[]}\n', 'utf-8');
    writeFileSync(join(projectDir, '.env'), 'CLOUDFLARE_API_TOKEN=project-root-token\n', 'utf-8');
    writeFileSync(join(nestedCwd, '.env'), 'CLOUDFLARE_API_TOKEN=cwd-token\n', 'utf-8');

    process.chdir(nestedCwd);

    saveConfigSync(configPath, createDefaultConfig());

    const verifySpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);
    const spawnSyncMock: Cli_Commands_DeployTest_SpawnSyncMock = vi.mocked(spawnSync);

    spawnSyncMock.mockClear();

    await expect(deploy(configPath, false)).rejects.toThrow('No Cloudflare API token found.');

    expect(verifySpy).not.toHaveBeenCalled();

    expect(spawnSyncMock).not.toHaveBeenCalled();

    expect(Object.hasOwn(process.env, 'CLOUDFLARE_API_TOKEN')).toBe(false);

    return;
  });

  it('uses the .env beside an explicit config path outside the worker folders', async () => {
    const explicitDir: Cli_Commands_DeployTest_String = join(tempRoot, 'explicit-site');
    const configPath: Cli_Commands_DeployTest_String = join(explicitDir, 'config.json');

    mkdirSync(explicitDir, { recursive: true });
    mkdirSync(join(tempRoot, 'xdg', 'cookiegate'), { recursive: true });

    saveConfigSync(configPath, createDefaultConfig());

    writeFileSync(join(explicitDir, '.env'), 'CLOUDFLARE_API_TOKEN=explicit-cf-token\n', 'utf-8');
    writeFileSync(join(tempRoot, 'xdg', 'cookiegate', '.env'), 'CLOUDFLARE_API_TOKEN=shared-root-cf-token\n', 'utf-8');

    const verifySpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-8',
      accountId: 'acc-8',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-8',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

    await deploy(configPath, false);

    expect(verifySpy).toHaveBeenCalledWith('explicit-cf-token');

    expect(verifySpy).not.toHaveBeenCalledWith('shared-root-cf-token');

    return;
  });

  it('handles non-interactive auth/permission errors and interactive token prompt with 0600 .env and ADMIN_TOKEN generation', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-c');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    saveConfigSync(configPath, createDefaultConfig());

    await expect(deploy(configPath, false)).rejects.toThrow(`No Cloudflare API token found. Add CLOUDFLARE_API_TOKEN=<your-token> to "${join(workerDir, '.env')}" or run the CLI without a command for guided setup.`);

    writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN="expired-token"\n', 'utf-8');

    vi.spyOn(CloudflareClient, 'verifyToken')
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);

    await expect(deploy(configPath, false)).rejects.toThrow(`API token is invalid or expired. Update CLOUDFLARE_API_TOKEN in "${join(workerDir, '.env')}".`);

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

    if (process.platform !== 'win32') {
      expect(statSync(envPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue(['Account > Workers Scripts > Edit']);

    await expect(deploy(configPath, false)).rejects.toThrow('Cloudflare API token needs these permissions:');

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue(undefined);

    await expect(deploy(configPath, false)).rejects.toThrow('Failed to find Cloudflare zone');

    return;
  });

  it('writes a newly prompted CLOUDFLARE_API_TOKEN to the active worker configDir .env (0600) instead of un-namespaced root', async () => {
    const rootDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const workerDir: Cli_Commands_DeployTest_String = join(rootDir, 'client-d');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    saveConfigSync(configPath, createDefaultConfig());

    prompts.inject(['worker-scoped-cf-token']);

    vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-4',
      accountId: 'acc-4',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-4',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

    const infoSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(Logger, 'info');

    await deploy(configPath, true);

    expect(infoSpy).toHaveBeenCalledWith('Create a custom Cloudflare API token at https://dash.cloudflare.com/profile/api-tokens with:');

    expect(infoSpy).toHaveBeenCalledWith('An account API token works too: in the Cloudflare dashboard, go to Manage account > Account API tokens.');

    const workerEnvPath: Cli_Commands_DeployTest_String = join(workerDir, '.env');
    const rootEnvPath: Cli_Commands_DeployTest_String = join(rootDir, '.env');

    expect(existsSync(workerEnvPath)).toBe(true);

    expect(existsSync(rootEnvPath)).toBe(false);

    expect(readFileSync(workerEnvPath, 'utf-8')).toContain('CLOUDFLARE_API_TOKEN=worker-scoped-cf-token');

    if (process.platform !== 'win32') {
      expect(statSync(workerEnvPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    return;
  });

  it('replaces an existing 0644 worker .env with a new 0600 file and leaves no temporary file behind', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-atomic');
    const workerEnvPath: Cli_Commands_DeployTest_String = join(workerDir, '.env');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    saveConfigSync(configPath, createDefaultConfig());

    writeFileSync(workerEnvPath, 'OTHER_VAR=1\n', 'utf-8');

    chmodSync(workerEnvPath, Number.parseInt('644', 8));

    const originalInode: Cli_Commands_DeployTest_Number = statSync(workerEnvPath).ino;

    prompts.inject(['atomic-cf-token']);

    vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-7',
      accountId: 'acc-7',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-7',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

    await deploy(configPath, true);

    expect(readFileSync(workerEnvPath, 'utf-8')).toBe([
      'OTHER_VAR=1',
      'CLOUDFLARE_API_TOKEN=atomic-cf-token',
      '',
    ].join('\n'));

    if (process.platform !== 'win32') {
      expect(statSync(workerEnvPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    expect(statSync(workerEnvPath).ino).not.toBe(originalInode);

    expect(readdirSync(workerDir).filter((entry) => entry.endsWith('.tmp'))).toEqual([]);

    return;
  });

  it('passes the worker token only to the Wrangler subprocess and leaves a shell CLOUDFLARE_API_TOKEN unchanged', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-e');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    saveConfigSync(configPath, createDefaultConfig());

    writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=worker-e-token\n', 'utf-8');

    Reflect.set(process.env, 'CLOUDFLARE_API_TOKEN', 'shell-token');

    const spawnSyncMock: Cli_Commands_DeployTest_SpawnSyncMock = vi.mocked(spawnSync);

    spawnSyncMock.mockClear();

    vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-5',
      accountId: 'acc-5',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-5',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

    await deploy(configPath, false);

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBe('shell-token');

    expect(spawnSyncMock).toHaveBeenCalledTimes(1);

    expect(spawnSyncMock).toHaveBeenCalledWith(process.execPath, expect.any(Array), expect.objectContaining({
      env: expect.objectContaining({
        CLOUDFLARE_API_TOKEN: 'worker-e-token',
      }),
    }));

    const workerBDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-e-b');
    const workerBConfigPath: Cli_Commands_DeployTest_String = join(workerBDir, 'config.json');

    mkdirSync(workerBDir, { recursive: true });

    saveConfigSync(workerBConfigPath, createDefaultConfig());

    spawnSyncMock.mockClear();

    await deploy(workerBConfigPath, false);

    expect(spawnSyncMock).toHaveBeenCalledTimes(1);

    expect(spawnSyncMock).toHaveBeenCalledWith(process.execPath, expect.any(Array), expect.objectContaining({
      env: expect.objectContaining({
        CLOUDFLARE_API_TOKEN: 'shell-token',
      }),
    }));

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');

    spawnSyncMock.mockClear();

    await expect(deploy(workerBConfigPath, false)).rejects.toThrow('No Cloudflare API token found.');

    expect(spawnSyncMock).not.toHaveBeenCalled();

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBeUndefined();

    return;
  });

  it('warns before deploying when log_retention_days is shorter than consent_max_age_days', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-retention');
    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');
    const defaults: Cli_Commands_DeployTest_Config = createDefaultConfig();

    mkdirSync(workerDir, { recursive: true });

    saveConfigSync(configPath, {
      ...defaults,
      settings: {
        ...defaults['settings'],
        log_retention_days: 100,
      },
    });

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');

    const warnSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(Logger, 'warn');

    await expect(deploy(configPath, false)).rejects.toThrow('No Cloudflare API token found.');

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('settings.log_retention_days (100) is shorter than consent_max_age_days (365)'));

    return;
  });

  it('prints every banner warning before deploying, as validate does', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-banner-warn');
    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');
    const defaults: Cli_Commands_DeployTest_Config = createDefaultConfig();

    mkdirSync(workerDir, { recursive: true });

    saveConfigSync(configPath, {
      ...defaults,
      banners: defaults['banners'].map((banner) => ({
        ...banner,
        honor_gpc: false,
      })),
    });

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');

    const warnSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(Logger, 'warn');

    await expect(deploy(configPath, false)).rejects.toThrow('No Cloudflare API token found.');

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('honor_gpc is disabled'));

    return;
  });

  it('names the worker .env path when a non-interactive deploy skips the ADMIN_TOKEN upload', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-g');
    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    mkdirSync(workerDir, { recursive: true });

    saveConfigSync(configPath, createDefaultConfig());

    writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=folder-cf-token\n', 'utf-8');

    vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-7',
      accountId: 'acc-7',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-7',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue([]);

    const putSecretSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'putWorkerSecret');
    const warnSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(Logger, 'warn');

    await deploy(configPath, false);

    expect(warnSpy).toHaveBeenCalledWith(`COOKIEGATE_ADMIN_TOKEN is not set in "${join(workerDir, '.env')}"; skipping ADMIN_TOKEN secret upload.`);

    expect(putSecretSpy).not.toHaveBeenCalled();

    return;
  });

  it('never stores a token typed at the prompt in process.env', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-f');

    mkdirSync(workerDir, { recursive: true });

    const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

    saveConfigSync(configPath, createDefaultConfig());

    const spawnSyncMock: Cli_Commands_DeployTest_SpawnSyncMock = vi.mocked(spawnSync);

    spawnSyncMock.mockClear();

    prompts.inject(['typed-cf-token']);

    vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

    vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
      zoneId: 'zone-6',
      accountId: 'acc-6',
      zoneName: 'example.com',
    });

    vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

    vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
      id: 'kv-6',
      title: 'cookiegate-consent-logs',
    }]);

    vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

    await deploy(configPath, true);

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBeUndefined();

    expect(spawnSyncMock).toHaveBeenCalledWith(process.execPath, expect.any(Array), expect.objectContaining({
      env: expect.objectContaining({
        CLOUDFLARE_API_TOKEN: 'typed-cf-token',
      }),
    }));

    const workerBDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-f-b');
    const workerBConfigPath: Cli_Commands_DeployTest_String = join(workerBDir, 'config.json');

    mkdirSync(workerBDir, { recursive: true });

    saveConfigSync(workerBConfigPath, createDefaultConfig());

    spawnSyncMock.mockClear();

    await expect(deploy(workerBConfigPath, false)).rejects.toThrow('No Cloudflare API token found.');

    expect(spawnSyncMock).not.toHaveBeenCalledWith(process.execPath, expect.any(Array), expect.objectContaining({
      env: expect.objectContaining({
        CLOUDFLARE_API_TOKEN: 'typed-cf-token',
      }),
    }));

    expect(existsSync(join(workerBDir, '.env'))).toBe(false);

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBeUndefined();

    return;
  });

  it('exposes resolveAccountId and getWorkersDevUrl for the workers.dev flow', async () => {
    const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-helpers');

    mkdirSync(workerDir, { recursive: true });

    vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([{
      id: 'acc-helper',
      name: 'Helper',
    }]);

    vi.spyOn(CloudflareClient, 'getWorkersSubdomain')
      .mockResolvedValueOnce('acme')
      .mockResolvedValueOnce(undefined);

    expect(await resolveAccountId('helper-token', workerDir, false)).toBe('acc-helper');

    expect(await getWorkersDevUrl('helper-token', 'acc-helper', 'cookiegate')).toBe('https://cookiegate.acme.workers.dev');

    expect(await getWorkersDevUrl('helper-token', 'acc-helper', 'cookiegate')).toBeUndefined();

    expect(await resolveAccountId('helper-token', workerDir, true)).toBe('acc-helper');

    expect(buildAccountChoices([{
      id: 'acc-helper',
      name: 'Hel\u001b[2Jper\u202e',
    }])).toEqual([{
      title: 'Hel[2Jper (acc-helper)',
      value: 'acc-helper',
    }]);

    return;
  });

  describe('workers.dev mode (no settings.base_domain)', () => {
    /**
     * Deploy - Save Workers Dev Config.
     *
     * Writes a starter config without base_domain so deploy runs in workers.dev
     * mode, and returns the config path inside a fresh worker folder.
     *
     * @param {Cli_Commands_DeployTest_String} folderName - Folder name.
     *
     * @returns {Cli_Commands_DeployTest_String}
     *
     * @since 1.1.0
     */
    const saveWorkersDevConfig: Cli_Commands_DeployTest_SaveWorkersDevConfig = (folderName: Cli_Commands_DeployTest_String): Cli_Commands_DeployTest_String => {
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', folderName);
      const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');
      const baseConfig: Cli_Commands_DeployTest_Config = createDefaultConfig();

      mkdirSync(workerDir, { recursive: true });

      saveConfigSync(configPath, {
        ...baseConfig,
        settings: {
          ...baseConfig['settings'],
          base_domain: undefined,
        },
      });

      return configPath;
    };

    it('deploys to workers.dev with the only account, skips zone checks, and prints the live URL', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-wd');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-wd');

      writeFileSync(join(workerDir, '.env'), [
        'CLOUDFLARE_API_TOKEN=wd-token',
        'COOKIEGATE_ADMIN_TOKEN=wd-admin',
        '',
      ].join('\n'), 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      const findZoneSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'findZone');
      const listAccountsSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([{
        id: 'acc-wd',
        name: 'Only Account',
      }]);
      const permissionsSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'getWorkersSubdomain').mockResolvedValue('acme');

      vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'createKvNamespace').mockResolvedValue('kv-wd');

      vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

      const putSecretSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'putWorkerSecret').mockResolvedValue('updated');
      const infoSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(Logger, 'info');

      await deploy(configPath, false);

      expect(findZoneSpy).not.toHaveBeenCalled();

      expect(listAccountsSpy).toHaveBeenCalledWith('wd-token');

      expect(permissionsSpy).toHaveBeenCalledWith('wd-token', undefined, 'acc-wd');

      expect(putSecretSpy).toHaveBeenCalledWith('wd-token', 'acc-wd', 'cookiegate', 'ADMIN_TOKEN', 'wd-admin');

      const toml: Cli_Commands_DeployTest_String = readFileSync(join(workerDir, 'wrangler.toml'), 'utf-8');

      expect(toml).toContain('workers_dev = true');

      expect(toml).toContain('account_id = "acc-wd"');

      expect(toml).not.toContain('custom_domain');

      expect(infoSpy).toHaveBeenCalledWith('Deploy complete (1 banner(s)).');

      expect(infoSpy).toHaveBeenCalledWith('Worker URL: https://cookiegate.acme.workers.dev');

      expect(JSON.parse(readFileSync(join(workerDir, '.wrangler', 'cookiegate', 'deployment.json'), 'utf-8'))).toEqual({ url: 'https://cookiegate.acme.workers.dev' });

      return;
    });

    it('picks the account from CLOUDFLARE_ACCOUNT_ID in the worker .env when the token sees several accounts', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-multi');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-multi');

      writeFileSync(join(tempRoot, 'xdg', 'cookiegate', '.env'), 'CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789ab0003\n', 'utf-8');

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=multi-token\n', 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([
        {
          id: '0123456789abcdef0123456789ab0001',
          name: 'One',
        },
        {
          id: '0123456789abcdef0123456789ab0002',
          name: 'T\u0007wo\u001b[31m',
        },
        {
          id: '0123456789abcdef0123456789ab0003',
          name: 'Root',
        },
      ]);

      vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'getWorkersSubdomain').mockResolvedValue('multi');

      vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
        id: 'kv-multi',
        title: 'cookiegate-consent-logs',
      }]);

      const wranglerSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

      vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

      await expect(deploy(configPath, false)).rejects.toThrow(`Your Cloudflare API token can access several accounts (3), so CookieGate cannot tell which one to use. Add CLOUDFLARE_ACCOUNT_ID=<account-id> to "${join(workerDir, '.env')}" with one of these IDs:`);

      expect(wranglerSpy).not.toHaveBeenCalled();

      await expect(deploy(configPath, false)).rejects.toThrow('  - Two[31m (0123456789abcdef0123456789ab0002)');

      writeFileSync(join(workerDir, '.env'), [
        'CLOUDFLARE_API_TOKEN=multi-token',
        'CLOUDFLARE_ACCOUNT_ID=acc-missing',
        '',
      ].join('\n'), 'utf-8');

      await expect(deploy(configPath, false)).rejects.toThrow(`CLOUDFLARE_ACCOUNT_ID in "${join(workerDir, '.env')}" or the shell is not a valid Cloudflare account ID. An account ID is 32 characters long and uses only 0-9 and a-f.`);

      await expect(deploy(configPath, false)).rejects.not.toThrow('acc-missing');

      writeFileSync(join(workerDir, '.env'), [
        'CLOUDFLARE_API_TOKEN=multi-token',
        'CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789ab9999',
        '',
      ].join('\n'), 'utf-8');

      await expect(deploy(configPath, false)).rejects.toThrow('CLOUDFLARE_ACCOUNT_ID ending in "9999" is not an account this API token can reach.');

      await expect(deploy(configPath, false)).rejects.not.toThrow('0123456789abcdef0123456789ab9999');

      writeFileSync(join(workerDir, '.env'), [
        'CLOUDFLARE_API_TOKEN=multi-token',
        'CLOUDFLARE_ACCOUNT_ID=0123456789ABCDEF0123456789AB0002',
        '',
      ].join('\n'), 'utf-8');

      await deploy(configPath, false);

      expect(readFileSync(join(workerDir, 'wrangler.toml'), 'utf-8')).toContain('account_id = "0123456789abcdef0123456789ab0002"');

      return;
    });

    it('lets an interactive deploy choose one of several accounts', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-pick');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-pick');

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=pick-token\n', 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([
        {
          id: 'acc-a',
          name: 'A',
        },
        {
          id: 'acc-b',
          name: 'B',
        },
      ]);

      const permissionsSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'getWorkersSubdomain').mockResolvedValue('pick');

      vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
        id: 'kv-pick',
        title: 'cookiegate-consent-logs',
      }]);

      vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

      vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

      prompts.inject(['acc-b']);

      await deploy(configPath, true);

      expect(permissionsSpy).toHaveBeenCalledWith('pick-token', undefined, 'acc-b');

      expect(readFileSync(join(workerDir, 'wrangler.toml'), 'utf-8')).toContain('account_id = "acc-b"');

      return;
    });

    it('fails clearly when the token cannot reach any account, even with CLOUDFLARE_ACCOUNT_ID set', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-none');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-none');

      writeFileSync(join(workerDir, '.env'), [
        'CLOUDFLARE_API_TOKEN=none-token',
        'CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789ab0001',
        '',
      ].join('\n'), 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([]);

      const permissionsSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'findMissingPermissions');

      await expect(deploy(configPath, false)).rejects.toThrow('This API token can\'t reach any Cloudflare account. Give it access to the account that should run the Worker at https://dash.cloudflare.com/profile/api-tokens.');

      expect(permissionsSpy).not.toHaveBeenCalled();

      return;
    });

    it('lets a configured CLOUDFLARE_ACCOUNT_ID win even when the token reaches only one account', async () => {
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-single');

      mkdirSync(workerDir, { recursive: true });

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789ab9999\n', 'utf-8');

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([{
        id: '0123456789abcdef0123456789ab0001',
        name: 'Single',
      }]);

      await expect(resolveAccountId('single-token', workerDir, true)).rejects.toThrow('CLOUDFLARE_ACCOUNT_ID ending in "9999" is not an account this API token can reach.');

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789ab0001\n', 'utf-8');

      expect(await resolveAccountId('single-token', workerDir, true)).toBe('0123456789abcdef0123456789ab0001');

      return;
    });

    it('stops before creating KV or uploading when the account has no workers.dev subdomain or the lookup fails', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-nosub');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-nosub');

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=nosub-token\n', 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([{
        id: 'acc/nosub',
        name: 'No Subdomain',
      }]);

      vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'getWorkersSubdomain')
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('Cloudflare API GET /accounts/acc-nosub/workers/subdomain failed: Internal error'));

      const listKvSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([]);
      const wranglerSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

      await expect(deploy(configPath, false)).rejects.toThrow('This Cloudflare account has no workers.dev subdomain yet, so the Worker would have no public address. Register one at https://dash.cloudflare.com/acc%2Fnosub/workers/onboarding, then run deploy again.');

      await expect(deploy(configPath, false)).rejects.toThrow('Cloudflare API GET /accounts/acc-nosub/workers/subdomain failed: Internal error');

      expect(listKvSpy).not.toHaveBeenCalled();

      expect(wranglerSpy).not.toHaveBeenCalled();

      expect(existsSync(join(workerDir, 'wrangler.toml'))).toBe(false);

      expect(existsSync(join(workerDir, '.wrangler', 'cookiegate', 'deployment.json'))).toBe(false);

      return;
    });

    it('uses a shell CLOUDFLARE_ACCOUNT_ID and reports a Wrangler failure without a custom domain', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-wrangler-fail');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-wrangler-fail');

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=fail-token\n', 'utf-8');

      Reflect.set(process.env, 'CLOUDFLARE_ACCOUNT_ID', '0123456789abcdef0123456789ab0002');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([
        {
          id: '0123456789abcdef0123456789ab0001',
          name: 'A',
        },
        {
          id: '0123456789abcdef0123456789ab0002',
          name: 'B',
        },
      ]);

      vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
        id: 'kv-fail',
        title: 'cookiegate-consent-logs',
      }]);

      vi.spyOn(CloudflareClient, 'getWorkersSubdomain').mockResolvedValue('shell');

      const wranglerSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(false);

      await expect(deploy(configPath, false)).rejects.toThrow('Wrangler deployment failed.');

      expect(wranglerSpy).toHaveBeenCalledWith(join(workerDir, 'wrangler.toml'), 'fail-token', '0123456789abcdef0123456789ab0002');

      return;
    });

    it('stops before any Cloudflare call when worker_name has an underscore, which a web address cannot hold', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-underscore');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-underscore');
      const config: Cli_Commands_DeployTest_Config = JSON.parse(readFileSync(configPath, 'utf-8'));

      saveConfigSync(configPath, {
        ...config,
        settings: {
          ...config['settings'],
          worker_name: 'my_consent',
        },
      });

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=underscore-token\n', 'utf-8');

      const verifySpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      await expect(deploy(configPath, false)).rejects.toThrow('settings.worker_name "my_consent" has an underscore');

      expect(verifySpy).not.toHaveBeenCalled();

      return;
    });

    it('warns that the old custom domain may still point to the Worker after switching to workers.dev', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-switch');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-switch');

      mkdirSync(join(workerDir, '.wrangler', 'cookiegate'), { recursive: true });

      writeFileSync(join(workerDir, '.wrangler', 'cookiegate', 'deployment.json'), '{"url":"https://consent.example.com"}\n', 'utf-8');

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=switch-token\n', 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([{
        id: 'acc-switch',
        name: 'Switch',
      }]);

      vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'getWorkersSubdomain').mockResolvedValue('switch');

      vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
        id: 'kv-switch',
        title: 'cookiegate-consent-logs',
      }]);

      vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

      vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

      const warnSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(Logger, 'warn');

      await deploy(configPath, false);

      expect(warnSpy).toHaveBeenCalledWith('Your last deploy used the custom domain consent.example.com. It may still point to this Worker. Remove it in the Cloudflare dashboard (Workers & Pages > cookiegate > Settings > Domains & Routes) if you no longer want it.');

      warnSpy.mockClear();

      await deploy(configPath, false);

      expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('custom domain'));

      return;
    });

    it('cancels an interactive deploy when no account is chosen', async () => {
      const configPath: Cli_Commands_DeployTest_String = saveWorkersDevConfig('client-cancel');
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-cancel');

      writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=cancel-token\n', 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'listAccounts').mockResolvedValue([
        {
          id: 'acc-a',
          name: 'A',
        },
        {
          id: 'acc-b',
          name: 'B',
        },
      ]);

      const permissionsSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'findMissingPermissions');

      prompts.inject([new Error('cancelled')]);

      await expect(deploy(configPath, true)).rejects.toThrow('Deploy cancelled because no Cloudflare account was chosen. Run deploy again and pick one, or set CLOUDFLARE_ACCOUNT_ID.');

      expect(permissionsSpy).not.toHaveBeenCalled();

      return;
    });

    it('keeps the zone lookup, ignores CLOUDFLARE_ACCOUNT_ID, and records the custom domain URL when settings.base_domain is set', async () => {
      const workerDir: Cli_Commands_DeployTest_String = join(tempRoot, 'xdg', 'cookiegate', 'client-custom');
      const configPath: Cli_Commands_DeployTest_String = join(workerDir, 'config.json');

      mkdirSync(workerDir, { recursive: true });

      saveConfigSync(configPath, createDefaultConfig());

      writeFileSync(join(workerDir, '.env'), [
        'CLOUDFLARE_API_TOKEN=custom-token',
        'CLOUDFLARE_ACCOUNT_ID=not-a-valid-id',
        '',
      ].join('\n'), 'utf-8');

      vi.spyOn(CloudflareClient, 'verifyToken').mockResolvedValue(true);

      vi.spyOn(CloudflareClient, 'findZone').mockResolvedValue({
        zoneId: 'zone-c',
        accountId: 'acc-c',
        zoneName: 'example.com',
      });

      const listAccountsSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'listAccounts');
      const subdomainSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'getWorkersSubdomain');
      const permissionsSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(CloudflareClient, 'findMissingPermissions').mockResolvedValue([]);

      vi.spyOn(CloudflareClient, 'listKvNamespaces').mockResolvedValue([{
        id: 'kv-c',
        title: 'cookiegate-consent-logs',
      }]);

      const wranglerSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(WranglerAdapter, 'deploy').mockReturnValue(true);

      vi.spyOn(CloudflareClient, 'listWorkerSecretNames').mockResolvedValue(['ADMIN_TOKEN']);

      const infoSpy: Cli_Commands_DeployTest_Spy = vi.spyOn(Logger, 'info');

      await deploy(configPath, false);

      expect(wranglerSpy).toHaveBeenCalledWith(join(workerDir, 'wrangler.toml'), 'custom-token', 'acc-c');

      expect(listAccountsSpy).not.toHaveBeenCalled();

      expect(subdomainSpy).not.toHaveBeenCalled();

      expect(permissionsSpy).toHaveBeenCalledWith('custom-token', 'zone-c', 'acc-c');

      expect(readFileSync(join(workerDir, 'wrangler.toml'), 'utf-8')).toContain('workers_dev = false');

      expect(infoSpy).toHaveBeenCalledWith('Deploy complete (1 banner(s)).');

      expect(infoSpy).toHaveBeenCalledWith('Worker URL: https://consent.example.com');

      expect(JSON.parse(readFileSync(join(workerDir, '.wrangler', 'cookiegate', 'deployment.json'), 'utf-8'))).toEqual({ url: 'https://consent.example.com' });

      return;
    });

    return;
  });

  return;
});
