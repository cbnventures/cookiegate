import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  computeConsentSummary,
  exportConsentRecordsCsv,
  filterConsentRecords,
  formatHowLabel,
  formatWhereLabel,
  parseConsentSubmission,
  pruneConsentRecords,
  resolveRecordedAt,
} from './consent-log.js';

import type {
  Lib_ConsentLogTest_Csv,
  Lib_ConsentLogTest_Iso,
  Lib_ConsentLogTest_Now,
  Lib_ConsentLogTest_Record,
  Lib_ConsentLogTest_Records,
  Lib_ConsentLogTest_Submission,
  Lib_ConsentLogTest_Summary,
} from '../types/lib/consent-log.test.d.ts';

describe('CookieGate consent-log utilities', () => {
  const sampleNow: Lib_ConsentLogTest_Now = new Date('2026-12-12T12:00:00.000Z');
  const uuid1: Lib_ConsentLogTest_Iso = '11111111-1111-4111-8111-111111111111';
  const uuid2: Lib_ConsentLogTest_Iso = '22222222-2222-4222-8222-222222222222';
  const uuid3: Lib_ConsentLogTest_Iso = '33333333-3333-4333-8333-333333333333';
  const uuid4: Lib_ConsentLogTest_Iso = '44444444-4444-4444-8444-444444444444';
  const uuid5: Lib_ConsentLogTest_Iso = '55555555-5555-4555-8555-555555555555';

  it('validates strict consent submissions and rejects PII or unknown tag keys', () => {
    const parsed: Lib_ConsentLogTest_Submission = parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      recorded_at: '2026-12-12T11:30:00.000Z',
      method: 'custom',
      reason: 'not-all-accepted',
      policy_version: '2026-12-12',
      choices: {
        google_analytics: true,
        microsoft_clarity: null,
      },
    }, [
      'google_analytics',
      'microsoft_clarity',
    ]);

    expect(parsed['method']).toBe('custom');

    expect(() => parseConsentSubmission({
      ...parsed,
      method: 'accept-all',
      reason: '',
      choices: { google_analytics: false },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      ...parsed,
      method: 'accept-all',
      reason: '',
      choices: { google_analytics: true },
    }, [
      'google_analytics',
      'microsoft_clarity',
    ])).toThrow();

    expect(parsed['choices']['microsoft_clarity']).toBeNull();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'accept-all',
      reason: '',
      policy_version: '2026-12-12',
      choices: { google_analytics: true },
      ip: '192.0.2.1',
    })).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: 'not-a-uuid',
      method: 'accept-all',
      reason: '',
      policy_version: '2026-12-12',
      choices: { google_analytics: true },
    })).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'custom',
      reason: '',
      policy_version: '2026-12-12',
      choices: { unknown_tracker: true },
    }, ['google_analytics'])).toThrow('Unknown consent choice tag');

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'default',
      reason: '',
      policy_version: '2026-12-12',
      choices: { google_analytics: false },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'default',
      reason: 'gpc',
      policy_version: '2026-12-12',
      choices: { google_analytics: true },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'default',
      reason: 'region',
      policy_version: '2026-12-12',
      choices: { google_analytics: false },
    }, [
      'google_analytics',
      'microsoft_clarity',
    ])).toThrow('every configured tag');

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'reject-all',
      reason: 'gpc',
      policy_version: '2026-12-12',
      choices: { google_analytics: false },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'reject-all',
      reason: '',
      policy_version: '2026-12-12',
      choices: { google_analytics: true },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'accept-all',
      reason: 'not-all-accepted',
      policy_version: '2026-12-12',
      choices: { google_analytics: true },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'accept-all',
      reason: 'gpc',
      policy_version: '2026-12-12',
      choices: { google_analytics: true },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'custom',
      reason: 'region',
      policy_version: '2026-12-12',
      choices: { google_analytics: false },
    }, ['google_analytics'])).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'custom',
      reason: '',
      policy_version: '2026-12-12',
      choices: { constructor: true },
    })).toThrow();

    expect(() => parseConsentSubmission({
      banner_id: 'main-site',
      consent_id: uuid1,
      method: 'custom',
      reason: '',
      policy_version: '2026-12-12',
      choices: { prototype: false },
    })).toThrow();

    return;
  });

  it('resolves recorded_at within +/-24h or falls back to server UTC', () => {
    const within: Lib_ConsentLogTest_Iso = resolveRecordedAt('2026-12-12T10:00:00.000Z', sampleNow);
    const tooOld: Lib_ConsentLogTest_Iso = resolveRecordedAt('2026-12-10T00:00:00.000Z', sampleNow);
    const missing: Lib_ConsentLogTest_Iso = resolveRecordedAt(undefined, sampleNow);

    expect(within).toBe('2026-12-12T10:00:00.000Z');

    expect(tooOld).toBe('2026-12-12T12:00:00.000Z');

    expect(missing).toBe('2026-12-12T12:00:00.000Z');

    return;
  });

  it('computes 30-day Back Office summary stats including region vs GPC breakdown', () => {
    const records: Lib_ConsentLogTest_Records = [
      {
        id: 'r1',
        banner_id: 'main-site',
        consent_id: uuid1,
        recorded_at: '2026-12-11T10:00:00.000Z',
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
        consent_id: uuid2,
        recorded_at: '2026-12-10T10:00:00.000Z',
        method: 'reject-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'DE',
        region: '',
        choices: {
          google_analytics: false,
          microsoft_clarity: false,
        },
      },
      {
        id: 'r3',
        banner_id: 'main-site',
        consent_id: uuid3,
        recorded_at: '2026-12-09T10:00:00.000Z',
        method: 'default',
        reason: 'region',
        policy_version: '2026-12-12',
        country: 'FR',
        region: '',
        choices: {
          google_analytics: false,
          microsoft_clarity: false,
        },
      },
      {
        id: 'r4',
        banner_id: 'main-site',
        consent_id: uuid4,
        recorded_at: '2026-12-08T10:00:00.000Z',
        method: 'default',
        reason: 'gpc',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: {
          google_analytics: false,
          microsoft_clarity: false,
        },
      },
      {
        id: 'r5',
        banner_id: 'main-site',
        consent_id: uuid5,
        recorded_at: '2026-12-07T10:00:00.000Z',
        method: 'custom',
        reason: 'not-all-accepted',
        policy_version: '2026-12-12',
        country: 'GB',
        region: '',
        choices: {
          google_analytics: true,
          microsoft_clarity: false,
        },
      },
      {
        id: 'invalid-acceptance',
        banner_id: 'main-site',
        consent_id: uuid1,
        recorded_at: '2026-12-11T10:00:00.000Z',
        method: 'accept-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: { google_analytics: false },
      },
      {
        id: 'invalid-reject',
        banner_id: 'main-site',
        consent_id: uuid2,
        recorded_at: '2026-12-11T10:00:00.000Z',
        method: 'reject-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: { google_analytics: true },
      },
      {
        id: 'invalid-default-true',
        banner_id: 'main-site',
        consent_id: uuid3,
        recorded_at: '2026-12-11T10:00:00.000Z',
        method: 'default',
        reason: 'gpc',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: { google_analytics: true },
      },
      {
        id: 'invalid-default-untyped',
        banner_id: 'main-site',
        consent_id: uuid4,
        recorded_at: '2026-12-11T10:00:00.000Z',
        method: 'default',
        reason: '',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: { google_analytics: false },
      },
      {
        id: 'r6-old',
        banner_id: 'main-site',
        consent_id: uuid1,
        recorded_at: '2026-10-01T10:00:00.000Z',
        method: 'accept-all',
        reason: '',
        policy_version: '2026-10-01',
        country: 'US',
        region: 'CA',
        choices: {
          google_analytics: true,
          microsoft_clarity: true,
        },
      },
    ];
    const summary: Lib_ConsentLogTest_Summary = computeConsentSummary(records, sampleNow, 30);

    expect(summary['total']).toBe(5);

    expect(summary['acceptAllCount']).toBe(1);

    expect(summary['acceptAllPct']).toBe(20);

    expect(summary['rejectAllCount']).toBe(1);

    expect(summary['regionOffCount']).toBe(1);

    expect(summary['gpcOffCount']).toBe(1);

    expect(summary['everythingOffCount']).toBe(3);

    expect(summary['everythingOffPct']).toBe(60);

    expect(summary['customCount']).toBe(1);

    expect(summary['customPct']).toBe(20);

    return;
  });

  it('filters records by banner, date, method, reason, tag state, country, and consent_id prefix', () => {
    const records: Lib_ConsentLogTest_Records = [
      {
        id: 'r1',
        banner_id: 'docs',
        consent_id: uuid1,
        recorded_at: '2026-12-11T10:00:00.000Z',
        method: 'custom',
        reason: 'new-choice-added',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: {
          google_analytics: true,
          microsoft_clarity: false,
        },
      },
      {
        id: 'r2',
        banner_id: 'main',
        consent_id: uuid2,
        recorded_at: '2026-12-01T10:00:00.000Z',
        method: 'reject-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'DE',
        region: '',
        choices: {
          google_analytics: false,
          microsoft_clarity: false,
        },
      },
    ];

    expect(filterConsentRecords(records, { bannerId: 'docs' })).toHaveLength(1);

    expect(filterConsentRecords(records, {
      from: '2026-12-10',
      to: '2026-12-12',
    })).toHaveLength(1);

    expect(filterConsentRecords(records, {
      tag: 'google_analytics',
      state: 'on',
    })).toHaveLength(1);

    expect(filterConsentRecords(records, {
      country: 'us',
      consentIdPrefix: '11111111',
    })).toHaveLength(1);

    expect(filterConsentRecords(records, {
      method: 'reject-all',
      country: 'DE',
    })).toHaveLength(1);

    return;
  });

  it('prunes expired records and trims superseded rows first while preserving each browser latest record', () => {
    const records: Lib_ConsentLogTest_Records = [
      {
        id: 'b1-old',
        banner_id: 'main',
        consent_id: uuid1,
        recorded_at: '2026-12-01T10:00:00.000Z',
        method: 'default',
        reason: 'region',
        policy_version: '2026-12-01',
        country: 'DE',
        region: '',
        choices: { google_analytics: false },
      },
      {
        id: 'b1-latest',
        banner_id: 'main',
        consent_id: uuid1,
        recorded_at: '2026-12-10T10:00:00.000Z',
        method: 'accept-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'DE',
        region: '',
        choices: { google_analytics: true },
      },
      {
        id: 'b2-only',
        banner_id: 'main',
        consent_id: uuid2,
        recorded_at: '2026-11-15T10:00:00.000Z',
        method: 'reject-all',
        reason: '',
        policy_version: '2026-12-12',
        country: 'US',
        region: 'CA',
        choices: { google_analytics: false },
      },
      {
        id: 'expired',
        banner_id: 'main',
        consent_id: uuid3,
        recorded_at: '2020-01-01T00:00:00.000Z',
        method: 'reject-all',
        reason: '',
        policy_version: '2020-01-01',
        country: 'US',
        region: '',
        choices: { google_analytics: false },
      },
    ];
    const pruned: Lib_ConsentLogTest_Records = pruneConsentRecords(records, {
      maxRecords: 2,
      retentionDays: 1095,
      now: sampleNow,
    });

    expect(pruned.map((record) => record['id'])).toEqual([
      'b1-latest',
      'b2-only',
    ]);

    return;
  });

  it('formats labels and exports formula-safe CSV', () => {
    expect(formatHowLabel('default', 'gpc')).toBe('Default (GPC)');

    expect(formatHowLabel('default', 'region')).toBe('Default (region)');

    expect(formatHowLabel('custom', 'new-choice-added')).toBe('Own choices (new choice)');

    expect(formatWhereLabel('US', 'CA')).toBe('US-CA');

    expect(formatWhereLabel('DE', '')).toBe('DE');

    expect(formatWhereLabel('', '')).toBe('Not recorded');

    const record: Lib_ConsentLogTest_Record = {
      id: 'r1',
      banner_id: '=cmd',
      consent_id: uuid1,
      recorded_at: '2026-12-12T10:00:00.000Z',
      method: 'custom',
      reason: 'not-all-accepted',
      policy_version: '+1.0',
      country: 'US',
      region: 'CA',
      choices: {
        google_analytics: true,
        microsoft_clarity: null,
      },
    };
    const csv: Lib_ConsentLogTest_Csv = exportConsentRecordsCsv([record], [
      'google_analytics',
      'microsoft_clarity',
    ]);

    expect(csv).toContain('recorded_at,banner_id,consent_id,method,reason,google_analytics,microsoft_clarity,policy_version,country,region');

    expect(csv).toContain('\'=cmd');

    expect(csv).toContain('\'+1.0');

    expect(csv).toContain(',true,,');

    const spacedRecord: Lib_ConsentLogTest_Record = {
      ...record,
      banner_id: '  =HYPERLINK("https://evil.example")',
      policy_version: '\n+1+1',
    };
    const spacedCsv: Lib_ConsentLogTest_Csv = exportConsentRecordsCsv([spacedRecord], ['google_analytics']);

    expect(spacedCsv).toContain('\'  =HYPERLINK');

    expect(spacedCsv).toContain([
      '\'',
      '+1+1',
    ].join('\n'));

    return;
  });

  return;
});
