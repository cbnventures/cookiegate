import { z } from 'zod';

import {
  isDateOnlyString,
  isValidUuidV4,
  parseDateBound,
  roundPercentage,
} from './consent-log.js';
import { isValidBannerId } from './schema.js';

import type {
  Lib_BannerShown_Boolean,
  Lib_BannerShown_ComputeBannerShownWeekly_ChosenKeys,
  Lib_BannerShown_ComputeBannerShownWeekly_ConsentRecords,
  Lib_BannerShown_ComputeBannerShownWeekly_Count,
  Lib_BannerShown_ComputeBannerShownWeekly_Returns,
  Lib_BannerShown_ComputeBannerShownWeekly_SeenKeys,
  Lib_BannerShown_ComputeBannerShownWeekly_ShownRecords,
  Lib_BannerShown_ComputeBannerShownWeekly_Sorted,
  Lib_BannerShown_ComputeBannerShownWeekly_Tally,
  Lib_BannerShown_ComputeBannerShownWeekly_Weeks,
  Lib_BannerShown_Date,
  Lib_BannerShown_FilterBannerShownRecords_BoundMs,
  Lib_BannerShown_FilterBannerShownRecords_Filters,
  Lib_BannerShown_FilterBannerShownRecords_Records,
  Lib_BannerShown_FilterBannerShownRecords_Returns,
  Lib_BannerShown_MaxPagePathLength,
  Lib_BannerShown_Number,
  Lib_BannerShown_ParseBannerShownSubmission_Input,
  Lib_BannerShown_ParseBannerShownSubmission_Returns,
  Lib_BannerShown_ResolveIsoWeekStart_Returns,
  Lib_BannerShown_String,
} from '../types/lib/banner-shown.d.ts';

/**
 * Banner Shown - Max Page Path Length.
 *
 * Longest page path accepted on a banner_shown event, so a stored event fits
 * comfortably inside Cloudflare KV key metadata.
 *
 * @since UNRELEASED
 */
const MAX_PAGE_PATH_LENGTH: Lib_BannerShown_MaxPagePathLength = 256;

/**
 * Banner Shown - Is Safe Page Path.
 *
 * Accepts only a bare, percent-encoded URL pathname (printable ASCII, no query
 * string or fragment) so search terms never reach the log and the stored event
 * always fits in KV key metadata.
 *
 * @param {Lib_BannerShown_String} value - Value.
 *
 * @returns {Lib_BannerShown_Boolean}
 *
 * @since UNRELEASED
 */
