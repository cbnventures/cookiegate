import {
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  formatConsentTable,
  runBannerAdd,
  runBannerEdit,
  runBannerList,
  runBannerRemove,
  runInit,
  runLogsExport,
  runLogsList,
  runLogsSummary,
  runSettingsEdit,
  runSettingsShow,
  runSnippet,
  runValidate,
} from './commands.js';

import type {
  Cli_CommandsTest_Boolean,
  Cli_CommandsTest_OptionalBanner,
  Cli_CommandsTest_OptionalBanners,
  Cli_CommandsTest_OptionalConfig,
  Cli_CommandsTest_OptionalRecords,
  Cli_CommandsTest_OptionalString,
  Cli_CommandsTest_OptionalSummary,
  Cli_CommandsTest_Records,
  Cli_CommandsTest_String,
  Cli_CommandsTest_StringList,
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
      mask: true,
      dismissible: false,
      showLocation: true,
      rejectAll: 'as-required',
      embeddedPolicyUpdated: '2026-12-10',
      embeddedPolicyTitle: 'Docs Privacy',
      embeddedPolicyBody: 'We store only anonymous consent records.',
      policyVersion: '2026-12-12',
      origin: ['https://docs.example.com'],
      design: 'frosted-glass',
      position: 'bottom-left',
    });

    expect(added).toBeDefined();

    if (added !== undefined) {
      expect(added['banners']).toHaveLength(2);
    }

    const listed: Cli_CommandsTest_OptionalBanners = await runBannerList({ config: configPath });

    expect(listed).toHaveLength(2);

    const edited: Cli_CommandsTest_OptionalConfig = await runBannerEdit({
      config: configPath,
      id: 'docs-site',
      design: 'minimal-bar',
      optOutDefaultOn: true,
      honorGpc: false,
      tags: 'google_analytics, linkedin_insight',
      addOrigin: ['http://localhost:3000'],
    });

    expect(edited).toBeDefined();

    if (edited !== undefined) {
      const updatedDocs: Cli_CommandsTest_OptionalBanner = edited['banners'].find((banner) => banner['id'] === 'docs-site');

      expect(updatedDocs).toBeDefined();

      if (updatedDocs !== undefined) {
        expect(updatedDocs['design']).toBe('minimal-bar');

        expect(updatedDocs['opt_out_default_on']).toBe(true);

        expect(updatedDocs['honor_gpc']).toBe(false);

        expect(updatedDocs).toMatchObject({
          mask: true,
          dismissible: false,
          show_location: true,
          reject_all: 'as-required',
          embedded_privacy_policy: { last_updated: '2026-12-10' },
        });

        expect(updatedDocs['tags'].map((tag) => tag['key'])).toEqual([
          'google_analytics',
          'linkedin_insight',
        ]);
      }
    }

    const shownSettings: Cli_CommandsTest_OptionalConfig = await runSettingsShow({ config: configPath });

    expect(shownSettings).toBeDefined();

    const editedSettings: Cli_CommandsTest_OptionalConfig = await runSettingsEdit({
      config: configPath,
      workerName: 'cookiegate-edge',
      baseDomain: 'privacy.example.com',
      logRetentionDays: 730,
      maxRecords: 10000,
    });

    expect(editedSettings).toBeDefined();

    if (editedSettings !== undefined) {
      expect(editedSettings['settings']['worker_name']).toBe('cookiegate-edge');

      expect(editedSettings['settings']['base_domain']).toBe('privacy.example.com');

      expect(editedSettings['settings']['log_retention_days']).toBe(730);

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

  return;
});
