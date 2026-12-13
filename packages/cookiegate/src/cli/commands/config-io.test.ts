import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import {
  createWorkerFolder,
  discoverConfigDirs,
  listWorkerFolders,
  loadConfigSync,
  resolveActiveConfigPath,
  resolveEnvDirForConfig,
  resolveEnvDirsForConfig,
} from './config-io.js';
import { readEnvValue } from './deploy.js';

import type {
  Cli_Commands_ConfigIoTest_Config,
  Cli_Commands_ConfigIoTest_OptionalString,
  Cli_Commands_ConfigIoTest_String,
  Cli_Commands_ConfigIoTest_StringList,
} from '../../types/cli/commands/config-io.test.d.ts';

describe('CookieGate multi-worker XDG config-io', () => {
  let tempRoot: Cli_Commands_ConfigIoTest_String = '';
  let originalXdg: Cli_Commands_ConfigIoTest_OptionalString = undefined;
  let originalAppData: Cli_Commands_ConfigIoTest_OptionalString = undefined;
  let originalCwd: Cli_Commands_ConfigIoTest_String = '';

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-config-io-'));
    originalXdg = process.env['XDG_CONFIG_HOME'];
    originalAppData = process.env['APPDATA'];
    originalCwd = process.cwd();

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

  it('prefers per-folder .env override and falls back to shared XDG root .env', () => {
    const workerConfigPath: Cli_Commands_ConfigIoTest_String = createWorkerFolder('client-a');
    const workerDir: Cli_Commands_ConfigIoTest_String = dirname(workerConfigPath);
    const rootXdgDir: Cli_Commands_ConfigIoTest_String = dirname(workerDir);

    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=root-token\n', 'utf-8');

    const fallbackEnvDir: Cli_Commands_ConfigIoTest_OptionalString = resolveEnvDirForConfig(workerDir);

    expect(fallbackEnvDir).toBe(rootXdgDir);

    writeFileSync(join(workerDir, '.env'), 'COOKIEGATE_ADMIN_TOKEN=folder-admin-only\n', 'utf-8');

    const overrideEnvDir: Cli_Commands_ConfigIoTest_OptionalString = resolveEnvDirForConfig(workerDir);

    expect(overrideEnvDir).toBe(workerDir);

    const cascadedEnvDirs: Cli_Commands_ConfigIoTest_StringList = resolveEnvDirsForConfig(workerDir);

    expect(cascadedEnvDirs).toEqual([
      workerDir,
      rootXdgDir,
    ]);

    expect(readEnvValue('COOKIEGATE_ADMIN_TOKEN', workerDir)).toBe('folder-admin-only');

    expect(readEnvValue('CLOUDFLARE_API_TOKEN', workerDir)).toBe('root-token');

    return;
  });

  it('seeds a starter config.json from config.sample.json on first run when none exists', () => {
    const seededPath: Cli_Commands_ConfigIoTest_String = resolveActiveConfigPath();

    expect(existsSync(seededPath)).toBe(true);

    const loaded: Cli_Commands_ConfigIoTest_Config = loadConfigSync(seededPath);

    expect(loaded['settings']['worker_name']).toBe('cookiegate');

    return;
  });

  return;
});