function isSafePagePath(value: Lib_BannerShown_String): Lib_BannerShown_Boolean {
  if (
    value.length === 0
    || value.length > MAX_PAGE_PATH_LENGTH
    || value.startsWith('/') === false
    || value.startsWith('//') === true
  ) {
    return false;
  }

  for (let i: Lib_BannerShown_Number = 0; i < value.length; i += 1) {
    const ch: Lib_BannerShown_String = value.charAt(i);

    if (
      ch <= ' '
      || ch > '~'
      || ch === '#'
      || ch === '?'
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Banner Shown - Banner Shown Submission Schema.
 *
 * Strictly validates pseudonymous banner_shown events sent by the embedded banner.
 * Extra keys (such as IP, email, or user-agent) are rejected unconditionally.
 *
 * @since UNRELEASED
 */
export const bannerShownSubmissionSchema = z.object({
  event: z.literal('banner_shown'),
  banner_id: z.string().refine(isValidBannerId, {
    message: 'Invalid banner_id.',
  }),
  consent_id: z.string().refine(isValidUuidV4, {
    message: 'consent_id must be a valid UUID v4 string.',
  }),
  recorded_at: z.string().min(1).max(64).optional(),
  policy_version: z.string().min(1).max(64),
  page_path: z.string().refine(isSafePagePath, {
    message: 'page_path must be a URL pathname without a query string or fragment.',
  }).optional(),
}).strict();

/**
 * Banner Shown - Banner Shown Record Schema.
 *
 * Validates stored banner_shown events loaded from local JSON exports or
 * fetched from a live Worker's /v1/admin/banner-shown endpoint.
 *
 * @since UNRELEASED
 */
export const bannerShownRecordSchema = z.object({
  event: z.literal('banner_shown'),
  banner_id: z.string().min(1),
  consent_id: z.string().min(1),
  recorded_at: z.string().min(1),
  policy_version: z.string().min(1),
  page_path: z.string(),
  country: z.string(),
  region: z.string(),
}).strict();

/**
 * Banner Shown - Banner Shown Records Schema.
 *
 * Validates an array of stored banner_shown events before the weekly report
 * counts them, so malformed rows fail loudly instead of skewing the numbers.
 *
 * @since UNRELEASED
 */
export const bannerShownRecordsSchema = z.array(bannerShownRecordSchema);

/**
 * Banner Shown - Banner Shown Weeks Schema.
 *
 * Validates the weekly shown vs chosen vs no-choice report returned by a live
 * Worker's /v1/admin/banner-shown endpoint before the CLI prints it.
 *
 * @since UNRELEASED
 */
export const bannerShownWeeksSchema = z.array(z.object({
  week: z.string().refine(isDateOnlyString, {
    message: 'week must be a YYYY-MM-DD date.',
  }),
  shown: z.number().int().nonnegative(),
  chosen: z.number().int().nonnegative(),
  no_choice: z.number().int().nonnegative(),
  no_choice_pct: z.number().nonnegative(),
}).strict());

/**
 * Banner Shown - Parse Banner Shown Submission.
 *
 * Validates an incoming banner_shown payload against the strict schema so the
 * Worker never stores fields the banner was not meant to send.
 *
 * @param {Lib_BannerShown_ParseBannerShownSubmission_Input} input - Input.
 *
 * @returns {Lib_BannerShown_ParseBannerShownSubmission_Returns}
 *
 * @since UNRELEASED
 */
export function parseBannerShownSubmission(input: Lib_BannerShown_ParseBannerShownSubmission_Input): Lib_BannerShown_ParseBannerShownSubmission_Returns {
  return bannerShownSubmissionSchema.parse(input);
}

/**
 * Banner Shown - Resolve Iso Week Start.
 *
 * Returns the YYYY-MM-DD date of the Monday (UTC) that starts the ISO week
 * containing the timestamp, or undefined when the timestamp is not a date.
 *
 * @param {Lib_BannerShown_String} timestamp - Timestamp.
 *
 * @returns {Lib_BannerShown_ResolveIsoWeekStart_Returns}
 *
 * @since UNRELEASED
 */
export function resolveIsoWeekStart(timestamp: Lib_BannerShown_String): Lib_BannerShown_ResolveIsoWeekStart_Returns {
  const ms: Lib_BannerShown_Number = Date.parse(timestamp);

  if (Number.isNaN(ms) === true) {
    return undefined;
  }

  const date: Lib_BannerShown_Date = new Date(ms);
  const daysSinceMonday: Lib_BannerShown_Number = (date.getUTCDay() + 6) % 7;
  const monday: Lib_BannerShown_Date = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - daysSinceMonday));

  return monday.toISOString().slice(0, 10);
}

/**
 * Banner Shown - Filter Banner Shown Records.
 *
 * Filters banner_shown events by banner and an inclusive date range, using the
 * same YYYY-MM-DD or ISO-8601 bounds as the consent log filters.
 *
 * @param {Lib_BannerShown_FilterBannerShownRecords_Records} records - Records.
 * @param {Lib_BannerShown_FilterBannerShownRecords_Filters} filters - Filters.
 *
 * @returns {Lib_BannerShown_FilterBannerShownRecords_Returns}
 *
 * @since UNRELEASED
 */
export function filterBannerShownRecords(
  records: Lib_BannerShown_FilterBannerShownRecords_Records,
  filters: Lib_BannerShown_FilterBannerShownRecords_Filters,
): Lib_BannerShown_FilterBannerShownRecords_Returns {
  const fromMs: Lib_BannerShown_FilterBannerShownRecords_BoundMs = parseDateBound(filters['from'], false);
  const toMs: Lib_BannerShown_FilterBannerShownRecords_BoundMs = parseDateBound(filters['to'], true);

  return records.filter((record) => {
    if (
      filters['bannerId'] !== undefined
      && filters['bannerId'] !== ''
      && record['banner_id'] !== filters['bannerId']
    ) {
      return false;
    }

    const recordedMs: Lib_BannerShown_Number = Date.parse(record['recorded_at']);

    if (
      fromMs !== undefined
      && (
        Number.isNaN(recordedMs) === true
        || recordedMs < fromMs
      )
    ) {
      return false;
    }

    if (
      toMs !== undefined
      && (
        Number.isNaN(recordedMs) === true
        || recordedMs > toMs
      )
    ) {
      return false;
    }

    return true;
  });
}

/**
 * Banner Shown - Compute Banner Shown Weekly.
 *
 * Counts banner_shown events per ISO week (Monday UTC) and how many led to an
 * explicit choice (Accept all, Reject all, or own choices) with the same banner
 * and consent ID. Region or GPC defaults are not choices; repeats count once.
 *
 * @param {Lib_BannerShown_ComputeBannerShownWeekly_ShownRecords}   shownRecords   - Shown records.
 * @param {Lib_BannerShown_ComputeBannerShownWeekly_ConsentRecords} consentRecords - Consent records.
 *
 * @returns {Lib_BannerShown_ComputeBannerShownWeekly_Returns}
 *
 * @since UNRELEASED
 */
export function computeBannerShownWeekly(
  shownRecords: Lib_BannerShown_ComputeBannerShownWeekly_ShownRecords,
  consentRecords: Lib_BannerShown_ComputeBannerShownWeekly_ConsentRecords,
): Lib_BannerShown_ComputeBannerShownWeekly_Returns {
  const chosenKeys: Lib_BannerShown_ComputeBannerShownWeekly_ChosenKeys = new Set();

  for (const record of consentRecords) {
    if (
      record['method'] === 'accept-all'
      || record['method'] === 'reject-all'
      || record['method'] === 'custom'
    ) {
      chosenKeys.add(`${record['banner_id']}|${record['consent_id']}`);
    }
  }

  const sorted: Lib_BannerShown_ComputeBannerShownWeekly_Sorted = [...shownRecords].sort((left, right) => Date.parse(left['recorded_at']) - Date.parse(right['recorded_at']));
  const seenKeys: Lib_BannerShown_ComputeBannerShownWeekly_SeenKeys = new Set();
  const weeks: Lib_BannerShown_ComputeBannerShownWeekly_Weeks = new Map();

  for (const record of sorted) {
    const week: Lib_BannerShown_ResolveIsoWeekStart_Returns = resolveIsoWeekStart(record['recorded_at']);
    const key: Lib_BannerShown_String = `${record['banner_id']}|${record['consent_id']}`;

    if (week === undefined || seenKeys.has(key) === true) {
      continue;
    }

    seenKeys.add(key);

    const tally: Lib_BannerShown_ComputeBannerShownWeekly_Tally = weeks.get(week) ?? {
      shown: 0,
      chosen: 0,
    };

    weeks.set(week, {
      shown: tally['shown'] + 1,
      chosen: (chosenKeys.has(key) === true) ? tally['chosen'] + 1 : tally['chosen'],
    });
  }

  return [...weeks.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map((entry) => {
      const tally: Lib_BannerShown_ComputeBannerShownWeekly_Tally = entry[1];
      const noChoice: Lib_BannerShown_ComputeBannerShownWeekly_Count = tally['shown'] - tally['chosen'];

      return {
        week: entry[0],
        shown: tally['shown'],
        chosen: tally['chosen'],
        no_choice: noChoice,
        no_choice_pct: roundPercentage(noChoice, tally['shown']),
      };
    });
}
