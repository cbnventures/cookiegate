import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Logger } from '@cbnventures/nova/toolkit';
import prompts from 'prompts';
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { createDefaultConfig } from '../lib/schema.js';
import {
  formatBannerShownTable,
  formatConsentTable,
  loadConfigFile,
  runBannerAdd,
  runBannerEdit,
  runBannerList,
  runBannerRemove,
  runInit,
  runLogsExport,
  runLogsList,
  runLogsShown,
  runLogsSummary,
  runSettingsEdit,
  runSettingsShow,
  runSnippet,
  runValidate,
} from './commands.js';

import type {
  Cli_CommandsTest_Boolean,
  Cli_CommandsTest_Config,
  Cli_CommandsTest_FetchMock,
  Cli_CommandsTest_OptionalBanner,
  Cli_CommandsTest_OptionalBanners,
  Cli_CommandsTest_OptionalConfig,
  Cli_CommandsTest_OptionalRecords,
  Cli_CommandsTest_OptionalString,
  Cli_CommandsTest_OptionalSummary,
  Cli_CommandsTest_OptionalWeeks,
  Cli_CommandsTest_Preset,
  Cli_CommandsTest_Records,
  Cli_CommandsTest_ShownRecord,
  Cli_CommandsTest_String,
  Cli_CommandsTest_StringList,
  Cli_CommandsTest_Unknown,
  Cli_CommandsTest_WarnSpy,
} from '../types/cli/commands.test.d.ts';

