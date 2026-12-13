import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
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

import { createProgram, main } from './index.js';

import type {
  Cli_IndexTest_OptionalString,
  Cli_IndexTest_Program,
  Cli_IndexTest_String,
  Cli_IndexTest_StringList,
} from '../types/cli/index.test.d.ts';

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

    return;
  });

  it('opens the interactive menu when invoked with no subcommand', async () => {
    prompts.inject(['exit']);

    await expect(main([
      'node',
      'cookiegate',
    ])).resolves.toBeUndefined();

    expect(existsSync(join(tempRoot, 'xdg', 'cookiegate', 'config.json'))).toBe(true);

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
      '--max-records',
      '5000',
    ]);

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

  return;
});
