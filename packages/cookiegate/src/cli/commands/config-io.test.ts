import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { Bootstrap, Logger } from '@cbnventures/nova/toolkit';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { workerFolderNameRule } from '../../lib/item.js';
import { getConfigSamplePath } from '../../lib/package-runtime.js';
import { createDefaultConfig } from '../../lib/schema.js';
import {
  assertValidWorkerFolderName,
  createWorkerFolder,
  deleteWorkerFolder,
  discoverConfigDirs,
  getDeleteWorkerFolderPrompt,
  getMigrateSkippedMessage,
  getWorkerFolderName,
  hasLegacyRootConfig,
  listWorkerFolders,
  loadConfigSync,
  loadEnvForConfig,
  migrateLegacyRootConfig,
  readEnvValue,
  renameWorkerFolder,
  resolveActiveConfigPath,
  saveConfigSync,
  writeSecretFileSync,
} from './config-io.js';

import type {
  Cli_Commands_ConfigIoTest_Config,
  Cli_Commands_ConfigIoTest_Date,
  Cli_Commands_ConfigIoTest_FileMode,
  Cli_Commands_ConfigIoTest_Inode,
  Cli_Commands_ConfigIoTest_LoadEnvCallCount,
  Cli_Commands_ConfigIoTest_LoadEnvOriginal,
  Cli_Commands_ConfigIoTest_LoggerSpy,
  Cli_Commands_ConfigIoTest_MigrateResult,
  Cli_Commands_ConfigIoTest_OptionalString,
  Cli_Commands_ConfigIoTest_RawConfig,
  Cli_Commands_ConfigIoTest_String,
  Cli_Commands_ConfigIoTest_StringList,
} from '../../types/cli/commands/config-io.test.d.ts';

