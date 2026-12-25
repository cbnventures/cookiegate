import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Bootstrap, Logger } from '@cbnventures/nova/toolkit';
import prompts from 'prompts';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { workerFolderNameRule } from '../lib/item.js';
import { getDeleteWorkerFolderPrompt } from './commands/config-io.js';
import { createProgram, main } from './index.js';

import type {
  Cli_IndexTest_ConfigIoModule,
  Cli_IndexTest_LoggerSpy,
  Cli_IndexTest_OptionalBoolean,
  Cli_IndexTest_OptionalOption,
  Cli_IndexTest_OptionalProgram,
  Cli_IndexTest_OptionalString,
  Cli_IndexTest_ParseArg,
  Cli_IndexTest_Program,
  Cli_IndexTest_ProgramList,
  Cli_IndexTest_String,
  Cli_IndexTest_StringList,
} from '../types/cli/index.test.d.ts';

vi.mock('./commands/config-io.js', async (importOriginal) => {
  const actual: Cli_IndexTest_ConfigIoModule = await importOriginal();

  return {
    ...actual,
    getDeleteWorkerFolderPrompt: vi.fn(actual['getDeleteWorkerFolderPrompt']),
  };
});

describe('CookieGate CLI entry point', () => {
  let tempRoot: Cli_IndexTest_String = '';
  let originalXdg: Cli_IndexTest_OptionalString = undefined;
  let originalAppData: Cli_IndexTest_OptionalString = undefined;
  let originalCwd: Cli_IndexTest_String = '';

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'cookiegate-cli-entry-'));
    originalXdg = process.env['XDG_CONFIG_HOME'];
    originalAppData = process.env['APPDATA'];
    originalCwd = process.cwd();

    const xdgDir: Cli_IndexTest_String = join(tempRoot, 'xdg');
    const workDir: Cli_IndexTest_String = join(tempRoot, 'work');

    mkdirSync(xdgDir, { recursive: true });
    mkdirSync(workDir, { recursive: true });

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
    Reflect.set(process.env, 'APPDATA', xdgDir);

    process.chdir(workDir);

    return;
  });

  afterEach(() => {
    process.exitCode = undefined;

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

    rmSync(tempRoot, {
      recursive: true,
      force: true,
    });

    return;
  });

  it('registers cookiegate/cg alias and core subcommands', () => {
    const program: Cli_IndexTest_Program = createProgram();
    const commandNames: Cli_IndexTest_StringList = program.commands.map((cmd) => cmd.name());

    expect(program.name()).toBe('cookiegate');

    expect(program.aliases()).toContain('cg');

    expect(commandNames).toContain('worker');

    expect(commandNames).toContain('generate');

    expect(commandNames).toContain('deploy');

    const bannerCommand: Cli_IndexTest_OptionalProgram = program.commands.find((cmd) => cmd.name() === 'banner');
    const bannerSubcommands: Cli_IndexTest_StringList = ((bannerCommand !== undefined) ? bannerCommand.commands : [])
      .filter((cmd) => cmd.options.some((option) => option.long === '--reject-all-regions'))
      .map((cmd) => cmd.name());

    expect(bannerSubcommands).toEqual([
      'add',
      'edit',
    ]);

    const shownFlagSubcommands: Cli_IndexTest_StringList = ((bannerCommand !== undefined) ? bannerCommand.commands : [])
      .filter((cmd) => {
        const longs: Cli_IndexTest_StringList = cmd.options.map((option) => option.long ?? '');

        return (
          longs.includes('--log-banner-shown')
          && longs.includes('--no-log-banner-shown')
          && longs.includes('--log-banner-shown-path')
          && longs.includes('--no-log-banner-shown-path')
        );
      })
      .map((cmd) => cmd.name());

    expect(shownFlagSubcommands).toEqual([
      'add',
      'edit',
    ]);

    const logsCommand: Cli_IndexTest_OptionalProgram = program.commands.find((cmd) => cmd.name() === 'logs');
    const shownCommand: Cli_IndexTest_OptionalProgram = ((logsCommand !== undefined) ? logsCommand.commands : []).find((cmd) => cmd.name() === 'shown');

    if (shownCommand === undefined) {
      throw new Error('Missing logs shown command.');
    }

    expect(shownCommand.options.map((option) => option.long)).toEqual([
      '--config',
      '--worker',
      '--file',
      '--endpoint',
      '--token',
      '--banner-id',
      '--from',
      '--to',
    ]);

    return;
  });

  it('accepts only always, as-required, or never for the reject_all placement flags on banner add and edit', () => {
    const program: Cli_IndexTest_Program = createProgram();
    const bannerCommand: Cli_IndexTest_OptionalProgram = program.commands.find((cmd) => cmd.name() === 'banner');
    const subcommands: Cli_IndexTest_ProgramList = (bannerCommand !== undefined) ? bannerCommand.commands.filter((cmd) => [
      'add',
      'edit',
    ].includes(cmd.name())) : [];

    expect(subcommands).toHaveLength(2);

    for (const subcommand of subcommands) {
      for (const long of [
        '--reject-all-first-screen',
        '--reject-all-preferences',
      ]) {
        const flag: Cli_IndexTest_OptionalOption = subcommand.options.find((option) => option.long === long);

        if (flag === undefined || flag.parseArg === undefined) {
          throw new Error(`Missing ${long} parser.`);
        }

        const parseArg: Cli_IndexTest_ParseArg = flag.parseArg;

        expect(parseArg('never', undefined)).toBe('never');

        expect(parseArg('as-required', undefined)).toBe('as-required');

        expect(() => parseArg('sometimes', undefined)).toThrow('Use always, as-required, or never.');
      }

      const shorthand: Cli_IndexTest_OptionalOption = subcommand.options.find((option) => option.long === '--reject-all');

      if (shorthand === undefined || shorthand.parseArg === undefined) {
        throw new Error('Missing --reject-all parser.');
      }

      const parseShorthand: Cli_IndexTest_ParseArg = shorthand.parseArg;

      expect(parseShorthand('preferences-only', undefined)).toBe('preferences-only');

      expect(() => parseShorthand('never', undefined)).toThrow('Use always, as-required, or preferences-only.');
    }

    return;
  });

  it('sets and clears honor_gpc_regions with --honor-gpc-regions on banner add and edit', async () => {
    const program: Cli_IndexTest_Program = createProgram();
    const bannerCommand: Cli_IndexTest_OptionalProgram = program.commands.find((cmd) => cmd.name() === 'banner');
    const gpcRegionSubcommands: Cli_IndexTest_StringList = ((bannerCommand !== undefined) ? bannerCommand.commands : [])
      .filter((cmd) => cmd.options.some((option) => option.long === '--honor-gpc-regions'))
      .map((cmd) => cmd.name());

    expect(gpcRegionSubcommands).toEqual([
      'add',
      'edit',
    ]);

    await main([
      'node',
      'cookiegate',
      'worker',
      'create',
      'gpc-edge',
    ]);

    const workerConfigPath: Cli_IndexTest_String = join(tempRoot, 'xdg', 'cookiegate', 'gpc-edge', 'config.json');

    await main([
      'node',
      'cookiegate',
      'banner',
      'edit',
      '--worker',
      'gpc-edge',
      '--id',
      'main-site',
      '--no-honor-gpc',
      '--honor-gpc-regions',
      'US-CT',
    ]);

    expect(JSON.parse(readFileSync(workerConfigPath, 'utf-8'))['banners'][0]).toMatchObject({
      honor_gpc: false,
      honor_gpc_regions: ['US-CT'],
    });

    await main([
      'node',
      'cookiegate',
      'banner',
      'add',
      '--worker',
      'gpc-edge',
      '--id',
      'second-site',
      '--name',
      'Second Site',
      '--entity-name',
      'Example Organization',
      '--no-honor-gpc',
      '--honor-gpc-regions',
      'US-CT,US-CO',
    ]);

    expect(JSON.parse(readFileSync(workerConfigPath, 'utf-8'))['banners'][1]).toMatchObject({
      honor_gpc: false,
      honor_gpc_regions: [
        'US-CT',
        'US-CO',
      ],
    });

    await main([
      'node',
      'cookiegate',
      'banner',
      'edit',
      '--worker',
      'gpc-edge',
      '--id',
      'main-site',
      '--honor-gpc-regions',
      '',
    ]);

    expect('honor_gpc_regions' in JSON.parse(readFileSync(workerConfigPath, 'utf-8'))['banners'][0]).toBe(false);

    expect(process.exitCode).toBeUndefined();

    return;
  });

  it('opens the interactive menu when invoked with no subcommand', async () => {
    prompts.inject(['exit']);

    await expect(main([
      'node',
      'cookiegate',
    ])).resolves.toBeUndefined();

    expect(existsSync(join(tempRoot, 'xdg', 'cookiegate', 'default', 'config.json'))).toBe(true);

    return;
  });

  it('creates a named XDG worker folder, validates it, and generates wrangler.toml via CLI subcommands', async () => {
    await main([
      'node',
      'cookiegate',
      'worker',
      'create',
      'docs-edge',
    ]);

    const workerConfigPath: Cli_IndexTest_String = join(tempRoot, 'xdg', 'cookiegate', 'docs-edge', 'config.json');

    expect(existsSync(workerConfigPath)).toBe(true);

    await main([
      'node',
      'cookiegate',
      'validate',
      '--worker',
      'docs-edge',
    ]);

    expect(process.exitCode).toBeUndefined();

    await main([
      'node',
      'cookiegate',
      'generate',
      '--worker',
      'docs-edge',
    ]);

    const generatedTomlPath: Cli_IndexTest_String = join(tempRoot, 'xdg', 'cookiegate', 'docs-edge', 'wrangler.toml');

    expect(existsSync(generatedTomlPath)).toBe(true);

    await main([
      'node',
      'cookiegate',
      'worker',
      'list',
    ]);

    await main([
      'node',
      'cookiegate',
      'banner',
      'list',
      '--worker',
      'docs-edge',
    ]);

    await main([
      'node',
      'cookiegate',
      'settings',
      'show',
      '--worker',
      'docs-edge',
    ]);

    await main([
      'node',
      'cookiegate',
      'settings',
      'edit',
      '--worker',
      'docs-edge',
      '--base-domain',
      'privacy.example.com',
      '--log-retention-days',
      '365',
      '--banner-shown-retention-days',
      '120',
      '--max-records',
      '5000',
    ]);

    await main([
      'node',
      'cookiegate',
      'banner',
      'edit',
      '--worker',
      'docs-edge',
      '--id',
      'main-site',
      '--consent-max-age-days',
      '180',
    ]);

    expect(JSON.parse(readFileSync(workerConfigPath, 'utf-8'))['banners'][0]['consent_max_age_days']).toBe(180);

    expect(JSON.parse(readFileSync(workerConfigPath, 'utf-8'))['settings']['banner_shown_retention_days']).toBe(120);

    await main([
      'node',
      'cookiegate',
      'banner',
      'edit',
      '--worker',
      'docs-edge',
      '--id',
      'main-site',
      '--reject-all',
      'as-required',
      '--reject-all-preferences',
      'never',
    ]);

    expect(JSON.parse(readFileSync(workerConfigPath, 'utf-8'))['banners'][0]['reject_all']).toEqual({
      first_screen: 'as-required',
      preferences: 'never',
    });

    await main([
      'node',
      'cookiegate',
      'snippet',
      '--worker',
      'docs-edge',
      '--banner-id',
      'main-site',
    ]);

    expect(process.exitCode).toBeUndefined();

    return;
  });

  it('rejects a bad worker delete name with the shared rule before resolving any folder path', async () => {
    const errorSpy: Cli_IndexTest_LoggerSpy = vi.spyOn(Logger, 'error');
    const subdirSpy: Cli_IndexTest_LoggerSpy = vi.spyOn(Bootstrap, 'getConfigSubdirPath');

    await main([
      'node',
      'cookiegate',
      'worker',
      'delete',
      'Bad Name',
      '--yes',
    ]);

    expect(process.exitCode).toBe(1);

    expect(errorSpy).toHaveBeenCalledWith(`Unable to delete worker folder: Invalid worker folder name "Bad Name". ${workerFolderNameRule}`);

    expect(subdirSpy).not.toHaveBeenCalled();

    return;
  });

  it('migrates legacy root config, renames worker folders, and guards worker delete with pre-validation and --yes', async () => {
    const rootXdgDir: Cli_IndexTest_String = join(tempRoot, 'xdg', 'cookiegate');

    mkdirSync(rootXdgDir, { recursive: true });
    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy-token\n', 'utf-8');

    await main([
      'node',
      'cookiegate',
      'worker',
      'migrate',
    ]);

    expect(process.exitCode).toBeUndefined();

    expect(existsSync(join(rootXdgDir, 'default', 'config.json'))).toBe(true);

    expect(existsSync(join(rootXdgDir, 'config.json'))).toBe(false);

    await main([
      'node',
      'cookiegate',
      'worker',
      'rename',
      'default',
      'production',
    ]);

    expect(process.exitCode).toBeUndefined();

    expect(existsSync(join(rootXdgDir, 'production', 'config.json'))).toBe(true);

    expect(existsSync(join(rootXdgDir, 'default'))).toBe(false);

    // Pre-validates invalid slug and non-existent folder even with --yes.
    await main([
      'node',
      'cookiegate',
      'worker',
      'delete',
      '../escape',
      '--yes',
    ]);

    expect(process.exitCode).toBe(1);

    process.exitCode = undefined;

    const errorSpy: Cli_IndexTest_LoggerSpy = vi.spyOn(Logger, 'error');

    await main([
      'node',
      'cookiegate',
      'worker',
      'delete',
      'does-not-exist',
      '--yes',
    ]);

    expect(process.exitCode).toBe(1);

    expect(errorSpy).toHaveBeenCalledWith('Unable to delete worker folder: Worker folder "does-not-exist" does not exist.');

    process.exitCode = undefined;

    // Non-interactive delete without --yes refuses and preserves folder.
    await main([
      'node',
      'cookiegate',
      'worker',
      'delete',
      'production',
    ]);

    expect(process.exitCode).toBe(1);

    expect(existsSync(join(rootXdgDir, 'production', 'config.json'))).toBe(true);

    process.exitCode = undefined;

    // Delete with --yes succeeds.
    await main([
      'node',
      'cookiegate',
      'worker',
      'delete',
      'production',
      '--yes',
    ]);

    expect(process.exitCode).toBeUndefined();

    expect(existsSync(join(rootXdgDir, 'production'))).toBe(false);

    // Interactive TTY delete prompts for confirmation (cancel preserves, true deletes).
    await main([
      'node',
      'cookiegate',
      'worker',
      'create',
      'tty-worker',
    ]);

    const originalIsTTY: Cli_IndexTest_OptionalBoolean = process.stdin.isTTY;

    Object.defineProperty(process.stdin, 'isTTY', {
      configurable: true,
      value: true,
    });

    try {
      prompts.inject([false]);

      await main([
        'node',
        'cookiegate',
        'worker',
        'delete',
        'tty-worker',
      ]);

      expect(process.exitCode).toBeUndefined();

      expect(existsSync(join(rootXdgDir, 'tty-worker', 'config.json'))).toBe(true);

      expect(vi.mocked(getDeleteWorkerFolderPrompt)).toHaveBeenLastCalledWith('tty-worker', true);

      await main([
        'node',
        'cookiegate',
        'worker',
        'create',
        'idle-worker',
      ]);

      prompts.inject([true]);

      await main([
        'node',
        'cookiegate',
        'worker',
        'delete',
        'tty-worker',
      ]);

      expect(process.exitCode).toBeUndefined();

      expect(vi.mocked(getDeleteWorkerFolderPrompt)).toHaveBeenLastCalledWith('tty-worker', false);

      expect(existsSync(join(rootXdgDir, 'tty-worker'))).toBe(false);
    } finally {
      Object.defineProperty(process.stdin, 'isTTY', {
        configurable: true,
        value: originalIsTTY,
      });
    }

    // Migrating when no legacy root files exist succeeds cleanly.
    await main([
      'node',
      'cookiegate',
      'worker',
      'migrate',
    ]);

    expect(process.exitCode).toBeUndefined();

    // Migrating with an existing file in target skips without clobbering.
    await main([
      'node',
      'cookiegate',
      'worker',
      'create',
      'existing-target',
    ]);

    writeFileSync(join(rootXdgDir, 'config.json'), '{"settings":{"worker_name":"legacy"}}\n', 'utf-8');
    writeFileSync(join(rootXdgDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy-token\n', 'utf-8');

    const migrateWarnSpy: Cli_IndexTest_LoggerSpy = vi.spyOn(Logger, 'warn');

    await main([
      'node',
      'cookiegate',
      'worker',
      'migrate',
      'existing-target',
    ]);

    expect(process.exitCode).toBeUndefined();

    expect(migrateWarnSpy).toHaveBeenCalledWith(`Left config.json and .env in "${rootXdgDir}" because "${join(rootXdgDir, 'existing-target')}" already has a config.json.`);

    expect(migrateWarnSpy.mock.calls.some((call) => String(call[0]).startsWith('Skipped existing entries'))).toBe(false);

    expect(existsSync(join(rootXdgDir, 'config.json'))).toBe(true);

    expect(existsSync(join(rootXdgDir, '.env'))).toBe(true);

    expect(existsSync(join(rootXdgDir, 'existing-target', '.env'))).toBe(false);

    // Invalid migrate target and invalid rename set exitCode = 1.
    await main([
      'node',
      'cookiegate',
      'worker',
      'migrate',
      '../escape',
    ]);

    expect(process.exitCode).toBe(1);

    process.exitCode = undefined;

    await main([
      'node',
      'cookiegate',
      'worker',
      'rename',
      'existing-target',
      '../escape',
    ]);

    expect(process.exitCode).toBe(1);

    process.exitCode = undefined;

    return;
  });

  return;
});
