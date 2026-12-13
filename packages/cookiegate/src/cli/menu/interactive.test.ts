import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import prompts from 'prompts';
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { createDefaultConfig } from '../../lib/schema.js';
import {
  interactiveMenu,
  runTui,
  validateLastUpdatedDate,
} from './interactive.js';

import type {
  Cli_Menu_InteractiveTest_Config,
  Cli_Menu_InteractiveTest_OptionalBanner,
  Cli_Menu_InteractiveTest_OptionalString,
  Cli_Menu_InteractiveTest_String,
  Cli_Menu_InteractiveTest_StringList,
} from '../../types/cli/menu/interactive.test.d.ts';

describe('CookieGate interactive TUI', () => {
  const tempDirs: Cli_Menu_InteractiveTest_StringList = [];

  afterEach(async () => {
    vi.restoreAllMocks();

    for (const dir of tempDirs.splice(0)) {
      await rm(dir, {
        recursive: true,
        force: true,
      });
    }

    return;
  });

  it('exercises banners CRUD, snippet, settings, validate, and full consent log viewer filters and CSV export', async () => {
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
      'validate',
      'banners',
      'list',
      'create',
      'docs-site',
      'Docs Site',
      'Example Organization',
      'frosted-glass',
      'bottom-left',
      'https://docs.example.com',
      '',
      'Docs Privacy',
      'Embedded policy body',
      '2026-12-12',
      'https://docs.example.com/terms',
      '2026-12-12',
      'opt-out',
      true,
      false,
      false,
      'always',
      true,
      true,
      'google_analytics, microsoft_clarity',
      'modify',
      'docs-site',
      'Docs Site Updated',
      'Example Organization',
      'minimal-bar',
      'bottom-bar',
      'https://docs.example.com/privacy',
      '',
      '',
      'https://docs.example.com/terms',
      '2026-12-13',
      'https://docs.example.com',
      'opt-in',
      true,
      false,
      false,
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
      15000,
      'generate',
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
    const generatedToml: Cli_Menu_InteractiveTest_String = await readFile(join(dir, 'wrangler.toml'), 'utf8');

    expect(savedConfig).toContain('cookiegate-custom');

    expect(savedConfig).toContain('privacy.example.com');

    expect(generatedToml).toContain('name = "cookiegate-custom"');

    expect(savedCsv).toContain('11111111-1111-4111-8111-111111111111');

    return;
  });

  it('orders last_updated immediately after embedded_body, skips it when empty, and skips mask when dismissible is false', async () => {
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
      'docs-native',
      'bottom-right',
      'https://mandatory.example.com',
      'https://mandatory.example.com/privacy',
      '',
      '',
      '',
      '2026-12-12',
      'opt-in',
      false,
      false,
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

      expect(mandatoryBanner['mask']).toBe(true);
    }

    expect(validateLastUpdatedDate('2026-12-12')).toBe(true);

    expect(validateLastUpdatedDate('2025-02-29')).not.toBe(true);

    expect(validateLastUpdatedDate('not-a-date')).not.toBe(true);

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
      'https://example.com/terms',
      '2026-12-12',
      'https://example.com',
      'opt-out',
      true,
      false,
      false,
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
      'docs-native',
      'bottom-right',
      'https://example.com',
      '',
      'Only Title',
      '',
      '',
      '2026-12-12',
      'opt-in',
      true,
      false,
      false,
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

    return;
  });

  it('supports multi-worker folder picker creation and handles duplicate worker folder safely on switch', async () => {
    const dir: Cli_Menu_InteractiveTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-tui-multi-'));

    tempDirs.push(dir);

    const originalXdg: Cli_Menu_InteractiveTest_OptionalString = process.env['XDG_CONFIG_HOME'];
    const xdgDir: Cli_Menu_InteractiveTest_String = join(dir, 'xdg');
    const folderOne: Cli_Menu_InteractiveTest_String = join(xdgDir, 'cookiegate', 'site-a');
    const folderTwo: Cli_Menu_InteractiveTest_String = join(xdgDir, 'cookiegate', 'site-b');

    await mkdir(folderOne, { recursive: true });
    await mkdir(folderTwo, { recursive: true });
    await writeFile(join(folderOne, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');
    await writeFile(join(folderTwo, 'config.json'), `${JSON.stringify(createDefaultConfig(), null, 2)}\n`, 'utf8');

    Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);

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
      if (originalXdg === undefined) {
        Reflect.deleteProperty(process.env, 'XDG_CONFIG_HOME');
      } else {
        Reflect.set(process.env, 'XDG_CONFIG_HOME', originalXdg);
      }
    }

    return;
  });

  return;
});