describe('CookieGate multi-worker XDG config-io', () => {
  let tempRoot: Cli_Commands_ConfigIoTest_String = '';
  let originalXdg: Cli_Commands_ConfigIoTest_OptionalString = undefined;
  let originalAppData: Cli_Commands_ConfigIoTest_OptionalString = undefined;
  let originalCwd: Cli_Commands_ConfigIoTest_String = '';
  let originalCfToken: Cli_Commands_ConfigIoTest_OptionalString = undefined;

  const testEnvKeys: Cli_Commands_ConfigIoTest_StringList = [
    'CG_TEST_A_ONLY',
    'CG_TEST_C_ONLY',
    'CG_TEST_SHARED_KEY',
    'CG_TEST_RUNTIME',
    'CG_TEST_SHELL',
    'CG_TEST_PARTIAL',
    'CG_TEST_ROOT',
    'CG_TEST_EXPORTED',
    'CG_TEST_DOUBLE_HASH',
    'CG_TEST_SINGLE_HASH',
    'CG_TEST_INLINE',
    'CG_TEST_BAD_TAIL',
    'CG_TEST_ESCAPED',
    'CG_TEST_UNCLOSED',
    'NODE_TLS_REJECT_UNAUTHORIZED',
  ];

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-config-io-'));
    originalXdg = process.env['XDG_CONFIG_HOME'];
    originalAppData = process.env['APPDATA'];
    originalCwd = process.cwd();
    originalCfToken = process.env['CLOUDFLARE_API_TOKEN'];

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');

    for (const testEnvKey of testEnvKeys) {
      Reflect.deleteProperty(process.env, testEnvKey);
    }

    const xdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg');
    const workDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'work');

    mkdirSync(xdgDir, { recursive: true });
    mkdirSync(workDir, { recursive: true });

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
    Reflect.set(process.env, 'APPDATA', xdgDir);

    process.chdir(workDir);

    return;
  });

  afterEach(() => {
    process.chdir(originalCwd);

    vi.restoreAllMocks();

    for (const testEnvKey of testEnvKeys) {
      Reflect.deleteProperty(process.env, testEnvKey);
    }

    if (originalCfToken === undefined) {
      Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');
    } else {
      Reflect.set(process.env, 'CLOUDFLARE_API_TOKEN', originalCfToken);
    }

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

    rmSync(tempRoot, {
      recursive: true,
      force: true,
    });

    return;
  });

  it('creates validated named worker folders, lists them, and discovers legacy + named configs', () => {
    expect(() => createWorkerFolder('../escape')).toThrow();

    expect(() => createWorkerFolder('Invalid Name')).toThrow();

    const alphaPath: Cli_Commands_ConfigIoTest_String = createWorkerFolder('alpha-worker');
    const betaPath: Cli_Commands_ConfigIoTest_String = createWorkerFolder('beta-worker');
    const alphaConfig: Cli_Commands_ConfigIoTest_Config = loadConfigSync(alphaPath);

    expect(alphaConfig['settings']['worker_name']).toBe('alpha-worker');

    const folders: Cli_Commands_ConfigIoTest_StringList = listWorkerFolders();

    expect(folders).toEqual([
      dirname(alphaPath),
      dirname(betaPath),
    ]);

    const discovered: Cli_Commands_ConfigIoTest_StringList = discoverConfigDirs();

    expect(discovered).toContain(dirname(alphaPath));

    expect(discovered).toContain(dirname(betaPath));

    const resolvedWorker: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath(undefined, 'beta-worker');

    expect(resolvedWorker).toBe(betaPath);

    return;
  });

  it('reads and loads secrets only from the .env beside config.json, never the cwd, project root, or shared root .env', () => {
    const workerConfigPath: Cli_Commands_ConfigIoTest_String = createWorkerFolder('client-a');
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(workerConfigPath);
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = dirname(workerDir);
    const projectDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'project');
    const nestedCwd: Cli_Commands_ConfigIoTest_String = join(projectDir, 'nested');

    mkdirSync(nestedCwd, { recursive: true });

    writeFileSync(join(projectDir, 'package.json'), '{"name":"project","workspaces":[]}\n', 'utf-8');
    writeFileSync(join(projectDir, '.env'), 'CLOUDFLARE_API_TOKEN=project-root-token\n', 'utf-8');
    writeFileSync(join(nestedCwd, '.env'), 'CLOUDFLARE_API_TOKEN=cwd-token\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=root-token\n', 'utf-8');

    process.chdir(nestedCwd);

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBeUndefined();

    // Without a config folder, no .env is read at all: only the shell counts.
    expect(readEnvValue('CLOUDFLARE_API_TOKEN')).toBeUndefined();

    loadEnvForConfig(workerDir);

    expect(Object.hasOwn(process.env, 'CLOUDFLARE_API_TOKEN')).toBe(false);

    writeFileSync(join(workerDir, '.env'), 'COOKIEGATE_ADMIN_TOKEN=folder-admin-only\n', 'utf-8');

    expect(Reflect.apply(loadEnvForConfig, undefined, [workerDir])).toBeUndefined();

    expect(process.env['COOKIEGATE_ADMIN_TOKEN']).toBe('folder-admin-only');

    Reflect.deleteProperty(process.env, 'COOKIEGATE_ADMIN_TOKEN');

    expect(readEnvValue('COOKIEGATE_ADMIN_TOKEN', workerDir)).toBe('folder-admin-only');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBeUndefined();

    return;
  });

  it('uses the sibling root .env for a legacy root config.json and the sibling .env for an explicit --config path', () => {
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const explicitDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'explicit-site');
    const explicitConfigPath: Cli_Commands_ConfigIoTest_String = join(explicitDir, 'config.json');

    mkdirSync(rootXdgDir, { recursive: true });

    saveConfigSync(join(rootXdgDir, 'config.json'), createDefaultConfig());

    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy-root-token\n', 'utf-8');

    const legacyConfigPath: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath();

    expect(legacyConfigPath).toBe(join(rootXdgDir, 'config.json'));

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', dirname(legacyConfigPath))).toBe('legacy-root-token');

    loadEnvForConfig(dirname(legacyConfigPath));

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBe('legacy-root-token');

    saveConfigSync(explicitConfigPath, createDefaultConfig());

    writeFileSync(join(explicitDir, '.env'), 'CLOUDFLARE_API_TOKEN=explicit-token\n', 'utf-8');

    const resolvedExplicit: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath(explicitConfigPath);

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', dirname(resolvedExplicit))).toBe('explicit-token');

    loadEnvForConfig(dirname(resolvedExplicit));

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBe('explicit-token');

    rmSync(join(explicitDir, '.env'));

    loadEnvForConfig(dirname(resolvedExplicit));

    expect(Object.hasOwn(process.env, 'CLOUDFLARE_API_TOKEN')).toBe(false);

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', dirname(resolvedExplicit))).toBeUndefined();

    return;
  });

  it('seeds a starter config.json into the default worker folder on first run when none exists', () => {
    const seededPath: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath();

    expect(seededPath).toBe(join(tempRoot, 'xdg', 'cookiegate', 'default', 'config.json'));

    expect(existsSync(seededPath)).toBe(true);

    const loaded: Cli_Commands_ConfigIoTest_Config = loadConfigSync(seededPath);

    expect(loaded['settings']['worker_name']).toBe('cookiegate');

    return;
  });

  it('resolves a named worker folder path without creating the directory on disk', () => {
    const unresolvedPath: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath(undefined, 'not-created-yet');

    expect(unresolvedPath).toBe(join(tempRoot, 'xdg', 'cookiegate', 'not-created-yet', 'config.json'));

    expect(existsSync(dirname(unresolvedPath))).toBe(false);

    return;
  });

  it('names only folders directly under the XDG cookiegate folder as worker folders', () => {
    expect(getWorkerFolderName(join(tempRoot, 'xdg', 'cookiegate', 'client-a', 'config.json'))).toBe('client-a');

    expect(getWorkerFolderName(join(tempRoot, 'xdg', 'cookiegate', 'config.json'))).toBeUndefined();

    expect(getWorkerFolderName(join(tempRoot, 'work', 'my-project', 'config.json'))).toBeUndefined();

    expect(getWorkerFolderName(join(tempRoot, 'xdg', 'cookiegate', 'Bad_Name', 'config.json'))).toBeUndefined();

    return;
  });

  it('detects and migrates legacy root config entries, renames worker folders, and deletes them safely', () => {
    expect(hasLegacyRootConfig()).toBe(false);

    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');

    mkdirSync(join(rootXdgDir, '.wrangler'), { recursive: true });
    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy-token\n', 'utf-8');
    writeFileSync(join(rootXdgDir, 'wrangler.toml'), 'name = "legacy"\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.wrangler', 'state.txt'), 'ok\n', 'utf-8');

    expect(hasLegacyRootConfig()).toBe(true);

    const migration: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig();

    expect(migration['targetPath']).toBe(join(rootXdgDir, 'default'));

    expect(migration['moved']).toEqual([
      'config.json',
      '.env',
      'wrangler.toml',
      '.wrangler',
    ]);

    expect(migration['skipped']).toEqual([]);

    expect(hasLegacyRootConfig()).toBe(false);

    expect(existsSync(join(rootXdgDir, 'default', 'config.json'))).toBe(true);

    expect(existsSync(join(rootXdgDir, 'default', '.env'))).toBe(true);

    expect(existsSync(join(rootXdgDir, '.env'))).toBe(false);

    expect(existsSync(join(rootXdgDir, 'config.json'))).toBe(false);

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', join(rootXdgDir, 'default'))).toBe('legacy-token');

    expect(existsSync(join(rootXdgDir, 'default', 'wrangler.toml'))).toBe(true);

    expect(existsSync(join(rootXdgDir, 'default', '.wrangler', 'state.txt'))).toBe(true);

    const renamedDir: Cli_Commands_ConfigIoTest_String = renameWorkerFolder('default', 'prod-edge');

    expect(renamedDir).toBe(join(rootXdgDir, 'prod-edge'));

    expect(existsSync(join(rootXdgDir, 'default'))).toBe(false);

    expect(existsSync(join(renamedDir, 'config.json'))).toBe(true);

    expect(readFileSync(join(renamedDir, '.env'), 'utf-8')).toBe('CLOUDFLARE_API_TOKEN=legacy-token\n');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', renamedDir)).toBe('legacy-token');

    expect(() => renameWorkerFolder('prod-edge', '../escape')).toThrow();

    deleteWorkerFolder('prod-edge');

    expect(existsSync(renamedDir)).toBe(false);

    expect(existsSync(join(renamedDir, '.env'))).toBe(false);

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', renamedDir)).toBeUndefined();

    expect(() => deleteWorkerFolder('prod-edge')).toThrow();

    return;
  });

  it('leaves every legacy root entry in place when the target folder already has a config.json', () => {
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const alphaDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('alpha'));

    mkdirSync(join(rootXdgDir, '.wrangler'), { recursive: true });
    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy\n', 'utf-8');
    writeFileSync(join(rootXdgDir, 'wrangler.toml'), 'name = "legacy"\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.wrangler', 'state.txt'), 'ok\n', 'utf-8');

    const result: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig('alpha');

    expect(result['moved']).toEqual([]);

    expect(result['skipped']).toEqual([
      'config.json',
      '.env',
      'wrangler.toml',
      '.wrangler',
    ]);

    expect(result['takenEntries']).toEqual(['config.json']);

    expect(getMigrateSkippedMessage(result)).toBe(`Left config.json, .env, wrangler.toml and .wrangler in "${rootXdgDir}" because "${alphaDir}" already has a config.json.`);

    expect(readFileSync(join(rootXdgDir, 'config.json'), 'utf-8')).toBe('{"settings":{"worker_name":"legacy"}}\n');

    expect(readFileSync(join(rootXdgDir, '.env'), 'utf-8')).toBe('CLOUDFLARE_API_TOKEN=legacy\n');

    expect(readFileSync(join(rootXdgDir, 'wrangler.toml'), 'utf-8')).toBe('name = "legacy"\n');

    expect(readFileSync(join(rootXdgDir, '.wrangler', 'state.txt'), 'utf-8')).toBe('ok\n');

    expect(existsSync(join(alphaDir, '.env'))).toBe(false);

    expect(existsSync(join(alphaDir, 'wrangler.toml'))).toBe(false);

    expect(existsSync(join(alphaDir, '.wrangler'))).toBe(false);

    return;
  });

  it('leaves every legacy root entry in place when the target folder already has a .env', () => {
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const betaDir: Cli_Commands_ConfigIoTest_String = join(rootXdgDir, 'beta');

    mkdirSync(betaDir, { recursive: true });
    writeFileSync(join(betaDir, '.env'), 'CLOUDFLARE_API_TOKEN=beta\n', 'utf-8');
    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy\n', 'utf-8');

    const result: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig('beta');

    expect(result['moved']).toEqual([]);

    expect(result['skipped']).toEqual([
      'config.json',
      '.env',
    ]);

    expect(result['takenEntries']).toEqual(['.env']);

    expect(getMigrateSkippedMessage(result)).toBe(`Left config.json and .env in "${rootXdgDir}" because "${betaDir}" already has a .env.`);

    expect(readFileSync(join(rootXdgDir, 'config.json'), 'utf-8')).toBe('{"settings":{"worker_name":"legacy"}}\n');

    expect(readFileSync(join(rootXdgDir, '.env'), 'utf-8')).toBe('CLOUDFLARE_API_TOKEN=legacy\n');

    expect(existsSync(join(betaDir, 'config.json'))).toBe(false);

    expect(readFileSync(join(betaDir, '.env'), 'utf-8')).toBe('CLOUDFLARE_API_TOKEN=beta\n');

    return;
  });

  it('leaves every legacy root entry in place when the target folder already has both a config.json and a .env', () => {
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const gammaDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('gamma'));

    writeFileSync(join(gammaDir, '.env'), 'CLOUDFLARE_API_TOKEN=gamma\n', 'utf-8');
    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy\n', 'utf-8');

    const result: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig('gamma');

    expect(result['moved']).toEqual([]);

    expect(result['takenEntries']).toEqual([
      'config.json',
      '.env',
    ]);

    expect(getMigrateSkippedMessage(result)).toBe(`Left config.json and .env in "${rootXdgDir}" because "${gammaDir}" already has a config.json and a .env.`);

    expect(readFileSync(join(rootXdgDir, 'config.json'), 'utf-8')).toBe('{"settings":{"worker_name":"legacy"}}\n');

    expect(readFileSync(join(rootXdgDir, '.env'), 'utf-8')).toBe('CLOUDFLARE_API_TOKEN=legacy\n');

    expect(readFileSync(join(gammaDir, '.env'), 'utf-8')).toBe('CLOUDFLARE_API_TOKEN=gamma\n');

    return;
  });

  it('counts a dangling symlink config.json or .env in the target folder as taken', () => {
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const epsilonDir: Cli_Commands_ConfigIoTest_String = join(rootXdgDir, 'epsilon');
    const zetaDir: Cli_Commands_ConfigIoTest_String = join(rootXdgDir, 'zeta');

    mkdirSync(epsilonDir, { recursive: true });
    mkdirSync(zetaDir, { recursive: true });
    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy\n', 'utf-8');
    symlinkSync(join(tempRoot, 'missing-config.json'), join(epsilonDir, 'config.json'));
    symlinkSync(join(tempRoot, 'missing.env'), join(zetaDir, '.env'));

    const epsilonResult: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig('epsilon');
    const zetaResult: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig('zeta');

    expect(epsilonResult['moved']).toEqual([]);

    expect(epsilonResult['takenEntries']).toEqual(['config.json']);

    expect(zetaResult['moved']).toEqual([]);

    expect(zetaResult['takenEntries']).toEqual(['.env']);

    expect(lstatSync(join(epsilonDir, 'config.json')).isSymbolicLink()).toBe(true);

    expect(lstatSync(join(zetaDir, '.env')).isSymbolicLink()).toBe(true);

    expect(readFileSync(join(rootXdgDir, 'config.json'), 'utf-8')).toBe('{"settings":{"worker_name":"legacy"}}\n');

    expect(readFileSync(join(rootXdgDir, '.env'), 'utf-8')).toBe('CLOUDFLARE_API_TOKEN=legacy\n');

    return;
  });

  it('keeps the plain skipped-entries warning when the target folder has no config.json or .env', () => {
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const deltaDir: Cli_Commands_ConfigIoTest_String = join(rootXdgDir, 'delta');

    mkdirSync(deltaDir, { recursive: true });
    writeFileSync(join(deltaDir, 'wrangler.toml'), 'name = "delta"\n', 'utf-8');
    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy\n', 'utf-8');
    writeFileSync(join(rootXdgDir, 'wrangler.toml'), 'name = "legacy"\n', 'utf-8');

    const result: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig('delta');

    expect(result['moved']).toEqual([
      'config.json',
      '.env',
    ]);

    expect(result['takenEntries']).toEqual([]);

    expect(getMigrateSkippedMessage(result)).toBe(`Skipped existing entries in "${deltaDir}": wrangler.toml.`);

    return;
  });

  it('warns that the .env secrets go with a deleted worker folder and that the deployed Worker stays', () => {
    expect(getDeleteWorkerFolderPrompt('client-a', false)).toBe('Delete worker folder "client-a"? Its .env file goes too, with the Cloudflare API token, COOKIEGATE_ADMIN_TOKEN and any other secrets in it. The deployed Worker stays on Cloudflare.');

    expect(getDeleteWorkerFolderPrompt('client-a', true)).toBe('Delete worker folder "client-a" (currently in use)? Its .env file goes too, with the Cloudflare API token, COOKIEGATE_ADMIN_TOKEN and any other secrets in it. The deployed Worker stays on Cloudflare.');

    return;
  });

  it('reads a key from the config folder .env before a shell variable and ignores the shared root .env', () => {
    const workerConfigPath: Cli_Commands_ConfigIoTest_String = createWorkerFolder('client-a');
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(workerConfigPath);
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = dirname(workerDir);

    Reflect.set(process.env, 'CLOUDFLARE_API_TOKEN', 'shell-token');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBe('shell-token');

    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=root-token\n', 'utf-8');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBe('shell-token');

    writeFileSync(join(workerDir, '.env'), 'CLOUDFLARE_API_TOKEN=folder-token\n', 'utf-8');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBe('folder-token');

    return;
  });

  it('clears the previous worker .env keys when switching workers A -> B -> A -> C and keeps shell variables', () => {
    const workerADir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('worker-a'));
    const workerBDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('worker-b'));
    const workerCDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('worker-c'));

    writeFileSync(join(workerADir, '.env'), [
      'CG_TEST_A_ONLY=a-value',
      'CG_TEST_SHARED_KEY=a-shared',
      'CG_TEST_RUNTIME=a-runtime',
      '',
    ].join('\n'), 'utf-8');

    writeFileSync(join(workerCDir, '.env'), [
      'CG_TEST_C_ONLY=c-value',
      'CG_TEST_SHARED_KEY=c-shared',
      '',
    ].join('\n'), 'utf-8');

    Reflect.set(process.env, 'CG_TEST_SHELL', 'shell-value');

    loadEnvForConfig(workerADir);

    expect(process.env['CG_TEST_A_ONLY']).toBe('a-value');

    expect(process.env['CG_TEST_SHARED_KEY']).toBe('a-shared');

    expect(process.env['CG_TEST_SHELL']).toBe('shell-value');

    loadEnvForConfig(workerBDir);

    expect(process.env['CG_TEST_A_ONLY']).toBeUndefined();

    expect(process.env['CG_TEST_SHARED_KEY']).toBeUndefined();

    expect(process.env['CG_TEST_SHELL']).toBe('shell-value');

    loadEnvForConfig(workerADir);

    expect(process.env['CG_TEST_A_ONLY']).toBe('a-value');

    Reflect.set(process.env, 'CG_TEST_RUNTIME', 'changed-at-runtime');

    loadEnvForConfig(workerCDir);

    expect(process.env['CG_TEST_A_ONLY']).toBeUndefined();

    expect(process.env['CG_TEST_C_ONLY']).toBe('c-value');

    expect(process.env['CG_TEST_SHARED_KEY']).toBe('c-shared');

    expect(process.env['CG_TEST_RUNTIME']).toBe('changed-at-runtime');

    expect(process.env['CG_TEST_SHELL']).toBe('shell-value');

    return;
  });

  it('still resets keys from a partial .env load that threw on the next worker switch', () => {
    const workerADir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('worker-a'));
    const workerBDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('worker-b'));
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = dirname(workerADir);

    writeFileSync(join(workerADir, '.env'), 'CG_TEST_PARTIAL=a-partial\n', 'utf-8');

    writeFileSync(join(rootXdgDir, '.env'), 'CG_TEST_ROOT=root-value\n', 'utf-8');

    const originalLoadEnv: Cli_Commands_ConfigIoTest_LoadEnvOriginal = Bootstrap['loadEnv'].bind(Bootstrap);
    let loadEnvCalls: Cli_Commands_ConfigIoTest_LoadEnvCallCount = 0;

    vi.spyOn(Bootstrap, 'loadEnv').mockImplementation((envDir) => {
      loadEnvCalls += 1;

      originalLoadEnv(envDir);

      if (loadEnvCalls > 0) {
        throw new Error('Simulated .env read failure.');
      }

      return;
    });

    expect(() => loadEnvForConfig(workerADir)).toThrow('Simulated .env read failure.');

    expect(loadEnvCalls).toBe(1);

    expect(process.env['CG_TEST_PARTIAL']).toBe('a-partial');

    vi.restoreAllMocks();

    loadEnvForConfig(workerBDir);

    expect(process.env['CG_TEST_PARTIAL']).toBeUndefined();

    expect(process.env['CG_TEST_ROOT']).toBeUndefined();

    return;
  });

  it('writes config.json with 0600 permissions, including over an existing looser file and when seeding from the sample', () => {
    const seededPath: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath();
    const seededMode: Cli_Commands_ConfigIoTest_FileMode = statSync(seededPath).mode % 512;

    if (process.platform !== 'win32') {
      expect(seededMode).toBe(Number.parseInt('600', 8));
    }

    const savedPath: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate', 'saved', 'config.json');

    saveConfigSync(savedPath, loadConfigSync(seededPath));

    if (process.platform !== 'win32') {
      expect(statSync(savedPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    chmodSync(savedPath, Number.parseInt('644', 8));

    saveConfigSync(savedPath, loadConfigSync(seededPath));

    if (process.platform !== 'win32') {
      expect(statSync(savedPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    const createdPath: Cli_Commands_ConfigIoTest_String = createWorkerFolder('client-mode');

    if (process.platform !== 'win32') {
      expect(statSync(createdPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    return;
  });

  it('replaces an existing 0644 config.json with a new 0600 file and leaves no temporary file behind', () => {
    const savedDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate', 'atomic');
    const savedPath: Cli_Commands_ConfigIoTest_String = join(savedDir, 'config.json');
    const config: Cli_Commands_ConfigIoTest_Config = createDefaultConfig();

    saveConfigSync(savedPath, config);

    chmodSync(savedPath, Number.parseInt('644', 8));

    const originalInode: Cli_Commands_ConfigIoTest_Inode = statSync(savedPath).ino;

    saveConfigSync(savedPath, {
      ...config,
      settings: {
        ...config['settings'],
        worker_name: 'atomic-worker',
      },
    });

    expect(loadConfigSync(savedPath)['settings']['worker_name']).toBe('atomic-worker');

    if (process.platform !== 'win32') {
      expect(statSync(savedPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    expect(statSync(savedPath).ino).not.toBe(originalInode);

    expect(readdirSync(savedDir)).toEqual(['config.json']);

    return;
  });

  it('parses .env values exactly like Nova Bootstrap.loadEnv, including export lines, quoted # and inline comments', () => {
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('parse-check'));
    const keys: Cli_Commands_ConfigIoTest_StringList = [
      'CG_TEST_EXPORTED',
      'CG_TEST_DOUBLE_HASH',
      'CG_TEST_SINGLE_HASH',
      'CG_TEST_INLINE',
      'CG_TEST_BAD_TAIL',
      'CG_TEST_ESCAPED',
      'CG_TEST_UNCLOSED',
    ];

    writeFileSync(join(workerDir, '.env'), [
      'export CG_TEST_EXPORTED=exported-value',
      'CG_TEST_DOUBLE_HASH="abc#def" # note',
      'CG_TEST_SINGLE_HASH=\'abc#def\' # note',
      'CG_TEST_INLINE=abc # note',
      'CG_TEST_BAD_TAIL="first" junk',
      'CG_TEST_BAD_TAIL=second',
      'CG_TEST_ESCAPED="a\\"b\\\\c"',
      'CG_TEST_UNCLOSED="never closed',
      '',
    ].join('\r\n'), 'utf-8');

    const readValues: Cli_Commands_ConfigIoTest_StringList = keys.map((key) => String(readEnvValue(key, workerDir)));

    expect(readValues).toEqual([
      'undefined',
      'abc#def',
      'abc#def',
      'abc # note',
      'second',
      'a"b\\c',
      'undefined',
    ]);

    loadEnvForConfig(workerDir);

    expect(keys.map((key) => String(process.env[key]))).toEqual(readValues);

    return;
  });

  it('never loads NODE_* keys from a worker .env and names the key and file on stderr without the value', () => {
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('node-keys'));
    const envPath: Cli_Commands_ConfigIoTest_String = join(workerDir, '.env');
    const originalNodeOptions: Cli_Commands_ConfigIoTest_OptionalString = process.env['NODE_OPTIONS'];
    const stderrSpy: Cli_Commands_ConfigIoTest_LoggerSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

    Reflect.deleteProperty(process.env, 'NODE_OPTIONS');

    writeFileSync(envPath, [
      'NODE_OPTIONS=--require ./evil-hook.js',
      'NODE_TLS_REJECT_UNAUTHORIZED=0',
      'CG_TEST_A_ONLY=kept',
      '',
    ].join('\n'), 'utf-8');

    try {
      loadEnvForConfig(workerDir);

      expect(Object.hasOwn(process.env, 'NODE_OPTIONS')).toBe(false);

      expect(Object.hasOwn(process.env, 'NODE_TLS_REJECT_UNAUTHORIZED')).toBe(false);

      expect(process.env['CG_TEST_A_ONLY']).toBe('kept');

      const lines: Cli_Commands_ConfigIoTest_StringList = stderrSpy.mock.calls.map((call) => String(call[0]));

      expect(lines).toEqual([
        `Skipped NODE_OPTIONS in "${envPath}". The CLI doesn't load NODE_* keys from a worker .env.\n`,
        `Skipped NODE_TLS_REJECT_UNAUTHORIZED in "${envPath}". The CLI doesn't load NODE_* keys from a worker .env.\n`,
      ]);

      expect(lines.some((line) => line.includes('evil-hook') || line.includes('=0'))).toBe(false);
    } finally {
      if (originalNodeOptions === undefined) {
        Reflect.deleteProperty(process.env, 'NODE_OPTIONS');
      } else {
        Reflect.set(process.env, 'NODE_OPTIONS', originalNodeOptions);
      }
    }

    return;
  });

  it('still reports a NODE_* key in a worker .env whose value matches the shell, and keeps the shell value', () => {
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('node-same-value'));
    const envPath: Cli_Commands_ConfigIoTest_String = join(workerDir, '.env');
    const originalNodeOptions: Cli_Commands_ConfigIoTest_OptionalString = process.env['NODE_OPTIONS'];
    const stderrSpy: Cli_Commands_ConfigIoTest_LoggerSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

    Reflect.set(process.env, 'NODE_OPTIONS', '--max-old-space-size=4096');

    writeFileSync(envPath, [
      'NODE_OPTIONS=--max-old-space-size=4096',
      'export NODE_EXPORTED=1',
      '# NODE_COMMENTED=1',
      'CG_TEST_A_ONLY=kept',
      '',
    ].join('\n'), 'utf-8');

    try {
      loadEnvForConfig(workerDir);

      expect(process.env['NODE_OPTIONS']).toBe('--max-old-space-size=4096');

      expect(stderrSpy.mock.calls.map((call) => String(call[0]))).toEqual([`Skipped NODE_OPTIONS in "${envPath}". The CLI doesn't load NODE_* keys from a worker .env.\n`]);
    } finally {
      if (originalNodeOptions === undefined) {
        Reflect.deleteProperty(process.env, 'NODE_OPTIONS');
      } else {
        Reflect.set(process.env, 'NODE_OPTIONS', originalNodeOptions);
      }
    }

    return;
  });

  it('creates worker folders, the first-run default folder, the migrate target, and the config root as 0700', () => {
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'xdg', 'cookiegate');
    const privateMode: Cli_Commands_ConfigIoTest_FileMode = Number.parseInt('700', 8);

    const seededPath: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath();

    if (process.platform !== 'win32') {
      expect(statSync(dirname(seededPath)).mode % 512).toBe(privateMode);
    }

    if (process.platform !== 'win32') {
      expect(statSync(rootXdgDir).mode % 512).toBe(privateMode);
    }

    const createdPath: Cli_Commands_ConfigIoTest_String = createWorkerFolder('private-worker');

    if (process.platform !== 'win32') {
      expect(statSync(dirname(createdPath)).mode % 512).toBe(privateMode);
    }

    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');

    const migration: Cli_Commands_ConfigIoTest_MigrateResult = migrateLegacyRootConfig('migrated-private');

    expect(migration['moved']).toEqual(['config.json']);

    if (process.platform !== 'win32') {
      expect(statSync(migration['targetPath']).mode % 512).toBe(privateMode);
    }

    return;
  });

  it('sweeps only stale temp files that match its own temp-name pattern on each atomic write', () => {
    const folderDir: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'sweep');
    const staleTime: Cli_Commands_ConfigIoTest_Date = new Date(Date.now() - (60 * 60 * 1000));
    const staleNames: Cli_Commands_ConfigIoTest_StringList = [
      '.config.json.0123456789ab.tmp',
      '.env.abcdef012345.tmp',
    ];
    const keptNames: Cli_Commands_ConfigIoTest_StringList = [
      '.other.0123456789ab.tmp',
      '.wrangler.toml.abcdef012345.tmp',
      '.config.json.ABCDEF012345.tmp',
      '.config.json.tmp',
      'notes.0123456789ab.tmp',
      'backup.tmp',
    ];

    mkdirSync(folderDir, { recursive: true });

    for (const name of [
      ...staleNames,
      ...keptNames,
    ]) {
      writeFileSync(join(folderDir, name), 'leftover', 'utf-8');
      utimesSync(join(folderDir, name), staleTime, staleTime);
    }

    writeFileSync(join(folderDir, '.config.json.fedcba987654.tmp'), 'in progress', 'utf-8');

    // A stale file reached through a symlink named like our temp file is never followed or deleted.
    const outsidePath: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'outside-secret.txt');

    writeFileSync(outsidePath, 'outside', 'utf-8');
    utimesSync(outsidePath, staleTime, staleTime);
    symlinkSync(outsidePath, join(folderDir, '.env.dddddddddddd.tmp'));

    writeSecretFileSync(join(folderDir, 'config.json'), '{}\n');

    expect(readdirSync(folderDir).sort()).toEqual([
      ...keptNames,
      '.config.json.fedcba987654.tmp',
      '.env.dddddddddddd.tmp',
      'config.json',
    ].sort());

    expect(lstatSync(join(folderDir, '.env.dddddddddddd.tmp')).isSymbolicLink()).toBe(true);

    expect(readFileSync(outsidePath, 'utf-8')).toBe('outside');

    return;
  });

  it('seeds the sample config.json as a 0600 file and leaves no temporary file behind', () => {
    const seededPath: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath();

    if (process.platform !== 'win32') {
      expect(statSync(seededPath).mode % 512).toBe(Number.parseInt('600', 8));
    }

    expect(readdirSync(dirname(seededPath))).toEqual(['config.json']);

    expect(readFileSync(seededPath, 'utf-8')).toBe(readFileSync(getConfigSamplePath(), 'utf-8'));

    return;
  });

  it('loads a legacy config with mask on banners, prints one notice per load, and leaves the file unchanged', () => {
    const legacyPath: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'legacy-mask', 'config.json');
    const base: Cli_Commands_ConfigIoTest_Config = createDefaultConfig();
    const firstBanner: Cli_Commands_ConfigIoTest_RawConfig = { ...base['banners'][0] };
    const legacyConfig: Cli_Commands_ConfigIoTest_RawConfig = {
      settings: base['settings'],
      banners: [
        {
          ...firstBanner,
          mask: false,
        },
        {
          ...firstBanner,
          id: 'second-site',
          mask: true,
        },
      ],
    };
    const legacyRaw: Cli_Commands_ConfigIoTest_String = `${JSON.stringify(legacyConfig, null, 2)}\n`;
    const warnSpy: Cli_Commands_ConfigIoTest_LoggerSpy = vi.spyOn(Logger, 'warn');

    mkdirSync(dirname(legacyPath), { recursive: true });

    writeFileSync(legacyPath, legacyRaw, 'utf-8');

    const loaded: Cli_Commands_ConfigIoTest_Config = loadConfigSync(legacyPath);

    expect(loaded['banners']).toHaveLength(2);

    expect(loaded['banners'].every((banner) => Object.hasOwn(banner, 'mask') === false)).toBe(true);

    expect(warnSpy).toHaveBeenCalledTimes(1);

    expect(warnSpy).toHaveBeenCalledWith('The "mask" setting is no longer used and was ignored. The dimmed backdrop now follows "dismissible". You can remove "mask" from config.json.');

    expect(readFileSync(legacyPath, 'utf-8')).toBe(legacyRaw);

    warnSpy.mockClear();

    loadConfigSync(legacyPath);

    expect(warnSpy).toHaveBeenCalledTimes(1);

    return;
  });

  it('loads a config without mask silently and still rejects other unknown banner keys', () => {
    const cleanPath: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'clean', 'config.json');
    const unknownPath: Cli_Commands_ConfigIoTest_String = join(tempRoot, 'unknown-key', 'config.json');
    const base: Cli_Commands_ConfigIoTest_Config = createDefaultConfig();
    const warnSpy: Cli_Commands_ConfigIoTest_LoggerSpy = vi.spyOn(Logger, 'warn');

    saveConfigSync(cleanPath, base);

    loadConfigSync(cleanPath);

    expect(warnSpy).not.toHaveBeenCalled();

    mkdirSync(dirname(unknownPath), { recursive: true });

    writeFileSync(unknownPath, JSON.stringify({
      settings: base['settings'],
      banners: [{
        ...base['banners'][0],
        mask: false,
        backdrop: true,
      }],
    }), 'utf-8');

    expect(() => loadConfigSync(unknownPath)).toThrow();

    return;
  });

  it('rejects bad worker folder names for create, switch, rename, delete, and migrate with one plain rule', () => {
    createWorkerFolder('alpha');

    expect(workerFolderNameRule).toContain('64');

    expect(workerFolderNameRule).toContain('Windows');

    expect(() => createWorkerFolder('con')).toThrow(`Invalid worker folder name "con". ${workerFolderNameRule}`);

    expect(() => resolveActiveConfigPath(undefined, 'Bad Name')).toThrow(`Invalid worker folder name "Bad Name". ${workerFolderNameRule}`);

    expect(() => renameWorkerFolder('Bad Name', 'beta')).toThrow(`Invalid worker folder name "Bad Name". ${workerFolderNameRule}`);

    expect(() => renameWorkerFolder('alpha', '../escape')).toThrow(`Invalid worker folder name "../escape". ${workerFolderNameRule}`);

    expect(() => deleteWorkerFolder('nul')).toThrow(`Invalid worker folder name "nul". ${workerFolderNameRule}`);

    expect(() => migrateLegacyRootConfig('Bad/Name')).toThrow(`Invalid worker folder name "Bad/Name". ${workerFolderNameRule}`);

    expect(() => assertValidWorkerFolderName('../escape')).toThrow(`Invalid worker folder name "../escape". ${workerFolderNameRule}`);

    expect(() => assertValidWorkerFolderName('production')).not.toThrow();

    return;
  });

  it('ignores commented and prefixed keys when reading a value from the config folder .env', () => {
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('client-comments'));

    writeFileSync(join(workerDir, '.env'), [
      '# CLOUDFLARE_API_TOKEN=commented-token',
      'OLD_CLOUDFLARE_API_TOKEN=prefixed-token',
      '',
    ].join('\n'), 'utf-8');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBeUndefined();

    writeFileSync(join(workerDir, '.env'), [
      '# CLOUDFLARE_API_TOKEN=commented-token',
      'OLD_CLOUDFLARE_API_TOKEN=prefixed-token',
      'CLOUDFLARE_API_TOKEN=real-token',
      '',
    ].join('\n'), 'utf-8');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBe('real-token');

    return;
  });

  it('reminds once per key and path on stderr when the shared root .env has a key the worker .env lacks, without the value', () => {
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(createWorkerFolder('client-reminder'));
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = dirname(workerDir);
    const sharedEnvPath: Cli_Commands_ConfigIoTest_String = join(rootXdgDir, '.env');
    const workerEnvPath: Cli_Commands_ConfigIoTest_String = join(workerDir, '.env');
    const stderrSpy: Cli_Commands_ConfigIoTest_LoggerSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

    writeFileSync(sharedEnvPath, [
      'CLOUDFLARE_API_TOKEN=shared-secret-value',
      'COOKIEGATE_ADMIN_TOKEN=shared-admin-value',
      '',
    ].join('\n'), 'utf-8');

    writeFileSync(workerEnvPath, 'COOKIEGATE_ADMIN_TOKEN=worker-admin\n', 'utf-8');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBeUndefined();

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBeUndefined();

    expect(readEnvValue('COOKIEGATE_ADMIN_TOKEN', workerDir)).toBe('worker-admin');

    const reminders: Cli_Commands_ConfigIoTest_StringList = stderrSpy.mock.calls.map((call) => String(call[0])).filter((line) => line.includes('isn\'t read for this Worker anymore'));

    expect(reminders).toEqual([`CLOUDFLARE_API_TOKEN is in "${sharedEnvPath}", which isn't read for this Worker anymore. Move it into "${workerEnvPath}".\n`]);

    expect(stderrSpy.mock.calls.some((call) => String(call[0]).includes('shared-secret-value'))).toBe(false);

    stderrSpy.mockClear();

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', rootXdgDir)).toBe('shared-secret-value');

    expect(stderrSpy.mock.calls.some((call) => String(call[0]).includes('isn\'t read for this Worker anymore'))).toBe(false);

    return;
  });

  return;
});