describe('CookieGate CLI commands', () => {
  const tempDirs: Cli_CommandsTest_StringList = [];

  afterEach(async () => {
    process.exitCode = undefined;
    vi.restoreAllMocks();

    for (const dir of tempDirs.splice(0)) {
      await rm(dir, {
        recursive: true,
        force: true,
      });
    }

    return;
  });

  it('initializes, validates, adds, lists, edits, removes banners, and prints multi-banner snippet', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-cli-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');
    const created: Cli_CommandsTest_Boolean = await runInit({ output: configPath });

    expect(created).toBe(true);

    const valid: Cli_CommandsTest_Boolean = await runValidate({ config: configPath });

    expect(valid).toBe(true);

    const added: Cli_CommandsTest_OptionalConfig = await runBannerAdd({
      config: configPath,
      id: 'docs-site',
      name: 'Docs Site',
      entityName: 'Example Organization',
      preset: 'strict',
      dismissible: false,
      showLocation: true,
      rejectAll: 'as-required',
      unknownRegionMode: 'opt-out',
      theme: 'dark',
      embeddedPolicyUpdated: '2026-12-10',
      embeddedPolicyTitle: 'Docs Privacy',
      embeddedPolicyBody: 'We store only anonymous consent records.',
      policyVersion: '2026-12-12',
      origin: ['https://docs.example.com'],
      design: 'frosted-glass',
      position: 'bottom-left',
      consentMaxAgeDays: 180,
    });

    expect(added).toBeDefined();

    if (added !== undefined) {
      expect(added['banners']).toHaveLength(2);

      expect(added['banners'].map((banner) => banner['consent_max_age_days'])).toEqual([
        365,
        180,
      ]);
    }

    const listed: Cli_CommandsTest_OptionalBanners = await runBannerList({ config: configPath });

    expect(listed).toHaveLength(2);

    const edited: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'docs-site',
      design: 'minimal-bar',
      position: 'center',
      theme: 'light',
      rejectAll: 'preferences-only',
      unknownRegionMode: 'opt-in',
      optOutDefaultOn: true,
      honorGpc: false,
      tags: 'google_analytics, linkedin_insight',
      addOrigin: ['http://localhost:3000'],
      consentMaxAgeDays: 90,
    });

    expect(edited).toBeDefined();

    if (edited !== undefined) {
      const updatedDocs: Cli_CommandsTest_OptionalBanner = edited['banners'].find((banner) => banner['id'] === 'docs-site');

      expect(updatedDocs).toBeDefined();

      if (updatedDocs !== undefined) {
        expect(updatedDocs['design']).toBe('minimal-bar');

        expect(updatedDocs['position']).toBe('center');

        expect(updatedDocs['theme']).toBe('light');

        expect(updatedDocs['opt_out_default_on']).toBe(true);

        expect(updatedDocs['honor_gpc']).toBe(false);

        expect(updatedDocs).toMatchObject({
          preset: 'strict',
          dismissible: false,
          show_location: true,
          consent_max_age_days: 90,
          reject_all: {
            first_screen: 'never',
            preferences: 'always',
          },
          unknown_region_mode: 'opt-in',
          embedded_privacy_policy: { last_updated: '2026-12-10' },
        });

        expect('mask' in updatedDocs).toBe(false);

        expect(updatedDocs['tags'].map((tag) => tag['key'])).toEqual([
          'google_analytics',
          'linkedin_insight',
        ]);
      }
    }

    const stdoutSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const shownSettings: Cli_CommandsTest_OptionalConfig = await runSettingsShow({ config: configPath });
    const shownOutput: Cli_CommandsTest_String = stdoutSpy.mock.calls.map((call) => String(call[0])).join('');

    stdoutSpy.mockRestore();

    expect(shownSettings).toBeDefined();

    expect(shownOutput).toContain('"banner_shown_retention_days": 90');

    const editedSettings: Cli_CommandsTest_OptionalConfig = await runSettingsEdit({
      config: configPath,
      workerName: 'cookiegate-edge',
      baseDomain: 'privacy.example.com',
      logRetentionDays: 730,
      bannerShownRetentionDays: 120,
      maxRecords: 10000,
    });

    expect(editedSettings).toBeDefined();

    if (editedSettings !== undefined) {
      expect(editedSettings['settings']['worker_name']).toBe('cookiegate-edge');

      expect(editedSettings['settings']['base_domain']).toBe('privacy.example.com');

      expect(editedSettings['settings']['log_retention_days']).toBe(730);

      expect(editedSettings['settings']['banner_shown_retention_days']).toBe(120);

      expect(editedSettings['settings']['max_records']).toBe(10000);
    }

    const snippet: Cli_CommandsTest_OptionalString = await runSnippet({
      bannerId: 'docs-site',
      endpoint: 'https://consent.example.com',
      config: configPath,
    });

    expect(snippet).toContain('subscribe');

    expect(snippet).not.toContain('data-cookiegate-category');

    expect(snippet).not.toContain('data-cookiegate-tag');

    expect(snippet).toContain('data-banner-id="docs-site"');

    expect(snippet).toContain('https://consent.example.com/v1/banner.js');

    expect(snippet).toContain('state.choices["google_analytics"] === true');

    expect(snippet).toContain('state.choices["linkedin_insight"] === true');

    expect(snippet).toContain('disabledUrls');

    expect(snippet).toContain('policy');

    expect(snippet).toContain('theme');

    expect(snippet).toContain('locale');

    expect(snippet).toContain('customCss');

    expect(snippet).toContain('stylesheets');

    const removed: Cli_CommandsTest_OptionalConfig = await runBannerRemove({
      config: configPath,
      id: 'docs-site',
    });

    expect(removed).toBeDefined();

    if (removed !== undefined) {
      expect(removed['banners']).toHaveLength(1);
    }

    return;
  });

  it('warns during validate only when log_retention_days is shorter than consent_max_age_days', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-cli-retention-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');

    await runInit({ output: configPath });

    const warnSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'warn');

    expect(await runValidate({ config: configPath })).toBe(true);

    expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('log_retention_days'));

    await runSettingsEdit({
      config: configPath,
      logRetentionDays: 100,
    });

    warnSpy.mockClear();

    expect(await runValidate({ config: configPath })).toBe(true);

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('settings.log_retention_days (100) is shorter than consent_max_age_days (365)'));

    return;
  });

  it('sets, clears, validates, and warns about reject_all_regions through banner add and edit', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-cli-reject-regions-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');

    await runInit({ output: configPath });

    const warnSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'warn');
    const edited: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      rejectAll: 'as-required',
      rejectAllRegions: 'DE, CA-QC,',
    });

    expect(edited).toMatchObject({
      banners: [{
        reject_all_regions: [
          'DE',
          'CA-QC',
        ],
      }],
    });

    expect(warnSpy).not.toHaveBeenCalledWith(expect.stringContaining('reject_all_regions'));

    const savedLimited: Cli_CommandsTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_CommandsTest_Config;

    expect(savedLimited).toMatchObject({
      banners: [{
        reject_all_regions: [
          'DE',
          'CA-QC',
        ],
      }],
    });

    const untouched: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      name: 'Renamed',
    });

    expect(untouched).toMatchObject({
      banners: [{
        name: 'Renamed',
        reject_all_regions: [
          'DE',
          'CA-QC',
        ],
      }],
    });

    const outside: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      rejectAllRegions: 'US',
    });

    expect(outside).toBeUndefined();

    expect(process.exitCode).toBe(1);

    process.exitCode = undefined;

    const cleared: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      rejectAllRegions: '',
    });

    expect(cleared).toHaveProperty([
      'banners',
      0,
      'id',
    ], 'main-site');

    expect(cleared).not.toHaveProperty([
      'banners',
      0,
      'reject_all_regions',
    ]);

    const added: Cli_CommandsTest_OptionalConfig = await runBannerAdd({
      config: configPath,
      id: 'eu-only',
      name: 'EU Only',
      entityName: 'Example Organization',
      rejectAll: 'always',
      rejectAllRegions: 'DE',
    });

    expect(added).toHaveProperty([
      'banners',
      1,
      'reject_all_regions',
    ], ['DE']);

    expect(warnSpy).toHaveBeenCalledWith('Banner "eu-only": reject_all_regions is ignored because neither reject_all.first_screen nor reject_all.preferences is "as-required".');

    return;
  });

  it('sets, clears, validates, and warns about honor_gpc_regions through banner add and edit', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-cli-gpc-regions-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');

    await runInit({ output: configPath });

    const warnSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'warn');
    const scoped: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      honorGpc: false,
      honorGpcRegions: 'US-CT, us-co,',
    });

    expect(scoped).toMatchObject({
      banners: [{
        honor_gpc: false,
        honor_gpc_regions: [
          'US-CT',
          'us-co',
        ],
      }],
    });

    expect(warnSpy).toHaveBeenCalledWith('Banner "main-site": honor_gpc is disabled, so Global Privacy Control signals are honored only in honor_gpc_regions (US-CT, us-co). Ignoring them elsewhere may violate CCPA/CPRA and other US state privacy laws.');

    const savedScoped: Cli_CommandsTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_CommandsTest_Config;

    expect(savedScoped).toMatchObject({
      banners: [{
        honor_gpc_regions: [
          'US-CT',
          'us-co',
        ],
      }],
    });

    const untouched: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      name: 'Renamed',
    });

    expect(untouched).toMatchObject({
      banners: [{
        name: 'Renamed',
        honor_gpc: false,
        honor_gpc_regions: [
          'US-CT',
          'us-co',
        ],
      }],
    });

    const invalid: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      honorGpcRegions: 'Connecticut',
    });

    expect(invalid).toBeUndefined();

    expect(process.exitCode).toBe(1);

    process.exitCode = undefined;

    const cleared: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      honorGpcRegions: '',
    });

    expect(cleared).toHaveProperty([
      'banners',
      0,
      'honor_gpc',
    ], false);

    expect(cleared).not.toHaveProperty([
      'banners',
      0,
      'honor_gpc_regions',
    ]);

    warnSpy.mockClear();

    const added: Cli_CommandsTest_OptionalConfig = await runBannerAdd({
      config: configPath,
      id: 'everywhere',
      name: 'Everywhere',
      entityName: 'Example Organization',
      honorGpcRegions: 'US-CT',
    });

    expect(added).toHaveProperty([
      'banners',
      1,
      'honor_gpc_regions',
    ], ['US-CT']);

    expect(added).toHaveProperty([
      'banners',
      1,
      'honor_gpc',
    ], true);

    expect(warnSpy).toHaveBeenCalledWith('Banner "everywhere": honor_gpc_regions is ignored because honor_gpc is true, which honors Global Privacy Control everywhere. Set honor_gpc to false to honor it only in those regions.');

    const addedBlank: Cli_CommandsTest_OptionalConfig = await runBannerAdd({
      config: configPath,
      id: 'no-list',
      name: 'No List',
      entityName: 'Example Organization',
      honorGpc: false,
      honorGpcRegions: ' , ',
    });

    expect(addedBlank).toHaveProperty([
      'banners',
      2,
      'honor_gpc',
    ], false);

    expect(addedBlank).not.toHaveProperty([
      'banners',
      2,
      'honor_gpc_regions',
    ]);

    return;
  });

  it('keeps honor_gpc_regions when banner edit switches presets, with honor_gpc back on and a warning unless --no-honor-gpc is repeated', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-cli-gpc-preset-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');

    await runInit({ output: configPath });

    await runBannerEdit({
      config: configPath,
      id: 'main-site',
      honorGpc: false,
      honorGpcRegions: 'US-CT',
    });

    const warnSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'warn');
    const switched: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      preset: 'balanced',
    });

    expect(switched).toMatchObject({
      banners: [{
        preset: 'balanced',
        honor_gpc: true,
        honor_gpc_regions: ['US-CT'],
      }],
    });

    expect(warnSpy).toHaveBeenCalledWith('Banner "main-site": honor_gpc_regions is ignored because honor_gpc is true, which honors Global Privacy Control everywhere. Set honor_gpc to false to honor it only in those regions.');

    const kept: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      preset: 'permissive',
      honorGpc: false,
    });

    expect(kept).toMatchObject({
      banners: [{
        preset: 'permissive',
        honor_gpc: false,
        honor_gpc_regions: ['US-CT'],
      }],
    });

    return;
  });

  it('sets reject_all placements with --reject-all-first-screen, --reject-all-preferences, and the --reject-all shorthand', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-cli-reject-placement-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');

    await runInit({ output: configPath });

    const warnSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'warn');
    const added: Cli_CommandsTest_OptionalConfig = await runBannerAdd({
      config: configPath,
      id: 'docs-site',
      name: 'Docs Site',
      entityName: 'Example Organization',
      preset: 'balanced',
      rejectAllPreferences: 'never',
    });

    expect(added).toHaveProperty([
      'banners',
      1,
      'reject_all',
    ], {
      first_screen: 'as-required',
      preferences: 'never',
    });

    const shorthand: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'docs-site',
      rejectAll: 'preferences-only',
    });

    expect(shorthand).toHaveProperty([
      'banners',
      1,
      'reject_all',
    ], {
      first_screen: 'never',
      preferences: 'always',
    });

    const oneKey: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'docs-site',
      rejectAllPreferences: 'as-required',
    });

    expect(oneKey).toHaveProperty([
      'banners',
      1,
      'reject_all',
    ], {
      first_screen: 'never',
      preferences: 'as-required',
    });

    const combined: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'docs-site',
      rejectAll: 'always',
      rejectAllFirstScreen: 'never',
      rejectAllPreferences: 'never',
    });

    expect(combined).toHaveProperty([
      'banners',
      1,
      'reject_all',
    ], {
      first_screen: 'never',
      preferences: 'never',
    });

    expect(warnSpy).toHaveBeenCalledWith('Banner "docs-site": reject_all.first_screen and reject_all.preferences are both "never", so visitors never see Reject all. They can still switch each tag off in Preferences.');

    const saved: Cli_CommandsTest_Config = JSON.parse(await readFile(configPath, 'utf8')) as Cli_CommandsTest_Config;

    expect(saved['banners'].map((banner) => banner['reject_all'])).toEqual([
      {
        first_screen: 'always',
        preferences: 'always',
      },
      {
        first_screen: 'never',
        preferences: 'never',
      },
    ]);

    return;
  });

  it('writes the strict preset from runInit when no preset is given', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-init-default-preset-'));

    tempDirs.push(dir);

    const defaultPath: Cli_CommandsTest_String = join(dir, 'default.json');
    const defaultOk: Cli_CommandsTest_Boolean = await runInit({ output: defaultPath });

    expect(defaultOk).toBe(true);

    const defaultRaw: Cli_CommandsTest_String = await readFile(defaultPath, 'utf8');

    expect(defaultRaw).toContain('"preset": "strict"');

    expect(defaultRaw).toContain('"default_mode": "opt-in"');

    expect(JSON.parse(defaultRaw)).toHaveProperty([
      'banners',
      0,
      'reject_all',
    ], {
      first_screen: 'always',
      preferences: 'always',
    });

    return;
  });

  it('supports preset flag and interactive beginner wizard in runInit with compliance warnings', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-init-preset-'));

    tempDirs.push(dir);

    const warnSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'warn');
    const strictPath: Cli_CommandsTest_String = join(dir, 'strict.json');
    const strictOk: Cli_CommandsTest_Boolean = await runInit({
      output: strictPath,
      preset: 'strict',
    });

    expect(strictOk).toBe(true);

    const strictRaw: Cli_CommandsTest_String = await readFile(strictPath, 'utf8');

    expect(strictRaw).toContain('"preset": "strict"');

    expect(strictRaw).toContain('"default_mode": "opt-in"');

    expect(strictRaw).not.toContain('"mask"');

    expect(warnSpy).not.toHaveBeenCalled();

    const interactivePath: Cli_CommandsTest_String = join(dir, 'interactive.json');

    prompts.inject([
      'permissive',
      false,
    ]);

    const interactiveOk: Cli_CommandsTest_Boolean = await runInit({
      output: interactivePath,
      interactive: true,
    });

    expect(interactiveOk).toBe(true);

    const interactiveRaw: Cli_CommandsTest_String = await readFile(interactivePath, 'utf8');

    expect(interactiveRaw).toContain('"preset": "permissive"');

    expect(interactiveRaw).toContain('"opt_out_default_on": true');

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('CIPA'));

    const cancelledPath: Cli_CommandsTest_String = join(dir, 'cancelled.json');

    prompts.inject([new Error('cancelled')]);

    const cancelledOk: Cli_CommandsTest_Boolean = await runInit({
      output: cancelledPath,
      interactive: true,
    });

    expect(cancelledOk).toBe(false);

    await expect(readFile(cancelledPath, 'utf8')).rejects.toThrow();

    const invalidPresetOk: Cli_CommandsTest_Boolean = await runInit({
      output: join(dir, 'invalid-preset.json'),
      preset: ('constructor' as Cli_CommandsTest_Unknown) as Cli_CommandsTest_Preset,
    });

    expect(invalidPresetOk).toBe(false);

    return;
  });

  it('summarizes, lists, and exports consent logs from a local JSON file', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-logs-'));

    tempDirs.push(dir);

    const logPath: Cli_CommandsTest_String = join(dir, 'consents.json');
    const csvPath: Cli_CommandsTest_String = join(dir, 'export.csv');
    const sampleRecords: Cli_CommandsTest_Records = [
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
        reason: 'gpc',
        policy_version: '2026-12-12',
        country: 'DE',
        region: '',
        choices: {
          google_analytics: false,
          microsoft_clarity: false,
        },
      },
    ];

    await writeFile(logPath, JSON.stringify(sampleRecords, null, 2), 'utf8');

    const summary: Cli_CommandsTest_OptionalSummary = await runLogsSummary({ file: logPath });

    expect(summary).toBeDefined();

    if (summary !== undefined) {
      expect(summary['total']).toBe(2);

      expect(summary['gpcOffCount']).toBe(1);
    }

    const listed: Cli_CommandsTest_OptionalRecords = await runLogsList({
      file: logPath,
      country: 'DE',
    });

    expect(listed).toHaveLength(1);

    const csvOut: Cli_CommandsTest_OptionalString = await runLogsExport({
      file: logPath,
      output: csvPath,
    });

    expect(csvOut).toContain('11111111-1111-4111-8111-111111111111');

    const fileCsv: Cli_CommandsTest_String = await readFile(csvPath, 'utf8');

    expect(fileCsv).toContain('22222222-2222-4222-8222-222222222222');

    expect(formatConsentTable([])).toContain('No matching consent records.');

    const longBannerTable: Cli_CommandsTest_String = formatConsentTable([{
      id: 'r-long',
      banner_id: 'super-long-marketing-banner-id',
      consent_id: '11111111-1111-4111-8111-111111111111',
      recorded_at: '2026-12-12T10:00:00.000Z',
      method: 'custom',
      reason: 'not-all-accepted',
      policy_version: '2026-12-12',
      country: 'US',
      region: 'CA',
      choices: {
        google_analytics: true,
        microsoft_clarity: false,
      },
    }]);
    const tableLines: Cli_CommandsTest_StringList = longBannerTable.trim().split('\n');
    const headerLine: Cli_CommandsTest_String = tableLines[1] ?? '';
    const dataLine: Cli_CommandsTest_String = tableLines[3] ?? '';

    expect(headerLine.indexOf('|', 26)).toBe(dataLine.indexOf('|', 26));

    return;
  });

  it('turns log_banner_shown on and off through banner add and edit', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-shown-flag-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');

    await runInit({ output: configPath });

    const added: Cli_CommandsTest_OptionalConfig = await runBannerAdd({
      config: configPath,
      id: 'counted',
      name: 'Counted',
      entityName: 'Example Organization',
      privacyUrl: 'https://example.com/privacy',
      logBannerShown: true,
      logBannerShownPath: true,
    });

    if (added === undefined) {
      throw new Error('banner add failed.');
    }

    expect(added['banners'].map((banner) => [
      banner['id'],
      banner['log_banner_shown'],
      banner['log_banner_shown_path'],
    ])).toEqual([
      [
        'main-site',
        false,
        false,
      ],
      [
        'counted',
        true,
        true,
      ],
    ]);

    const edited: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'counted',
      logBannerShown: false,
      logBannerShownPath: false,
    });

    if (edited === undefined) {
      throw new Error('banner edit failed.');
    }

    expect(edited['banners'].map((banner) => banner['log_banner_shown'])).toEqual([
      false,
      false,
    ]);

    expect(edited['banners'].map((banner) => banner['log_banner_shown_path'])).toEqual([
      false,
      false,
    ]);

    return;
  });

  it('reports banner shown vs chosen vs no choice by week from a local file or a live Worker', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-shown-'));

    tempDirs.push(dir);

    const shownPath: Cli_CommandsTest_String = join(dir, 'shown.json');
    const shownEvent: Cli_CommandsTest_ShownRecord = {
      event: 'banner_shown',
      banner_id: 'main-site',
      consent_id: '11111111-1111-4111-8111-111111111111',
      recorded_at: '2026-12-08T10:00:00.000Z',
      policy_version: '2026-12-12',
      page_path: '/',
      country: 'DE',
      region: '',
    };

    await writeFile(shownPath, JSON.stringify({
      events: [
        shownEvent,
        {
          ...shownEvent,
          consent_id: '22222222-2222-4222-8222-222222222222',
        },
        {
          ...shownEvent,
          banner_id: 'docs-site',
          consent_id: '33333333-3333-4333-8333-333333333333',
        },
      ],
      records: [{
        id: 'r1',
        banner_id: 'main-site',
        consent_id: '11111111-1111-4111-8111-111111111111',
        recorded_at: '2026-12-08T10:00:10.000Z',
        method: 'accept-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'DE',
        region: '',
        choices: { google_analytics: true },
      }],
    }), 'utf8');

    const stdout: Cli_CommandsTest_WarnSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const weeks: Cli_CommandsTest_OptionalWeeks = await runLogsShown({
      file: shownPath,
      bannerId: 'main-site',
    });

    expect(weeks).toEqual([{
      week: '2026-12-07',
      shown: 2,
      chosen: 1,
      no_choice: 1,
      no_choice_pct: 50,
    }]);

    const printed: Cli_CommandsTest_String = stdout.mock.calls.map((call) => String(call[0])).join('');

    expect(printed).toContain('2026-12-07');

    expect(printed).toContain('50%');

    expect(formatBannerShownTable([])).toContain('--log-banner-shown');

    const eventsOnlyPath: Cli_CommandsTest_String = join(dir, 'events-only.json');

    await writeFile(eventsOnlyPath, JSON.stringify({ events: [shownEvent] }), 'utf8');

    const eventsOnly: Cli_CommandsTest_OptionalWeeks = await runLogsShown({ file: eventsOnlyPath });

    expect(eventsOnly).toBeUndefined();

    expect(process.exitCode).toBe(1);

    process.exitCode = undefined;

    const fetchMock: Cli_CommandsTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({
      weeks: [{
        week: '2026-12-14',
        shown: 4,
        chosen: 3,
        no_choice: 1,
        no_choice_pct: 25,
      }],
      events: [],
      total: 4,
    }), { status: 200 }));

    vi.stubGlobal('fetch', fetchMock);

    const liveWeeks: Cli_CommandsTest_OptionalWeeks = await runLogsShown({
      endpoint: 'https://consent.example.com/',
      token: 'live-token',
      bannerId: 'main-site',
      from: '2026-12-01',
    });

    expect(liveWeeks).toEqual([{
      week: '2026-12-14',
      shown: 4,
      chosen: 3,
      no_choice: 1,
      no_choice_pct: 25,
    }]);

    expect(fetchMock).toHaveBeenCalledWith('https://consent.example.com/v1/admin/banner-shown?banner_id=main-site&from=2026-12-01', {
      headers: {
        Authorization: 'Bearer live-token',
      },
    });

    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));

    const failed: Cli_CommandsTest_OptionalWeeks = await runLogsShown({
      endpoint: 'https://consent.example.com',
      token: 'bad',
    });

    expect(failed).toBeUndefined();

    expect(process.exitCode).toBe(1);

    return;
  });

  it('handles error paths and live Worker endpoint fetch cleanly', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-err-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');

    await runInit({ output: configPath });

    const duplicateInit: Cli_CommandsTest_Boolean = await runInit({ output: configPath });

    expect(duplicateInit).toBe(false);

    const missingEdit: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'does-not-exist',
      name: 'Nope',
    });

    expect(missingEdit).toBeUndefined();

    const missingRemove: Cli_CommandsTest_OptionalConfig = await runBannerRemove({
      config: configPath,
      id: 'does-not-exist',
    });

    expect(missingRemove).toBeUndefined();

    const badSnippet: Cli_CommandsTest_OptionalString = await runSnippet({
      bannerId: 'main-site',
      endpoint: 'http://insecure.example.com',
    });

    expect(badSnippet).toBeUndefined();

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      records: [{
        id: 'r-live',
        banner_id: 'main-site',
        consent_id: '33333333-3333-4333-8333-333333333333',
        recorded_at: new Date().toISOString(),
        method: 'reject-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'GB',
        region: '',
        choices: {
          google_analytics: false,
          microsoft_clarity: false,
        },
      }],
    }), { status: 200 })));

    const liveSummary: Cli_CommandsTest_OptionalSummary = await runLogsSummary({
      endpoint: 'https://consent.example.com',
      token: 'live-token',
    });

    expect(liveSummary).toBeDefined();

    if (liveSummary !== undefined) {
      expect(liveSummary['rejectAllCount']).toBe(1);
    }

    const partialAdd: Cli_CommandsTest_OptionalConfig = await runBannerAdd({
      config: configPath,
      id: 'partial-policy',
      name: 'Partial Policy',
      entityName: 'Example Organization',
      embeddedPolicyTitle: 'Only Title',
    });

    expect(partialAdd).toBeUndefined();

    const partialEdit: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'main-site',
      embeddedPolicyBody: 'Body Without Title',
    });

    expect(partialEdit).toBeUndefined();

    return;
  });

  it('uses the recorded workers.dev URL for snippets and logs when settings.base_domain is cleared', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-workers-dev-'));

    tempDirs.push(dir);

    const configPath: Cli_CommandsTest_String = join(dir, 'config.json');
    const fetchMock: Cli_CommandsTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({ records: [] }), { status: 200 }));

    await runInit({ output: configPath });

    const cleared: Cli_CommandsTest_OptionalConfig = await runSettingsEdit({
      config: configPath,
      baseDomain: '',
    });

    expect(cleared).toBeDefined();

    if (cleared !== undefined) {
      expect(cleared['settings']['base_domain']).toBeUndefined();
    }

    expect(JSON.parse(await readFile(configPath, 'utf8'))['settings']).not.toHaveProperty('base_domain');

    const errorSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'error');
    const missingSnippet: Cli_CommandsTest_OptionalString = await runSnippet({
      bannerId: 'main-site',
      config: configPath,
    });

    expect(missingSnippet).toBeUndefined();

    expect(errorSpy).toHaveBeenCalledWith('No Worker URL found. Run "npx cookiegate deploy" first to use your workers.dev URL, pass --endpoint <url>, or set settings.base_domain.');

    process.exitCode = undefined;

    await mkdir(join(dir, '.wrangler', 'cookiegate'), { recursive: true });

    await writeFile(join(dir, '.wrangler', 'cookiegate', 'deployment.json'), '{"url":"https://cookiegate.acme.workers.dev"}\n', 'utf8');

    const snippet: Cli_CommandsTest_OptionalString = await runSnippet({
      bannerId: 'main-site',
      config: configPath,
    });

    expect(snippet).toContain('https://cookiegate.acme.workers.dev/v1/banner.js');

    try {
      vi.stubGlobal('fetch', fetchMock);

      await runLogsSummary({
        config: configPath,
        token: 'flag-admin',
      });

      expect(fetchMock).toHaveBeenLastCalledWith('https://cookiegate.acme.workers.dev/v1/admin/consents', {
        headers: {
          Authorization: 'Bearer flag-admin',
        },
      });
    } finally {
      vi.unstubAllGlobals();
    }

    return;
  });

  it('reads COOKIEGATE_ADMIN_TOKEN for logs from the worker .env before a shell variable', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-admin-token-'));

    tempDirs.push(dir);

    const originalXdg: Cli_CommandsTest_OptionalString = process.env['XDG_CONFIG_HOME'];
    const originalAppData: Cli_CommandsTest_OptionalString = process.env['APPDATA'];
    const originalAdminToken: Cli_CommandsTest_OptionalString = process.env['COOKIEGATE_ADMIN_TOKEN'];
    const originalCwd: Cli_CommandsTest_String = process.cwd();
    const xdgDir: Cli_CommandsTest_String = join(dir, 'xdg');
    const workDir: Cli_CommandsTest_String = join(dir, 'work');
    const workerDir: Cli_CommandsTest_String = join(xdgDir, 'cookiegate', 'client-logs');
    const fetchMock: Cli_CommandsTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({ records: [] }), { status: 200 }));

    await mkdir(workerDir, { recursive: true });

    await mkdir(workDir, { recursive: true });

    try {
      Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
      Reflect.set(process.env, 'APPDATA', xdgDir);
      Reflect.set(process.env, 'COOKIEGATE_ADMIN_TOKEN', 'shell-admin');

      process.chdir(workDir);

      vi.stubGlobal('fetch', fetchMock);

      const configPath: Cli_CommandsTest_String = join(workerDir, 'config.json');

      await runInit({ output: configPath });

      await writeFile(join(workerDir, '.env'), 'COOKIEGATE_ADMIN_TOKEN=worker-admin\n', 'utf8');

      await runLogsSummary({
        config: configPath,
        endpoint: 'https://consent.example.com',
      });

      expect(fetchMock).toHaveBeenLastCalledWith('https://consent.example.com/v1/admin/consents', {
        headers: {
          Authorization: 'Bearer worker-admin',
        },
      });

      await runLogsSummary({
        config: configPath,
        endpoint: 'https://consent.example.com',
        token: 'flag-admin',
      });

      expect(fetchMock).toHaveBeenLastCalledWith('https://consent.example.com/v1/admin/consents', {
        headers: {
          Authorization: 'Bearer flag-admin',
        },
      });
    } finally {
      process.chdir(originalCwd);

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

  it('reads COOKIEGATE_ADMIN_TOKEN for logs without a config folder only from the shell, never a shared .env', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-admin-token-shared-'));

    tempDirs.push(dir);

    const originalXdg: Cli_CommandsTest_OptionalString = process.env['XDG_CONFIG_HOME'];
    const originalAppData: Cli_CommandsTest_OptionalString = process.env['APPDATA'];
    const originalAdminToken: Cli_CommandsTest_OptionalString = process.env['COOKIEGATE_ADMIN_TOKEN'];
    const originalCwd: Cli_CommandsTest_String = process.cwd();
    const xdgDir: Cli_CommandsTest_String = join(dir, 'xdg');
    const workDir: Cli_CommandsTest_String = join(dir, 'work');
    const fetchMock: Cli_CommandsTest_FetchMock = vi.fn(async () => new Response(JSON.stringify({ records: [] }), { status: 200 }));

    await mkdir(join(xdgDir, 'cookiegate'), { recursive: true });

    await mkdir(workDir, { recursive: true });

    try {
      Reflect.set(process.env, 'XDG_CONFIG_HOME', xdgDir);
      Reflect.set(process.env, 'APPDATA', xdgDir);
      Reflect.set(process.env, 'COOKIEGATE_ADMIN_TOKEN', 'shell-admin');

      process.chdir(workDir);

      vi.stubGlobal('fetch', fetchMock);

      await runLogsSummary({ endpoint: 'https://consent.example.com' });

      expect(fetchMock).toHaveBeenLastCalledWith('https://consent.example.com/v1/admin/consents', {
        headers: {
          Authorization: 'Bearer shell-admin',
        },
      });

      await writeFile(join(xdgDir, 'cookiegate', '.env'), 'COOKIEGATE_ADMIN_TOKEN=shared-admin\n', 'utf8');
      await writeFile(join(workDir, '.env'), 'COOKIEGATE_ADMIN_TOKEN=cwd-admin\n', 'utf8');

      await runLogsSummary({ endpoint: 'https://consent.example.com' });

      expect(fetchMock).toHaveBeenLastCalledWith('https://consent.example.com/v1/admin/consents', {
        headers: {
          Authorization: 'Bearer shell-admin',
        },
      });
    } finally {
      process.chdir(originalCwd);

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

  it('loads a legacy config with mask through loadConfigFile and prints the notice once', async () => {
    const dir: Cli_CommandsTest_String = await mkdtemp(join(tmpdir(), 'cookiegate-legacy-mask-'));

    tempDirs.push(dir);

    const legacyPath: Cli_CommandsTest_String = join(dir, 'config.json');
    const base: Cli_CommandsTest_Config = createDefaultConfig();
    const legacyRaw: Cli_CommandsTest_String = `${JSON.stringify({
      settings: base['settings'],
      banners: [{
        ...base['banners'][0],
        mask: true,
      }],
    }, null, 2)}\n`;
    const warnSpy: Cli_CommandsTest_WarnSpy = vi.spyOn(Logger, 'warn');

    await writeFile(legacyPath, legacyRaw, 'utf8');

    const loaded: Cli_CommandsTest_Config = await loadConfigFile(legacyPath);

    expect(Object.hasOwn(loaded['banners'][0] ?? {}, 'mask')).toBe(false);

    expect(warnSpy).toHaveBeenCalledTimes(1);

    expect(warnSpy).toHaveBeenCalledWith('The "mask" setting is no longer used and was ignored. The dimmed backdrop now follows "dismissible". You can remove "mask" from config.json.');

    expect(await readFile(legacyPath, 'utf8')).toBe(legacyRaw);

    return;
  });

  return;
});
