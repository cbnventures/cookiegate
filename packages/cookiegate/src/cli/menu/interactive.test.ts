import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
} from 'node:fs';
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';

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

import { createDefaultConfig } from '../../lib/schema.js';
import { getDeleteWorkerFolderPrompt } from '../commands/config-io.js';
import { deploy } from '../commands/deploy.js';
import {
  bannerPresetChoices,
  interactiveMenu,
  runTui,
  validateLastUpdatedDate,
} from './interactive.js';

import type {
  Cli_Menu_InteractiveTest_Config,
  Cli_Menu_InteractiveTest_ConfigIoModule,
  Cli_Menu_InteractiveTest_DeployModule,
  Cli_Menu_InteractiveTest_EnvSnapshot,
  Cli_Menu_InteractiveTest_FetchInput,
  Cli_Menu_InteractiveTest_FetchMock,
  Cli_Menu_InteractiveTest_LoggerSpy,
  Cli_Menu_InteractiveTest_OptionalBanner,
  Cli_Menu_InteractiveTest_OptionalPromptObject,
  Cli_Menu_InteractiveTest_OptionalString,
  Cli_Menu_InteractiveTest_PassThrough,
  Cli_Menu_InteractiveTest_PromptAnswers,
  Cli_Menu_InteractiveTest_PromptMenus,
  Cli_Menu_InteractiveTest_PromptsModule,
  Cli_Menu_InteractiveTest_RealPrompts,
  Cli_Menu_InteractiveTest_StdoutSpy,
  Cli_Menu_InteractiveTest_String,
  Cli_Menu_InteractiveTest_StringList,
  Cli_Menu_InteractiveTest_Unknown,
  Cli_Menu_InteractiveTest_UnknownPromise,
} from '../../types/cli/menu/interactive.test.d.ts';

vi.mock('../commands/config-io.js', async (importOriginal) => {
  const actual: Cli_Menu_InteractiveTest_ConfigIoModule = await importOriginal();

  return {
    ...actual,
    getDeleteWorkerFolderPrompt: vi.fn(actual['getDeleteWorkerFolderPrompt']),
  };
});

vi.mock('../commands/deploy.js', async (importOriginal) => {
  const actual: Cli_Menu_InteractiveTest_DeployModule = await importOriginal();

  return {
    ...actual,
    deploy: vi.fn(actual['deploy']),
  };
});

vi.mock('prompts', async (importOriginal) => {
  const actual: Cli_Menu_InteractiveTest_PromptsModule = await importOriginal();
  const realPrompts: Cli_Menu_InteractiveTest_RealPrompts = actual['default'];

  return {
    default: Object.assign(vi.fn(realPrompts), realPrompts),
  };
});

/**
 * Interactive - Get Select Menus.
 *
 * Reads every select prompt shown so far and returns its header and choice
 * titles without terminal colors, so tests can compare the menu wording.
 *
 * @returns {Cli_Menu_InteractiveTest_PromptMenus}
 *
 * @since 1.1.0
 */
function getSelectMenus(): Cli_Menu_InteractiveTest_PromptMenus {
  return vi.mocked(prompts).mock.calls
    .flatMap((call) => [call[0]].flat())
    .filter((question) => question['type'] === 'select')
    .map((question) => ({
      message: stripVTControlCharacters(String(question['message'])),
      titles: (Array.isArray(question['choices']) === true) ? question['choices'].map((choice) => stripVTControlCharacters(String(choice['title']))) : [],
    }));
}

