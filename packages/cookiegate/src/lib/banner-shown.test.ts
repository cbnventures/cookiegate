import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  bannerShownWeeksSchema,
  computeBannerShownWeekly,
  filterBannerShownRecords,
  parseBannerShownSubmission,
  resolveIsoWeekStart,
} from './banner-shown.js';

import type {
  Lib_BannerShownTest_ConsentRecord,
  Lib_BannerShownTest_Method,
  Lib_BannerShownTest_Reason,
  Lib_BannerShownTest_ShownRecord,
  Lib_BannerShownTest_ShownRecords,
  Lib_BannerShownTest_String,
  Lib_BannerShownTest_Submission,
  Lib_BannerShownTest_Week,
  Lib_BannerShownTest_Weeks,
} from '../types/lib/banner-shown.test.d.ts';

describe('CookieGate banner-shown utilities', () => {
  const uuid1: Lib_BannerShownTest_String = '11111111-1111-4111-8111-111111111111';
  const uuid2: Lib_BannerShownTest_String = '22222222-2222-4222-8222-222222222222';
  const uuid3: Lib_BannerShownTest_String = '33333333-3333-4333-8333-333333333333';
  const uuid4: Lib_BannerShownTest_String = '44444444-4444-4444-8444-444444444444';

  /**
   * Banner Shown - Shown.
   *
   * Builds a stored banner_shown event so each test states only the fields it
   * cares about.
   *
   * @param {Lib_BannerShownTest_String} consentId  - Consent id.
   * @param {Lib_BannerShownTest_String} recordedAt - Recorded at.
   * @param {Lib_BannerShownTest_String} [bannerId] - Banner id.
   *
   * @returns {Lib_BannerShownTest_ShownRecord}
   *
   * @since UNRELEASED
   */
  function shown(consentId: Lib_BannerShownTest_String, recordedAt: Lib_BannerShownTest_String, bannerId: Lib_BannerShownTest_String = 'main-site'): Lib_BannerShownTest_ShownRecord {
    return {
      event: 'banner_shown',
      banner_id: bannerId,
      consent_id: consentId,
      recorded_at: recordedAt,
      policy_version: '2026-12-12',
      page_path: '/',
      country: 'DE',
      region: '',
    };
  }

  /**
   * Banner Shown - Choice.
   *
   * Builds a stored consent record so each test states only the method, reason,
   * and banner that matter for matching.
   *
   * @param {Lib_BannerShownTest_String} consentId  - Consent id.
   * @param {Lib_BannerShownTest_Method} method     - Method.
   * @param {Lib_BannerShownTest_Reason} reason     - Reason.
   * @param {Lib_BannerShownTest_String} [bannerId] - Banner id.
   *
   * @returns {Lib_BannerShownTest_ConsentRecord}
   *
   * @since UNRELEASED
   */
  function choice(
    consentId: Lib_BannerShownTest_String,
    method: Lib_BannerShownTest_Method,
    reason: Lib_BannerShownTest_Reason = '',
    bannerId: Lib_BannerShownTest_String = 'main-site',
  ): Lib_BannerShownTest_ConsentRecord {
    return {
      id: `rec-${consentId}-${method}`,
      banner_id: bannerId,
      consent_id: consentId,
      recorded_at: '2026-12-09T10:00:00.000Z',
      method,
      reason,
      policy_version: '2026-12-12',
      country: 'DE',
      region: '',
      choices: {},
    };
  }

  it('accepts a banner_shown payload with no page path, for banners that send none', () => {
    const parsed: Lib_BannerShownTest_Submission = parseBannerShownSubmission({
      event: 'banner_shown',
      banner_id: 'main-site',
      consent_id: uuid1,
      policy_version: '2026-12-12',
    });

    expect(parsed['page_path']).toBeUndefined();

    return;
  });

  it('accepts a strict pseudonymous banner_shown payload', () => {
    const parsed: Lib_BannerShownTest_Submission = parseBannerShownSubmission({
      event: 'banner_shown',
      banner_id: 'main-site',
      consent_id: uuid1,
      recorded_at: '2026-12-12T11:30:00.000Z',
      policy_version: '2026-12-12',
      page_path: '/pricing/',
    });

    expect(parsed['page_path']).toBe('/pricing/');

    expect(parsed['event']).toBe('banner_shown');

    return;
  });

  it('rejects extra keys, bad IDs, wrong event names, and unsafe page paths', () => {
    const base: Lib_BannerShownTest_Submission = {
      event: 'banner_shown',
      banner_id: 'main-site',
      consent_id: uuid1,
      policy_version: '2026-12-12',
      page_path: '/',
    };

    expect(() => parseBannerShownSubmission({
      ...base,
      email: 'someone@example.com',
    })).toThrow();

    expect(() => parseBannerShownSubmission({
      ...base,
      consent_id: 'not-a-uuid',
    })).toThrow();

    expect(() => parseBannerShownSubmission({
      ...base,
      event: 'consent',
    })).toThrow();

    expect(() => parseBannerShownSubmission({
      ...base,
      banner_id: 'Bad Banner',
    })).toThrow();

    for (const pagePath of [
      'pricing',
      '/search?q=me@example.com',
      '/page#top',
      '/with space',
      `/${'a'.repeat(256)}`,
      '//evil.example/path',
      `/${'é'.repeat(200)}`,
      '/\u202Ebidi',
    ]) {
      expect(() => parseBannerShownSubmission({
        ...base,
        page_path: pagePath,
      })).toThrow();
    }

    expect(parseBannerShownSubmission({
      ...base,
      page_path: `/${'a'.repeat(255)}`,
    })['page_path']).toHaveLength(256);

    return;
  });

  it('accepts only YYYY-MM-DD week labels in a weekly report', () => {
    const week: Lib_BannerShownTest_Week = {
      week: '2026-12-14',
      shown: 1,
      chosen: 0,
      no_choice: 1,
      no_choice_pct: 100,
    };

    expect(bannerShownWeeksSchema.parse([week])).toEqual([week]);

    expect(() => bannerShownWeeksSchema.parse([{
      ...week,
      week: '\u001b[31m2026-12-14',
    }])).toThrow();

    return;
  });

  it('resolves the Monday (UTC) that starts each ISO week', () => {
    expect(resolveIsoWeekStart('2026-12-07T00:00:00.000Z')).toBe('2026-12-07');

    expect(resolveIsoWeekStart('2026-12-13T23:59:59.999Z')).toBe('2026-12-07');

    expect(resolveIsoWeekStart('2026-12-14T00:00:00.000Z')).toBe('2026-12-14');

    expect(resolveIsoWeekStart('2027-01-01T12:00:00.000Z')).toBe('2026-12-28');

    expect(resolveIsoWeekStart('not a date')).toBeUndefined();

    return;
  });

  it('counts shown, chosen, and no-choice by week, ignoring automatic defaults', () => {
    const weeks: Lib_BannerShownTest_Weeks = computeBannerShownWeekly([
      shown(uuid1, '2026-12-08T10:00:00.000Z'),
      shown(uuid2, '2026-12-09T10:00:00.000Z'),
      shown(uuid3, '2026-12-10T10:00:00.000Z'),
      shown(uuid4, '2026-12-15T10:00:00.000Z'),
    ], [
      choice(uuid1, 'accept-all'),
      choice(uuid2, 'default', 'region'),
      choice(uuid2, 'reject-all'),
      choice(uuid3, 'default', 'region'),
      choice(uuid4, 'custom', 'not-all-accepted'),
    ]);

    expect(weeks).toEqual([
      {
        week: '2026-12-07',
        shown: 3,
        chosen: 2,
        no_choice: 1,
        no_choice_pct: 33.3,
      },
      {
        week: '2026-12-14',
        shown: 1,
        chosen: 1,
        no_choice: 0,
        no_choice_pct: 0,
      },
    ]);

    return;
  });

  it('matches choices by banner and counts a repeated show of the same page view once', () => {
    const weeks: Lib_BannerShownTest_Weeks = computeBannerShownWeekly([
      shown(uuid1, '2026-12-08T10:00:00.000Z'),
      shown(uuid1, '2026-12-08T10:00:05.000Z'),
      shown(uuid2, '2026-12-08T10:00:00.000Z', 'docs-site'),
      shown(uuid3, 'garbage'),
    ], [
      choice(uuid2, 'accept-all', '', 'main-site'),
      choice(uuid1, 'reject-all', '', 'docs-site'),
    ]);

    expect(weeks).toEqual([{
      week: '2026-12-07',
      shown: 2,
      chosen: 0,
      no_choice: 2,
      no_choice_pct: 100,
    }]);

    return;
  });

  it('filters shown records by banner and date range', () => {
    const records: Lib_BannerShownTest_ShownRecords = [
      shown(uuid1, '2026-12-08T10:00:00.000Z'),
      shown(uuid2, '2026-12-10T10:00:00.000Z', 'docs-site'),
      shown(uuid3, '2026-12-12T10:00:00.000Z'),
    ];

    expect(filterBannerShownRecords(records, { bannerId: 'main-site' }).map((record) => record['consent_id'])).toEqual([
      uuid1,
      uuid3,
    ]);

    expect(filterBannerShownRecords(records, {
      from: '2026-12-09',
      to: '2026-12-11',
    }).map((record) => record['consent_id'])).toEqual([uuid2]);

    expect(filterBannerShownRecords(records, {})).toHaveLength(3);

    return;
  });

  return;
});