describe('CookieGate interactive TUI', () => {
  const tempDirs: Cli_Menu_InteractiveTest_StringList = [];
  let isolatedRoot: Cli_Menu_InteractiveTest_String = '';
  let originalCwd: Cli_Menu_InteractiveTest_String = '';
  let originalEnv: Cli_Menu_InteractiveTest_EnvSnapshot = {};

  beforeEach(() => {
    originalEnv = { ...process.env };
    originalCwd = process.cwd();
    isolatedRoot = mkdtempSync(join(tmpdir(), 'cookiegate-tui-isolated-'));

    const xdgDir: Cli_Menu_InteractiveTest_String = join(isolatedRoot, 'xdg');
    const workDir: Cli_Menu_InteractiveTest_String = join(isolatedRoot, 'work');

    mkdirSync(xdgDir, { recursive: true });
    mkdirSync(workDir, { recursive: true });

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
    Reflect.set(process.env, 'APPDATA', xdgDir);

    Reflect.deleteProperty(process.env, 'CLOUDFLARE_API_TOKEN');
    Reflect.deleteProperty(process.env, 'COOKIEGATE_ADMIN_TOKEN');

    process.chdir(workDir);

    return;
  });

  afterEach(async () => {
    process.chdir(originalCwd);

    vi.restoreAllMocks();

    vi.unstubAllGlobals();

    for (const envKey of Object.keys(process.env)) {
      if (Object.hasOwn(originalEnv, envKey) === false) {
        Reflect.deleteProperty(process.env, envKey);
      }
    }

    for (const envPair of Object.entries(originalEnv)) {
      if (process.env[envPair[0]] !== envPair[1]) {
        Reflect.set(process.env, envPair[0], envPair[1]);
      }
    }

    rmSync(isolatedRoot, {
      recursive: true,
      force: true,
    });

    for (const dir of tempDirs.splice(0)) {
      await rm(dir, {
        recursive: true,
        force: true,
      });
    }

    return;
  });

  it('exercises banners CRUD, snippet, settings, and full consent log viewer filters and CSV export', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const logPath: Cli_Menu_InteractiveTest_String = join(dir, 'consents.json');
    const exportCsvPath: Cli_Menu_InteractiveTest_String = join(dir, 'tui-export.csv');

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(logPath, JSON.stringify([
      {
        id: 'r1',
        banner_id: 'main-site',
        consent_id: '11111111-1111-4111-8111-111111111111',
        recorded_at: new Date().toISOString(),
        method: 'accept-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: {
          google_analytics: true,
          microsoft_clarity: true,
        },
      },
      {
        id: 'r2',
        banner_id: 'main-site',
        consent_id: '22222222-2222-4222-8222-222222222222',
        recorded_at: new Date().toISOString(),
        method: 'default',
        reason: 'region',
        policy_version: '2026-12-12',
        country: 'DE',
        region: '',
        choices: {
          google_analytics: false,
          microsoft_clarity: null,
        },
      },
    ], null, 2), 'utf8');

    prompts.inject([
      'banners',
      'list',
      'create',
      'docs-site',
      'Docs Site',
      'Example Organization',
      'auto',
      'frosted-glass',
      'bottom-left',
      'https://docs.example.com',
      '',
      'Docs Privacy',
      'Embedded policy body',
      '2026-12-12',
      '2026-12-12',
      'balanced',
      'opt-out',
      'opt-in',
      true,
      false,
      180,
      'always',
      'always',
      true,
      true,
      'google_analytics, microsoft_clarity',
      'modify',
      'docs-site',
      'Docs Site Updated',
      'Example Organization',
      'dark',
      'minimal-bar',
      'bottom-bar',
      'https://docs.example.com/privacy',
      '',
      '',
      '2026-12-13',
      'https://docs.example.com',
      'strict',
      'opt-in',
      'opt-in',
      true,
      false,
      90,
      'always',
      'always',
      true,
      false,
      'google_analytics, linkedin_insight',
      'snippet',
      'docs-site',
      'https://consent.example.com',
      'remove',
      'docs-site',
      false,
      'remove',
      'docs-site',
      true,
      'back',
      'settings',
      'cookiegate-custom',
      'privacy.example.com',
      730,
      60,
      15000,
      'logs',
      'file',
      logPath,
      'banner',
      'main-site',
      'date',
      '2026-01-01',
      '2026-12-31',
      'method',
      'accept-all',
      '__any__',
      'tag',
      'google_analytics',
      'on',
      'country',
      'US',
      'consent_id',
      '11111111',
      'reset',
      'export',
      exportCsvPath,
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const savedConfig: Cli_Menu_InteractiveTest_String = await readFile(configPath, 'utf8');
    const savedCsv: Cli_Menu_InteractiveTest_String = await readFile(exportCsvPath, 'utf8');

    expect(savedConfig).toContain('cookiegate-custom');

    expect(savedConfig).toContain('privacy.example.com');

    expect(savedConfig).toContain('"banner_shown_retention_days": 60');

    expect(savedCsv).toContain('11111111-1111-4111-8111-111111111111');

    return;
  });

  it('orders last_updated immediately after embedded_body, skips it when empty, and couples backdrop directly to dismissible: false', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-order-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    prompts.inject([
      'banners',
      'create',
      'mandatory-site',
      'Mandatory Site',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://mandatory.example.com',
      'https://mandatory.example.com/privacy',
      '',
      '',
      '2026-12-12',
      'strict',
      'opt-in',
      'opt-in',
      false,
      false,
      120,
      'always',
      'always',
      true,
      true,
      'google_analytics, microsoft_clarity',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const savedConfig: Cli_Menu_InteractiveTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_Menu_InteractiveTest_Config;
    const mandatoryBanner: Cli_Menu_InteractiveTest_OptionalBanner = savedConfig['banners'].find((banner) => banner['id'] === 'mandatory-site');

    expect(mandatoryBanner).toBeDefined();

    if (mandatoryBanner !== undefined) {
      expect(mandatoryBanner['dismissible']).toBe(false);

      expect(mandatoryBanner['consent_max_age_days']).toBe(120);

      expect('mask' in mandatoryBanner).toBe(false);
    }

    expect(validateLastUpdatedDate('2026-12-12')).toBe(true);

    expect(validateLastUpdatedDate('2025-02-29')).not.toBe(true);

    expect(validateLastUpdatedDate('not-a-date')).not.toBe(true);

    return;
  });

  it('asks for consent_max_age_days when modifying a banner and saves the answer', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-max-age-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    prompts.inject([
      'banners',
      'modify',
      'main-site',
      'Main Website',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://example.com/privacy',
      '',
      '',
      '2026-12-12',
      'https://example.com',
      'strict',
      'opt-in',
      'opt-in',
      true,
      false,
      45,
      'always',
      'always',
      false,
      true,
      'google_analytics, microsoft_clarity',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const savedConfig: Cli_Menu_InteractiveTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_Menu_InteractiveTest_Config;

    expect(savedConfig['banners'].map((banner) => banner['consent_max_age_days'])).toEqual([45]);

    return;
  });

  it('asks where Reject all goes on the first screen and in Preferences, asks for reject_all_regions only under "as-required", and clears it when left blank', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-reject-regions-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const modifyAnswers: Cli_Menu_InteractiveTest_PromptAnswers = [
      'modify',
      'main-site',
      'Main Website',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://example.com/privacy',
      '',
      '',
      '2026-12-12',
      'https://example.com',
      'strict',
      'opt-out',
      'opt-in',
      true,
      false,
      365,
      'as-required',
      'never',
    ];
    const modifyTail: Cli_Menu_InteractiveTest_PromptAnswers = [
      false,
      true,
      'google_analytics, microsoft_clarity',
    ];

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    prompts.inject([
      'banners',
      'create',
      'eu-site',
      'EU Site',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://eu.example.com',
      'https://eu.example.com/privacy',
      '',
      '',
      '2026-12-12',
      'balanced',
      'opt-out',
      'opt-in',
      true,
      false,
      365,
      'as-required',
      'never',
      'FR, IT',
      false,
      true,
      'google_analytics',
      ...modifyAnswers,
      'DE, CA-QC',
      ...modifyTail,
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const limitedConfig: Cli_Menu_InteractiveTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_Menu_InteractiveTest_Config;

    expect(limitedConfig['banners'].map((banner) => banner['reject_all_regions'])).toEqual([
      [
        'DE',
        'CA-QC',
      ],
      [
        'FR',
        'IT',
      ],
    ]);

    expect(limitedConfig['banners'].map((banner) => banner['reject_all'])).toEqual([
      {
        first_screen: 'as-required',
        preferences: 'never',
      },
      {
        first_screen: 'as-required',
        preferences: 'never',
      },
    ]);

    prompts.inject([
      'banners',
      ...modifyAnswers,
      '',
      ...modifyTail,
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const clearedConfig: Cli_Menu_InteractiveTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_Menu_InteractiveTest_Config;

    expect(clearedConfig['banners'].map((banner) => 'reject_all_regions' in banner)).toEqual([
      false,
      true,
    ]);

    return;
  });

  it('asks for honor_gpc_regions only when honor_gpc is off, saves the listed codes, and clears them when left blank', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-gpc-regions-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const modifyAnswers: Cli_Menu_InteractiveTest_PromptAnswers = [
      'modify',
      'main-site',
      'Main Website',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://example.com/privacy',
      '',
      '',
      '2026-12-12',
      'https://example.com',
      'strict',
      'opt-out',
      'opt-out',
      true,
      false,
      365,
      'always',
      'always',
      false,
      false,
    ];
    const modifyTail: Cli_Menu_InteractiveTest_PromptAnswers = ['google_analytics, microsoft_clarity'];

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    prompts.inject([
      'banners',
      'create',
      'ct-site',
      'CT Site',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://ct.example.com',
      'https://ct.example.com/privacy',
      '',
      '',
      '2026-12-12',
      'balanced',
      'opt-out',
      'opt-out',
      true,
      false,
      365,
      'always',
      'always',
      false,
      false,
      'US-CT, us-co',
      'google_analytics',
      ...modifyAnswers,
      'US-CT',
      ...modifyTail,
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const scopedConfig: Cli_Menu_InteractiveTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_Menu_InteractiveTest_Config;

    expect(scopedConfig['banners'].map((banner) => [
      banner['honor_gpc'],
      banner['honor_gpc_regions'],
    ])).toEqual([
      [
        false,
        ['US-CT'],
      ],
      [
        false,
        [
          'US-CT',
          'us-co',
        ],
      ],
    ]);

    const warnSpy: Cli_Menu_InteractiveTest_LoggerSpy = vi.spyOn(Logger, 'warn');

    prompts.inject([
      'banners',
      ...modifyAnswers,
      '',
      ...modifyTail,
      'modify',
      'ct-site',
      'CT Site',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://ct.example.com/privacy',
      '',
      '',
      '2026-12-12',
      'https://ct.example.com',
      'balanced',
      'opt-out',
      'opt-out',
      true,
      false,
      365,
      'always',
      'always',
      false,
      true,
      'google_analytics',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const editedConfig: Cli_Menu_InteractiveTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_Menu_InteractiveTest_Config;

    expect(editedConfig['banners'].map((banner) => [
      banner['honor_gpc'],
      'honor_gpc_regions' in banner,
      banner['tags'].map((tag) => tag['key']),
    ])).toEqual([
      [
        false,
        false,
        [
          'google_analytics',
          'microsoft_clarity',
        ],
      ],
      [
        true,
        true,
        ['google_analytics'],
      ],
    ]);

    expect(warnSpy).toHaveBeenCalledWith('Banner "ct-site": honor_gpc_regions is ignored because honor_gpc is true, which honors Global Privacy Control everywhere. Set honor_gpc to false to honor it only in those regions.');

    return;
  });

  it('prefills the honor_gpc_regions edit prompt as editable text, so Enter keeps the saved list and clearing the field removes it', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-gpc-prefill-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const baseConfig: Cli_Menu_InteractiveTest_Config = createDefaultConfig();

    await writeFile(configPath, `${JSON.stringify({
      ...baseConfig,
      banners: baseConfig['banners'].map((banner) => ({
        ...banner,
        honor_gpc: false,
        honor_gpc_regions: [
          'US-CT',
          'US-CO',
        ],
      })),
    }, null, 2)}\n`, 'utf8');

    vi.mocked(prompts).mockClear();

    prompts.inject([
      'banners',
      'modify',
      'main-site',
      'Main Website',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://example.com/privacy',
      '',
      '',
      '2026-12-12',
      'https://example.com',
      'strict',
      'opt-in',
      'opt-in',
      true,
      false,
      365,
      'always',
      'always',
      false,
      false,
      'US-CT, US-CO',
      'google_analytics, microsoft_clarity',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const regionPrompt: Cli_Menu_InteractiveTest_OptionalPromptObject = vi.mocked(prompts).mock.calls
      .flatMap((call) => [call[0]].flat())
      .find((question) => question['name'] === 'honor_gpc_regions');

    if (regionPrompt === undefined) {
      throw new Error('Missing honor_gpc_regions prompt.');
    }

    const keptInput: Cli_Menu_InteractiveTest_PassThrough = new PassThrough();

    // @types/prompts declares the text element as void, but it returns the answer promise.
    const kept: Cli_Menu_InteractiveTest_UnknownPromise = (Reflect.apply(prompts.prompts.text, prompts.prompts, [{
      ...regionPrompt,
      type: 'text',
      stdin: keptInput,
      stdout: new PassThrough(),
    }]) as Cli_Menu_InteractiveTest_Unknown) as Cli_Menu_InteractiveTest_UnknownPromise;

    keptInput.write('\r');

    expect(await kept).toBe('US-CT, US-CO');

    const clearedInput: Cli_Menu_InteractiveTest_PassThrough = new PassThrough();
    const cleared: Cli_Menu_InteractiveTest_UnknownPromise = (Reflect.apply(prompts.prompts.text, prompts.prompts, [{
      ...regionPrompt,
      type: 'text',
      stdin: clearedInput,
      stdout: new PassThrough(),
    }]) as Cli_Menu_InteractiveTest_Unknown) as Cli_Menu_InteractiveTest_UnknownPromise;

    clearedInput.write('\x7f'.repeat('US-CT, US-CO'.length));

    clearedInput.write('\r');

    expect(await cleared).toBe('');

    return;
  });

  it('aborts safely on Ctrl+C cancellation without overwriting config and preserves select defaults on modify', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-cancel-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const initialConfig: Cli_Menu_InteractiveTest_Config = createDefaultConfig();
    const firstBanner: Cli_Menu_InteractiveTest_OptionalBanner = initialConfig['banners'][0];

    expect(firstBanner).toBeDefined();

    if (firstBanner !== undefined) {
      Reflect.set(firstBanner, 'design', 'frosted-glass');
      Reflect.set(firstBanner, 'position', 'bottom-left');
      Reflect.set(firstBanner, 'default_mode', 'opt-out');
    }

    const originalText: Cli_Menu_InteractiveTest_String = `${JSON.stringify(initialConfig, null, 2)}\n`;

    await writeFile(configPath, originalText, 'utf8');

    prompts.inject([
      'banners',
      'modify',
      'main-site',
      'Partially Edited Name',
      new Error('cancelled'),
      'back',
      'settings',
      'should-not-save',
      new Error('cancelled'),
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const afterCancel: Cli_Menu_InteractiveTest_String = await readFile(configPath, 'utf8');

    expect(afterCancel).toBe(originalText);

    prompts.inject([
      'banners',
      'modify',
      'main-site',
      'Main Website Kept',
      'Example Organization',
      'frosted-glass',
      'bottom-left',
      'https://example.com/privacy',
      '',
      '',
      '2026-12-12',
      'https://example.com',
      'opt-out',
      true,
      false,
      false,
      'always',
      'always',
      true,
      true,
      'google_analytics, microsoft_clarity',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const modifiedConfig: Cli_Menu_InteractiveTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_Menu_InteractiveTest_Config;
    const modifiedBanner: Cli_Menu_InteractiveTest_OptionalBanner = modifiedConfig['banners'][0];

    expect(modifiedBanner).toBeDefined();

    if (modifiedBanner !== undefined) {
      expect(modifiedBanner['design']).toBe('frosted-glass');

      expect(modifiedBanner['position']).toBe('bottom-left');

      expect(modifiedBanner['default_mode']).toBe('opt-out');
    }

    return;
  });

  it('prompts for masked token with --endpoint, filters by reason, and rejects half-filled embedded policy or HTTP snippet URL', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-parity-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      records: [{
        id: 'r-gpc',
        banner_id: 'main-site',
        consent_id: '44444444-4444-4444-8444-444444444444',
        recorded_at: new Date().toISOString(),
        method: 'default',
        reason: 'gpc',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: {
          google_analytics: false,
          microsoft_clarity: false,
        },
      }],
    }), { status: 200 })));

    prompts.inject([
      'banners',
      'create',
      'bad-policy',
      'Bad Policy',
      'Example Organization',
      'auto',
      'docs-native',
      'bottom-right',
      'https://example.com',
      '',
      'Only Title',
      '',
      '',
      '2026-12-12',
      'strict',
      'opt-in',
      'opt-in',
      true,
      false,
      365,
      'always',
      'always',
      true,
      true,
      'google_analytics, microsoft_clarity',
      'snippet',
      'main-site',
      'http://insecure.example.com',
      'back',
      'logs',
      'secret-live-token',
      'method',
      'default',
      'gpc',
      'back',
      'exit',
    ]);

    await expect(runTui({
      config: configPath,
      endpoint: 'https://consent.example.com',
    })).resolves.toBeUndefined();

    expect(Object.hasOwn(process.env, 'CLOUDFLARE_API_TOKEN')).toBe(false);

    return;
  });

  it('supports multi-worker folder picker creation and handles duplicate worker folder safely on switch', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-multi-'));

    tempDirs.push(dir);

    const originalXdg: Cli_Menu_InteractiveTest_OptionalString = process.env['XDG_CONFIG_HOME'];
    const originalAppData: Cli_Menu_InteractiveTest_OptionalString = process.env['APPDATA'];
    const previousCwd: Cli_Menu_InteractiveTest_String = process.cwd();
    const xdgDir: Cli_Menu_InteractiveTest_String = join(dir, 'xdg');
    const workDir: Cli_Menu_InteractiveTest_String = join(dir, 'work');
    const folderOne: Cli_Menu_InteractiveTest_String = join(xdgDir, 'cookiegate', 'site-a');
    const folderTwo: Cli_Menu_InteractiveTest_String = join(xdgDir, 'cookiegate', 'site-b');

    await mkdir(folderOne, { recursive: true });
    await mkdir(folderTwo, { recursive: true });
    await mkdir(workDir, { recursive: true });
    await writeFile(join(folderOne, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(folderTwo, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
    Reflect.set(process.env, 'APPDATA', xdgDir);

    process.chdir(workDir);

    try {
      prompts.inject([
        '__create__',
        'site-c',
        'switch-worker',
        '__create__',
        'site-c',
        'exit',
      ]);

      await expect(interactiveMenu({
        configDirs: [
          folderOne,
          folderTwo,
        ],
      })).resolves.toBeUndefined();

      const createdConfig: Cli_Menu_InteractiveTest_String = await readFile(join(xdgDir, 'cookiegate', 'site-c', 'config.json'), 'utf8');

      expect(createdConfig).toContain('"worker_name": "site-c"');
    } finally {
      process.chdir(previousCwd);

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
    }

    return;
  });

  it('supports Manage Worker Folders submenu for migrate, rename, and delete with active-config fallback', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-manage-'));

    tempDirs.push(dir);

    const originalXdg: Cli_Menu_InteractiveTest_OptionalString = process.env['XDG_CONFIG_HOME'];
    const originalAppData: Cli_Menu_InteractiveTest_OptionalString = process.env['APPDATA'];
    const previousCwd: Cli_Menu_InteractiveTest_String = process.cwd();
    const xdgDir: Cli_Menu_InteractiveTest_String = join(dir, 'xdg');
    const workDir: Cli_Menu_InteractiveTest_String = join(dir, 'work');
    const rootAppDir: Cli_Menu_InteractiveTest_String = join(xdgDir, 'cookiegate');

    await mkdir(rootAppDir, { recursive: true });
    await mkdir(workDir, { recursive: true });
    await writeFile(join(rootAppDir, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
    Reflect.set(process.env, 'APPDATA', xdgDir);

    process.chdir(workDir);

    try {
      const infoSpy: Cli_Menu_InteractiveTest_LoggerSpy = vi.spyOn(Logger, 'info');

      prompts.inject([
        'manage-workers',
        'back',
        'manage-workers',
        'rename',
        'manage-workers',
        'migrate',
        'migrated-site',
        'manage-workers',
        'migrate',
        'manage-workers',
        'rename',
        join(rootAppDir, 'migrated-site'),
        'active-renamed',
        'switch-worker',
        '__create__',
        'secondary-site',
        'manage-workers',
        'rename',
        join(rootAppDir, 'active-renamed'),
        'renamed-site',
        'manage-workers',
        'delete',
        join(rootAppDir, 'renamed-site'),
        false,
        'manage-workers',
        'delete',
        join(rootAppDir, 'renamed-site'),
        true,
        'manage-workers',
        'delete',
        join(rootAppDir, 'secondary-site'),
        true,
        'exit',
      ]);

      await expect(interactiveMenu()).resolves.toBeUndefined();

      expect(infoSpy).toHaveBeenCalledWith(`Switched active worker config to "${join(rootAppDir, 'migrated-site', 'config.json')}".`);

      expect(infoSpy).toHaveBeenCalledWith(`Switched active worker config to "${join(rootAppDir, 'active-renamed', 'config.json')}".`);

      expect(infoSpy).not.toHaveBeenCalledWith(`Switched active worker config to "${join(rootAppDir, 'renamed-site', 'config.json')}".`);

      expect(existsSync(join(rootAppDir, 'config.json'))).toBe(false);

      expect(existsSync(join(rootAppDir, 'migrated-site'))).toBe(false);

      expect(existsSync(join(rootAppDir, 'secondary-site'))).toBe(false);

      expect(existsSync(join(rootAppDir, 'renamed-site'))).toBe(false);

      expect(existsSync(join(rootAppDir, 'default', 'config.json'))).toBe(true);

      expect(vi.mocked(getDeleteWorkerFolderPrompt)).toHaveBeenCalledWith('renamed-site', false);

      expect(vi.mocked(getDeleteWorkerFolderPrompt)).toHaveBeenCalledWith('secondary-site', true);
    } finally {
      process.chdir(previousCwd);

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
    }

    return;
  });

  it('leaves the legacy root config.json and .env in place when the migrate target already has a config.json', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-migrate-taken-'));

    tempDirs.push(dir);

    const originalXdg: Cli_Menu_InteractiveTest_OptionalString = process.env['XDG_CONFIG_HOME'];
    const originalAppData: Cli_Menu_InteractiveTest_OptionalString = process.env['APPDATA'];
    const previousCwd: Cli_Menu_InteractiveTest_String = process.cwd();
    const xdgDir: Cli_Menu_InteractiveTest_String = join(dir, 'xdg');
    const workDir: Cli_Menu_InteractiveTest_String = join(dir, 'work');
    const rootAppDir: Cli_Menu_InteractiveTest_String = join(xdgDir, 'cookiegate');
    const takenDir: Cli_Menu_InteractiveTest_String = join(rootAppDir, 'taken-site');
    const rootConfig: Cli_Menu_InteractiveTest_String = `${JSON.stringify(createDefaultConfig(), null, 2)}\n`;

    await mkdir(takenDir, { recursive: true });
    await mkdir(workDir, { recursive: true });
    await writeFile(join(rootAppDir, 'config.json'), rootConfig, 'utf8');
    await writeFile(join(rootAppDir, '.env'), 'CLOUDFLARE_API_TOKEN=legacy-token\n', 'utf8');
    await writeFile(join(takenDir, 'config.json'), rootConfig, 'utf8');

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
    Reflect.set(process.env, 'APPDATA', xdgDir);

    process.chdir(workDir);

    try {
      const warnSpy: Cli_Menu_InteractiveTest_LoggerSpy = vi.spyOn(Logger, 'warn');

      prompts.inject([
        'manage-workers',
        'migrate',
        'taken-site',
        'exit',
      ]);

      await expect(interactiveMenu({ config: join(rootAppDir, 'config.json') })).resolves.toBeUndefined();

      expect(warnSpy).toHaveBeenCalledWith(`Left config.json and .env in "${rootAppDir}" because "${takenDir}" already has a config.json.`);

      expect(warnSpy.mock.calls.some((call) => String(call[0]).startsWith('Skipped existing entries'))).toBe(false);

      expect(await readFile(join(rootAppDir, 'config.json'), 'utf8')).toBe(rootConfig);

      expect(await readFile(join(rootAppDir, '.env'), 'utf8')).toBe('CLOUDFLARE_API_TOKEN=legacy-token\n');

      expect(existsSync(join(takenDir, '.env'))).toBe(false);
    } finally {
      process.chdir(previousCwd);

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
    }

    return;
  });

  it('uses the worker .env COOKIEGATE_ADMIN_TOKEN in the consent log viewer before a shell variable', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-admin-token-'));

    tempDirs.push(dir);

    const originalXdg: Cli_Menu_InteractiveTest_OptionalString = process.env['XDG_CONFIG_HOME'];
    const originalAppData: Cli_Menu_InteractiveTest_OptionalString = process.env['APPDATA'];
    const originalAdminToken: Cli_Menu_InteractiveTest_OptionalString = process.env['COOKIEGATE_ADMIN_TOKEN'];
    const previousCwd: Cli_Menu_InteractiveTest_String = process.cwd();
    const xdgDir: Cli_Menu_InteractiveTest_String = join(dir, 'xdg');
    const workDir: Cli_Menu_InteractiveTest_String = join(dir, 'work');
    const workerDir: Cli_Menu_InteractiveTest_String = join(xdgDir, 'cookiegate', 'client-tui');
    const configPath: Cli_Menu_InteractiveTest_String = join(workerDir, 'config.json');
    const fetchMock: Cli_Menu_InteractiveTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({ records: [] }), { status: 200 }));

    await mkdir(workerDir, { recursive: true });

    await mkdir(workDir, { recursive: true });

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    await writeFile(join(workerDir, '.env'), 'COOKIEGATE_ADMIN_TOKEN=worker-admin\n', 'utf8');

    try {
      Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
      Reflect.set(process.env, 'APPDATA', xdgDir);
      Reflect.set(process.env, 'COOKIEGATE_ADMIN_TOKEN', 'shell-admin');

      process.chdir(workDir);

      vi.stubGlobal('fetch', fetchMock);

      prompts.inject([
        'logs',
        'back',
        'exit',
      ]);

      await expect(runTui({
        config: configPath,
        endpoint: 'https://consent.example.com',
      })).resolves.toBeUndefined();

      expect(fetchMock).toHaveBeenCalledWith('https://consent.example.com/v1/admin/consents', {
        headers: {
          Authorization: 'Bearer worker-admin',
        },
      });
    } finally {
      process.chdir(previousCwd);

      vi.unstubAllGlobals();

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

      if (originalAdminToken === undefined) {
        Reflect.deleteProperty(process.env, 'COOKIEGATE_ADMIN_TOKEN');
      } else {
        Reflect.set(process.env, 'COOKIEGATE_ADMIN_TOKEN', originalAdminToken);
      }
    }

    return;
  });

  it('drops worker A .env tokens after Switch Worker Folder to worker B, which has no .env', async () => {
    const appDir: Cli_Menu_InteractiveTest_String = join(isolatedRoot, 'xdg', 'cookiegate');
    const workerADir: Cli_Menu_InteractiveTest_String = join(appDir, 'worker-a');
    const workerBDir: Cli_Menu_InteractiveTest_String = join(appDir, 'worker-b');
    const fetchMock: Cli_Menu_InteractiveTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({ records: [] }), { status: 200 }));

    await mkdir(workerADir, { recursive: true });
    await mkdir(workerBDir, { recursive: true });
    await writeFile(join(workerADir, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(workerBDir, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(workerADir, '.env'), [
      'COOKIEGATE_ADMIN_TOKEN=worker-a-admin',
      'CLOUDFLARE_API_TOKEN=worker-a-cf',
      '',
    ].join('\n'), 'utf8');

    vi.stubGlobal('fetch', fetchMock);

    prompts.inject([
      'switch-worker',
      join(workerBDir, 'config.json'),
      'logs',
      'typed-admin',
      'back',
      'exit',
    ]);

    await expect(runTui({
      config: join(workerADir, 'config.json'),
      endpoint: 'https://consent.example.com',
    })).resolves.toBeUndefined();

    expect(process.env['COOKIEGATE_ADMIN_TOKEN']).toBeUndefined();

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(fetchMock).toHaveBeenCalledWith('https://consent.example.com/v1/admin/consents', {
      headers: {
        Authorization: 'Bearer typed-admin',
      },
    });

    return;
  });

  it('drops worker A .env tokens after Manage Worker Folders deletes active worker A and falls back to a worker without .env', async () => {
    const appDir: Cli_Menu_InteractiveTest_String = join(isolatedRoot, 'xdg', 'cookiegate');
    const workerADir: Cli_Menu_InteractiveTest_String = join(appDir, 'worker-a');
    const workerBDir: Cli_Menu_InteractiveTest_String = join(appDir, 'default');
    const fetchMock: Cli_Menu_InteractiveTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({ records: [] }), { status: 200 }));

    await mkdir(workerADir, { recursive: true });
    await mkdir(workerBDir, { recursive: true });
    await writeFile(join(workerADir, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(workerBDir, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(workerADir, '.env'), [
      'COOKIEGATE_ADMIN_TOKEN=worker-a-admin',
      'CLOUDFLARE_API_TOKEN=worker-a-cf',
      '',
    ].join('\n'), 'utf8');

    vi.stubGlobal('fetch', fetchMock);

    prompts.inject([
      'manage-workers',
      'delete',
      workerADir,
      true,
      'logs',
      'typed-admin',
      'back',
      'exit',
    ]);

    await expect(runTui({
      config: join(workerADir, 'config.json'),
      endpoint: 'https://consent.example.com',
    })).resolves.toBeUndefined();

    expect(existsSync(workerADir)).toBe(false);

    expect(process.env['COOKIEGATE_ADMIN_TOKEN']).toBeUndefined();

    expect(process.env['CLOUDFLARE_API_TOKEN']).toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(fetchMock).toHaveBeenCalledWith('https://consent.example.com/v1/admin/consents', {
      headers: {
        Authorization: 'Bearer typed-admin',
      },
    });

    return;
  });

  it('defaults the snippet and live log URLs to the recorded workers.dev URL when settings.base_domain is empty', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-workers-dev-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const baseConfig: Cli_Menu_InteractiveTest_Config = createDefaultConfig();
    const fetchMock: Cli_Menu_InteractiveTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({ records: [] }), { status: 200 }));
    const writeSpy: Cli_Menu_InteractiveTest_StdoutSpy = vi.spyOn(process.stdout, 'write').mockReturnValue(true);

    await writeFile(configPath, `${JSON.stringify({
      ...baseConfig,
      settings: {
        ...baseConfig['settings'],
        base_domain: undefined,
      },
    }, null, 2)}\n`, 'utf8');

    await mkdir(join(dir, '.wrangler', 'cookiegate'), { recursive: true });

    await writeFile(join(dir, '.wrangler', 'cookiegate', 'deployment.json'), '{"url":"https://cookiegate.acme.workers.dev"}\n', 'utf8');

    vi.stubGlobal('fetch', fetchMock);

    prompts.inject([
      'banners',
      'snippet',
      'main-site',
      undefined,
      'back',
      'logs',
      'endpoint',
      undefined,
      'tui-admin',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    expect(writeSpy.mock.calls.some((call) => String(call[0]).includes('https://cookiegate.acme.workers.dev/v1/banner.js'))).toBe(true);

    expect(fetchMock).toHaveBeenCalledWith('https://cookiegate.acme.workers.dev/v1/admin/consents', {
      headers: {
        Authorization: 'Bearer tui-admin',
      },
    });

    return;
  });

  it('shows banner views by week from the live Worker and explains the command for a local file', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-shown-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const logPath: Cli_Menu_InteractiveTest_String = join(dir, 'consents.json');
    const fetchMock: Cli_Menu_InteractiveTest_FetchMock = vi.fn(async (input: Cli_Menu_InteractiveTest_FetchInput) => {
      if (String(input).includes('/v1/admin/banner-shown') === true) {
        return new Response(JSON.stringify({
          weeks: [{
            week: '2026-12-14',
            shown: 8,
            chosen: 6,
            no_choice: 2,
            no_choice_pct: 25,
          }],
          events: [],
          total: 8,
        }), { status: 200 });
      }

      return new Response(JSON.stringify({ records: [] }), { status: 200 });
    });
    const writeSpy: Cli_Menu_InteractiveTest_StdoutSpy = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const warnSpy: Cli_Menu_InteractiveTest_LoggerSpy = vi.spyOn(Logger, 'warn').mockImplementation(() => undefined);

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    await writeFile(logPath, '[]', 'utf8');

    vi.stubGlobal('fetch', fetchMock);

    prompts.inject([
      'logs',
      'endpoint',
      'https://consent.example.com',
      'tui-admin',
      'banner',
      'main-site',
      'country',
      'DE',
      'shown',
      'back',
      'logs',
      'file',
      logPath,
      'shown',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledWith('https://consent.example.com/v1/admin/banner-shown?banner_id=main-site', {
      headers: {
        Authorization: 'Bearer tui-admin',
      },
    });

    expect(writeSpy.mock.calls.some((call) => String(call[0]).includes('2026-12-14'))).toBe(true);

    expect(warnSpy.mock.calls.some((call) => String(call[0]).includes('npx cookiegate logs shown --file'))).toBe(true);

    expect(warnSpy.mock.calls.some((call) => String(call[0]).includes('only the banner ID and date filters'))).toBe(true);

    return;
  });

  it('shows the same main menu and submenu wording as the other CBN Ventures Worker apps', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-menus-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    vi.mocked(prompts).mockClear();

    prompts.inject([
      'banners',
      'back',
      'logs',
      'back',
      'manage-workers',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    expect(getSelectMenus()).toStrictEqual([
      {
        message: `What would you like to do? (${configPath})`,
        titles: [
          'Manage Banners',
          'Consent Logs',
          'Settings',
          'Deploy',
          'Switch Worker Folder',
          'Manage Worker Folders',
          'Exit',
        ],
      },
      {
        message: 'Manage Banners',
        titles: [
          'Add',
          'List',
          'Edit',
          'Remove',
          'Show Embed Snippet',
          'Go back',
        ],
      },
      {
        message: `What would you like to do? (${configPath})`,
        titles: expect.any(Array),
      },
      {
        message: 'Consent Logs',
        titles: [
          'Local JSON File',
          'Live Worker (/v1/admin/consents)',
          'Go back',
        ],
      },
      {
        message: `What would you like to do? (${configPath})`,
        titles: expect.any(Array),
      },
      {
        message: 'Manage Worker Folders',
        titles: [
          'Move Old Config Files into a Worker Folder',
          'Rename Worker Folder',
          'Delete Worker Folder',
          'Go back',
        ],
      },
      {
        message: `What would you like to do? (${configPath})`,
        titles: expect.any(Array),
      },
    ]);

    return;
  });

  it('ends each banner picker with Go back, which returns to Manage Banners without changes', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-banner-back-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');
    const original: Cli_Menu_InteractiveTest_String = `${JSON.stringify(createDefaultConfig(), null, 2)}\n`;

    await writeFile(configPath, original, 'utf8');

    vi.mocked(prompts).mockClear();

    prompts.inject([
      'banners',
      'modify',
      '__back__',
      'remove',
      '__back__',
      'snippet',
      '__back__',
      'back',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    const pickers: Cli_Menu_InteractiveTest_PromptMenus = getSelectMenus().filter((menu) => menu['message'].startsWith('Select banner') === true);

    expect(pickers.map((menu) => menu['message'])).toStrictEqual([
      'Select banner to edit:',
      'Select banner to remove:',
      'Select banner:',
    ]);

    for (const picker of pickers) {
      expect(picker['titles'].at(-1)).toBe('Go back');
    }

    expect(await readFile(configPath, 'utf8')).toBe(original);

    return;
  });

  it('runs the full deploy (which validates config.json and generates wrangler.toml) from the Deploy item', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-deploy-'));

    tempDirs.push(dir);

    const configPath: Cli_Menu_InteractiveTest_String = join(dir, 'config.json');

    await writeFile(configPath, `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    vi.mocked(deploy).mockClear();

    vi.mocked(deploy).mockResolvedValueOnce(undefined);

    prompts.inject([
      'deploy',
      'exit',
    ]);

    await expect(runTui({ config: configPath })).resolves.toBeUndefined();

    expect(vi.mocked(deploy)).toHaveBeenCalledTimes(1);

    expect(vi.mocked(deploy)).toHaveBeenCalledWith(configPath, true);

    return;
  });

  it('labels worker folders by name, marks the current one, and offers Exit at startup or Go back when switching', async () => {
    const folderOne: Cli_Menu_InteractiveTest_String = join(isolatedRoot, 'xdg', 'cookiegate', 'site-a');
    const folderTwo: Cli_Menu_InteractiveTest_String = join(isolatedRoot, 'xdg', 'cookiegate', 'site-b');
    const projectDir: Cli_Menu_InteractiveTest_String = join(isolatedRoot, 'work', 'my-project');

    await mkdir(folderOne, { recursive: true });
    await mkdir(folderTwo, { recursive: true });
    await mkdir(projectDir, { recursive: true });
    await writeFile(join(folderOne, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(folderTwo, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(projectDir, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    vi.mocked(prompts).mockClear();

    prompts.inject([
      join(folderOne, 'config.json'),
      'switch-worker',
      '__back__',
      'exit',
    ]);

    await expect(interactiveMenu({
      configDirs: [
        folderOne,
        folderTwo,
        projectDir,
      ],
    })).resolves.toBeUndefined();

    const menus: Cli_Menu_InteractiveTest_PromptMenus = getSelectMenus();

    expect(menus[0]).toStrictEqual({
      message: 'Select a worker folder',
      titles: [
        `site-a (${folderOne})`,
        `site-b (${folderTwo})`,
        join(projectDir, 'config.json'),
        '+ Create new worker folder',
        'Exit',
      ],
    });

    expect(menus[2]).toStrictEqual({
      message: 'Select a worker folder',
      titles: [
        `site-a (${folderOne}) (current)`,
        `site-b (${folderTwo})`,
        '+ Create new worker folder',
        'Go back',
      ],
    });

    expect(menus[3]).toStrictEqual({
      message: `What would you like to do? (${join(folderOne, 'config.json')})`,
      titles: expect.any(Array),
    });

    vi.mocked(prompts).mockClear();

    prompts.inject(['__back__']);

    await expect(interactiveMenu({
      configDirs: [
        folderOne,
        folderTwo,
      ],
    })).resolves.toBeUndefined();

    expect(getSelectMenus()).toHaveLength(1);

    return;
  });

  it('lists Strict first and labels it (default) in the shared add and edit banner preset choices', () => {
    expect(bannerPresetChoices.map((choice) => choice['value'])).toStrictEqual([
      'strict',
      'balanced',
      'permissive',
      'custom',
    ]);

    const defaultChoices: Cli_Menu_InteractiveTest_StringList = bannerPresetChoices
      .filter((choice) => choice['title'].includes('(default ') === true || choice['title'].includes('(default)') === true)
      .map((choice) => choice['value']);

    expect(defaultChoices).toStrictEqual(['strict']);

    return;
  });

  return;
});
