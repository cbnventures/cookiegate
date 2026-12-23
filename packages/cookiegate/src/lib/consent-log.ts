import { z } from 'zod';

import { isValidBannerId, isValidTagKey } from './schema.js';

import type {
  Lib_ConsentLog_Boolean,
  Lib_ConsentLog_ComputeConsentSummary_Count,
  Lib_ConsentLog_ComputeConsentSummary_CutoffMs,
  Lib_ConsentLog_ComputeConsentSummary_Now,
  Lib_ConsentLog_ComputeConsentSummary_Records,
  Lib_ConsentLog_ComputeConsentSummary_Returns,
  Lib_ConsentLog_ComputeConsentSummary_WindowDays,
  Lib_ConsentLog_ExportConsentRecordsCsv_ChoiceValue,
  Lib_ConsentLog_ExportConsentRecordsCsv_Header,
  Lib_ConsentLog_ExportConsentRecordsCsv_Lines,
  Lib_ConsentLog_ExportConsentRecordsCsv_Records,
  Lib_ConsentLog_ExportConsentRecordsCsv_Returns,
  Lib_ConsentLog_ExportConsentRecordsCsv_Row,
  Lib_ConsentLog_ExportConsentRecordsCsv_TagKeys,
  Lib_ConsentLog_ExportConsentRecordsCsv_Value,
  Lib_ConsentLog_FilterConsentRecords_BoundMs,
  Lib_ConsentLog_FilterConsentRecords_Filters,
  Lib_ConsentLog_FilterConsentRecords_QueryString,
  Lib_ConsentLog_FilterConsentRecords_Records,
  Lib_ConsentLog_FilterConsentRecords_Returns,
  Lib_ConsentLog_FormatHowLabel_Base,
  Lib_ConsentLog_FormatHowLabel_Method,
  Lib_ConsentLog_FormatHowLabel_Reason,
  Lib_ConsentLog_FormatHowLabel_Returns,
  Lib_ConsentLog_FormatHowLabel_Suffix,
  Lib_ConsentLog_FormatWhereLabel_Country,
  Lib_ConsentLog_FormatWhereLabel_Region,
  Lib_ConsentLog_FormatWhereLabel_Returns,
  Lib_ConsentLog_FormatWhereLabel_Trimmed,
  Lib_ConsentLog_MaxClockSkewMs,
  Lib_ConsentLog_MsPerDay,
  Lib_ConsentLog_Number,
  Lib_ConsentLog_OptionalString,
  Lib_ConsentLog_ParseConsentSubmission_AllowedKeys,
  Lib_ConsentLog_ParseConsentSubmission_Input,
  Lib_ConsentLog_ParseConsentSubmission_KeySet,
  Lib_ConsentLog_ParseConsentSubmission_Parsed,
  Lib_ConsentLog_ParseConsentSubmission_Returns,
  Lib_ConsentLog_PruneConsentRecords_Bucket,
  Lib_ConsentLog_PruneConsentRecords_CutoffMs,
  Lib_ConsentLog_PruneConsentRecords_Options,
  Lib_ConsentLog_PruneConsentRecords_Records,
  Lib_ConsentLog_PruneConsentRecords_Returns,
  Lib_ConsentLog_PruneConsentRecords_SeenConsentIds,
  Lib_ConsentLog_PruneConsentRecords_Sorted,
  Lib_ConsentLog_ResolveRecordedAt_Now,
  Lib_ConsentLog_ResolveRecordedAt_RecordedAt,
  Lib_ConsentLog_ResolveRecordedAt_Returns,
  Lib_ConsentLog_ResolveRecordedAt_Timestamp,
  Lib_ConsentLog_String,
} from '../types/lib/consent-log.d.ts';

/**
 * Consent Log - Ms Per Day.
 *
 * Constant multiplier converting retention day counts into milliseconds.
 * Shared across rolling summary windows and retention pruning checks.
 *
 * @since 1.0.0
 */
const MS_PER_DAY: Lib_ConsentLog_MsPerDay = 86_400_000;

/**
 * Consent Log - Max Clock Skew Ms.
 *
 * Maximum allowed drift between a browser-supplied recorded_at timestamp and
 * server UTC time before falling back to server UTC time.
 *
 * @since 1.0.0
 */
const maxClockSkewMs: Lib_ConsentLog_MaxClockSkewMs = 24 * 60 * 60 * 1000;

/**
 * Consent Log - Is Hex Char.
 *
 * Checks whether a single character is a hexadecimal digit (0-9, a-f, A-F).
 * Used to validate UUID v4 strings without regex literals.
 *
 * @param {Lib_ConsentLog_String} ch - Ch.
 *
 * @returns {Lib_ConsentLog_Boolean}
 *
 * @since 1.0.0
 */
function isHexChar(ch: Lib_ConsentLog_String): Lib_ConsentLog_Boolean {
  const isDigit: Lib_ConsentLog_Boolean = ch >= '0' && ch <= '9';
  const isLower: Lib_ConsentLog_Boolean = ch >= 'a' && ch <= 'f';
  const isUpper: Lib_ConsentLog_Boolean = ch >= 'A' && ch <= 'F';

  return (
    isDigit
    || isLower
    || isUpper
  );
}

/**
 * Consent Log - Is Valid Uuid V4.
 *
 * Verifies that a consent_id follows canonical UUID v4 formatting.
 * Rejects malformed identifiers before they enter KV or CSV exports.
 *
 * @param {Lib_ConsentLog_String} value - Value.
 *
 * @returns {Lib_ConsentLog_Boolean}
 *
 * @since 1.0.0
 */
export function isValidUuidV4(value: Lib_ConsentLog_String): Lib_ConsentLog_Boolean {
  if (value.length !== 36) {
    return false;
  }

  for (let i: Lib_ConsentLog_Number = 0; i < 36; i += 1) {
    const ch: Lib_ConsentLog_String = value.charAt(i);

    if (
      i === 8
      || i === 13
      || i === 18
      || i === 23
    ) {
      if (ch !== '-') {
        return false;
      }

      continue;
    }

    if (i === 14 && ch !== '4') {
      return false;
    }

    if (i === 19) {
      const lower: Lib_ConsentLog_String = ch.toLowerCase();

      if (
        lower !== '8'
        && lower !== '9'
        && lower !== 'a'
        && lower !== 'b'
      ) {
        return false;
      }

      continue;
    }

    if (isHexChar(ch) === false) {
      return false;
    }
  }

  return true;
}

/**
 * Consent Log - Is Date Only String.
 *
 * Checks whether a date filter string uses YYYY-MM-DD calendar format.
 * Date-only filters expand to full UTC day boundaries during comparisons.
 *
 * @param {Lib_ConsentLog_String} value - Value.
 *
 * @returns {Lib_ConsentLog_Boolean}
 *
 * @since 1.0.0
 */
export function isDateOnlyString(value: Lib_ConsentLog_String): Lib_ConsentLog_Boolean {
  if (value.length !== 10) {
    return false;
  }

  if (value.charAt(4) !== '-' || value.charAt(7) !== '-') {
    return false;
  }

  for (let i: Lib_ConsentLog_Number = 0; i < 10; i += 1) {
    if (i === 4 || i === 7) {
      continue;
    }

    const ch: Lib_ConsentLog_String = value.charAt(i);

    if (ch < '0' || ch > '9') {
      return false;
    }
  }

  return true;
}

/**
 * Consent Log - Consent Submission Schema.
 *
 * Strictly validates incoming consent submissions from the embedded banner.
 * Extra keys (such as IP, email, or user-agent) are rejected unconditionally.
 *
 * @since 1.0.0
 */
export const consentSubmissionSchema = z.object({
  banner_id: z.string().refine(isValidBannerId, {
    message: 'Invalid banner_id.',
  }),
  consent_id: z.string().refine(isValidUuidV4, {
    message: 'consent_id must be a valid UUID v4 string.',
  }),
  recorded_at: z.string().min(1).max(64).optional(),
  method: z.enum([
    'accept-all',
    'reject-all',
    'custom',
    'default',
  ]),
  reason: z.enum([
    '',
    'region',
    'gpc',
    'new-choice-added',
    'asked-again',
    'not-all-accepted',
  ]),
  policy_version: z.string().min(1).max(64),
  choices: z.record(z.string().refine(isValidTagKey, {
    message: 'Invalid tag key.',
  }), z.boolean().nullable()),
}).strict();

/**
 * Consent Log - Consent Record Schema.
 *
 * Validates persisted consent log records loaded from local JSON exports or
 * fetched from a live Worker's /v1/admin/consents endpoint.
 *
 * @since 1.0.0
 */
export const consentRecordSchema = z.object({
  id: z.string().min(1),
  banner_id: z.string().min(1),
  consent_id: z.string().min(1),
  recorded_at: z.string().min(1),
  method: z.enum([
    'accept-all',
    'reject-all',
    'custom',
    'default',
  ]),
  reason: z.enum([
    '',
    'region',
    'gpc',
    'new-choice-added',
    'asked-again',
    'not-all-accepted',
  ]),
  policy_version: z.string().min(1),
  country: z.string(),
  region: z.string(),
  choices: z.record(z.string().min(1), z.boolean().nullable()),
}).strict();

/**
 * Consent Log - Consent Records Schema.
 *
 * Validates an array of persisted consent records before filtering, table
 * formatting, or CSV export in the CLI and interactive TUI.
 *
 * @since 1.0.0
 */
export const consentRecordsSchema = z.array(consentRecordSchema);

/**
 * Consent Log - Parse Consent Submission.
 *
 * Validates an incoming consent payload against the strict schema and
 * optionally verifies that all choice keys belong to the target banner.
 *
 * @param {Lib_ConsentLog_ParseConsentSubmission_Input}       input       - Input.
 * @param {Lib_ConsentLog_ParseConsentSubmission_AllowedKeys} allowedKeys - Allowed keys.
 *
 * @returns {Lib_ConsentLog_ParseConsentSubmission_Returns}
 *
 * @since 1.0.0
 */
export function parseConsentSubmission(
  input: Lib_ConsentLog_ParseConsentSubmission_Input,
  allowedKeys?: Lib_ConsentLog_ParseConsentSubmission_AllowedKeys,
): Lib_ConsentLog_ParseConsentSubmission_Returns {
  const parsed: Lib_ConsentLog_ParseConsentSubmission_Parsed = consentSubmissionSchema.parse(input);

  if (parsed['method'] === 'default') {
    if (parsed['reason'] !== 'gpc' && parsed['reason'] !== 'region') {
      throw new Error('Default consent requires a gpc or region reason.');
    }

    if (Object.values(parsed['choices']).some((value) => value === true) === true) {
      throw new Error('Default consent cannot include affirmative choices.');
    }

    if (allowedKeys !== undefined && allowedKeys.some((key) => parsed['choices'][key] !== false) === true) {
      throw new Error('Default consent requires every configured tag to be false.');
    }
  }

  if (parsed['method'] === 'reject-all') {
    if (parsed['reason'] === 'gpc' || parsed['reason'] === 'region') {
      throw new Error('Reject all cannot use a default reason.');
    }

    if (Object.values(parsed['choices']).some((value) => value === true) === true) {
      throw new Error('Reject all cannot include affirmative choices.');
    }
  }

  if (parsed['method'] === 'accept-all') {
    if (
      parsed['reason'] === 'gpc'
      || parsed['reason'] === 'region'
      || parsed['reason'] === 'not-all-accepted'
    ) {
      throw new Error('Accept all cannot use a default or partial reason.');
    }

    if (
      Object.keys(parsed['choices']).length === 0
      || Object.values(parsed['choices']).some((value) => value !== true) === true
    ) {
      throw new Error('Accept all requires affirmative choices.');
    }

    if (allowedKeys !== undefined && allowedKeys.some((key) => parsed['choices'][key] !== true) === true) {
      throw new Error('Accept all requires every configured tag.');
    }
  }

  if (parsed['method'] === 'custom') {
    if (parsed['reason'] === 'gpc' || parsed['reason'] === 'region') {
      throw new Error('Custom consent cannot use a default reason.');
    }
  }

  if (allowedKeys !== undefined) {
    const keySet: Lib_ConsentLog_ParseConsentSubmission_KeySet = new Set(allowedKeys);

    for (const key of Object.keys(parsed['choices'])) {
      if (keySet.has(key) === false) {
        throw new Error(`Unknown consent choice tag "${key}".`);
      }
    }
  }

  return parsed;
}

/**
 * Consent Log - Resolve Recorded At.
 *
 * Accepts a valid client ISO-8601 timestamp when within +/-24 hours of server
 * time, otherwise falls back to the current server UTC timestamp.
 *
 * @param {Lib_ConsentLog_ResolveRecordedAt_RecordedAt} recordedAt - Recorded at.
 * @param {Lib_ConsentLog_ResolveRecordedAt_Now}        [now]      - Now.
 *
 * @returns {Lib_ConsentLog_ResolveRecordedAt_Returns}
 *
 * @since 1.0.0
 */
export function resolveRecordedAt(
  recordedAt: Lib_ConsentLog_ResolveRecordedAt_RecordedAt,
  now: Lib_ConsentLog_ResolveRecordedAt_Now = new Date(),
): Lib_ConsentLog_ResolveRecordedAt_Returns {
  if (recordedAt !== undefined && recordedAt.trim() !== '') {
    const parsedMs: Lib_ConsentLog_ResolveRecordedAt_Timestamp = Date.parse(recordedAt);

    if (
      Number.isNaN(parsedMs) === false
      && Math.abs(parsedMs - now.getTime()) <= maxClockSkewMs
    ) {
      return new Date(parsedMs).toISOString();
    }
  }

  return now.toISOString();
}

/**
 * Consent Log - Round Percentage.
 *
 * Computes a percentage rounded to one decimal place, returning 0 when total
 * is zero to avoid NaN in summary cards.
 *
 * @param {Lib_ConsentLog_ComputeConsentSummary_Count} part  - Part.
 * @param {Lib_ConsentLog_ComputeConsentSummary_Count} total - Total.
 *
 * @returns {Lib_ConsentLog_ComputeConsentSummary_Count}
 *
 * @since 1.0.0
 */
export function roundPercentage(
  part: Lib_ConsentLog_ComputeConsentSummary_Count,
  total: Lib_ConsentLog_ComputeConsentSummary_Count,
): Lib_ConsentLog_ComputeConsentSummary_Count {
  if (total === 0) {
    return 0;
  }

  return Math.round((part / total) * 1000) / 10;
}

/**
 * Consent Log - Compute Consent Summary.
 *
 * Computes rolling window summary stats matching Back Office and HQ, including
 * Everything Off broken down by Reject All, Region default, and GPC default.
 *
 * @param {Lib_ConsentLog_ComputeConsentSummary_Records}    records      - Records.
 * @param {Lib_ConsentLog_ComputeConsentSummary_Now}        [now]        - Now.
 * @param {Lib_ConsentLog_ComputeConsentSummary_WindowDays} [windowDays] - Window days.
 *
 * @returns {Lib_ConsentLog_ComputeConsentSummary_Returns}
 *
 * @since 1.0.0
 */
export function computeConsentSummary(
  records: Lib_ConsentLog_ComputeConsentSummary_Records,
  now: Lib_ConsentLog_ComputeConsentSummary_Now = new Date(),
  windowDays: Lib_ConsentLog_ComputeConsentSummary_WindowDays = 30,
): Lib_ConsentLog_ComputeConsentSummary_Returns {
  const cutoffMs: Lib_ConsentLog_ComputeConsentSummary_CutoffMs = now.getTime() - (windowDays * MS_PER_DAY);

  let total: Lib_ConsentLog_ComputeConsentSummary_Count = 0;
  let acceptAllCount: Lib_ConsentLog_ComputeConsentSummary_Count = 0;
  let rejectAllCount: Lib_ConsentLog_ComputeConsentSummary_Count = 0;
  let regionOffCount: Lib_ConsentLog_ComputeConsentSummary_Count = 0;
  let gpcOffCount: Lib_ConsentLog_ComputeConsentSummary_Count = 0;
  let customCount: Lib_ConsentLog_ComputeConsentSummary_Count = 0;

  for (const record of records) {
    const recordedMs: Lib_ConsentLog_ComputeConsentSummary_CutoffMs = Date.parse(record['recorded_at']);

    if (Number.isNaN(recordedMs) === true || recordedMs < cutoffMs) {
      continue;
    }

    // Exclude contradictory legacy GPC records without inventing a refusal.
    if (
      record['method'] === 'accept-all'
      && (
        Object.keys(record['choices']).length === 0
        || Object.values(record['choices']).some((value) => value !== true) === true
      )
    ) {
      continue;
    }

    if (
      (
        record['method'] === 'reject-all'
        || record['method'] === 'default'
      )
      && Object.values(record['choices']).some((value) => value === true) === true
    ) {
      continue;
    }

    if (
      record['method'] === 'default'
      && record['reason'] !== 'gpc'
      && record['reason'] !== 'region'
    ) {
      continue;
    }

    total += 1;

    if (record['method'] === 'accept-all') {
      acceptAllCount += 1;
    } else if (record['method'] === 'reject-all') {
      rejectAllCount += 1;
    } else if (record['method'] === 'custom') {
      customCount += 1;
    } else if (record['method'] === 'default' && record['reason'] === 'region') {
      regionOffCount += 1;
    } else if (record['method'] === 'default' && record['reason'] === 'gpc') {
      gpcOffCount += 1;
    }
  }

  const everythingOffCount: Lib_ConsentLog_ComputeConsentSummary_Count = rejectAllCount + regionOffCount + gpcOffCount;

  return {
    total,
    acceptAllCount,
    acceptAllPct: roundPercentage(acceptAllCount, total),
    everythingOffCount,
    everythingOffPct: roundPercentage(everythingOffCount, total),
    regionOffCount,
    gpcOffCount,
    rejectAllCount,
    customCount,
    customPct: roundPercentage(customCount, total),
  };
}

/**
 * Consent Log - Parse Date Bound.
 *
 * Converts a YYYY-MM-DD or ISO-8601 filter bound into epoch milliseconds.
 * Date-only inputs expand to start or end of UTC day depending on isEnd.
 *
 * @param {Lib_ConsentLog_OptionalString} value - Value.
 * @param {Lib_ConsentLog_Boolean}        isEnd - Is end.
 *
 * @returns {Lib_ConsentLog_FilterConsentRecords_BoundMs}
 *
 * @since 1.0.0
 */
export function parseDateBound(
  value: Lib_ConsentLog_OptionalString,
  isEnd: Lib_ConsentLog_Boolean,
): Lib_ConsentLog_FilterConsentRecords_BoundMs {
  if (value === undefined || value.trim() === '') {
    return undefined;
  }

  const trimmed: Lib_ConsentLog_FilterConsentRecords_QueryString = value.trim();
  const suffix: Lib_ConsentLog_String = (isEnd === true) ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
  const normalized: Lib_ConsentLog_FilterConsentRecords_QueryString = (isDateOnlyString(trimmed) === true) ? `${trimmed}${suffix}` : trimmed;
  const parsed: Lib_ConsentLog_FilterConsentRecords_BoundMs = Date.parse(normalized);

  return (Number.isNaN(parsed) === true) ? undefined : parsed;
}

/**
 * Consent Log - Filter Consent Records.
 *
 * Filters consent records by banner, date range, method, reason, tag
 * on/off state, coarse country/region, and consent_id prefix.
 *
 * @param {Lib_ConsentLog_FilterConsentRecords_Records} records - Records.
 * @param {Lib_ConsentLog_FilterConsentRecords_Filters} filters - Filters.
 *
 * @returns {Lib_ConsentLog_FilterConsentRecords_Returns}
 *
 * @since 1.0.0
 */
export function filterConsentRecords(
  records: Lib_ConsentLog_FilterConsentRecords_Records,
  filters: Lib_ConsentLog_FilterConsentRecords_Filters,
): Lib_ConsentLog_FilterConsentRecords_Returns {
  const fromMs: Lib_ConsentLog_FilterConsentRecords_BoundMs = parseDateBound(filters['from'], false);
  const toMs: Lib_ConsentLog_FilterConsentRecords_BoundMs = parseDateBound(filters['to'], true);
  const normalizedCountry: Lib_ConsentLog_FilterConsentRecords_QueryString = (filters['country'] ?? '').trim().toUpperCase();
  const normalizedPrefix: Lib_ConsentLog_FilterConsentRecords_QueryString = (filters['consentIdPrefix'] ?? '').trim().toLowerCase();

  return records.filter((record) => {
    if (
      filters['bannerId'] !== undefined
      && filters['bannerId'] !== ''
      && record['banner_id'] !== filters['bannerId']
    ) {
      return false;
    }

    const recordedMs: Lib_ConsentLog_ComputeConsentSummary_CutoffMs = Date.parse(record['recorded_at']);

    if (fromMs !== undefined) {
      if (Number.isNaN(recordedMs) === true || recordedMs < fromMs) {
        return false;
      }
    }

    if (toMs !== undefined) {
      if (Number.isNaN(recordedMs) === true || recordedMs > toMs) {
        return false;
      }
    }

    if (filters['method'] !== undefined && record['method'] !== filters['method']) {
      return false;
    }

    if (filters['reason'] !== undefined && record['reason'] !== filters['reason']) {
      return false;
    }

    if (
      filters['tag'] !== undefined
      && filters['tag'] !== ''
      && filters['state'] !== undefined
    ) {
      const choice: Lib_ConsentLog_ExportConsentRecordsCsv_ChoiceValue = record['choices'][filters['tag']];
      const expected: Lib_ConsentLog_Boolean = filters['state'] === 'on';

      if (choice !== expected) {
        return false;
      }
    }

    if (normalizedCountry !== '') {
      const recCountry: Lib_ConsentLog_FilterConsentRecords_QueryString = record['country'].trim().toUpperCase();
      const recWhere: Lib_ConsentLog_FilterConsentRecords_QueryString = (record['region'].trim() !== '') ? `${recCountry}-${record['region'].trim().toUpperCase()}` : recCountry;

      if (recCountry !== normalizedCountry && recWhere !== normalizedCountry) {
        return false;
      }
    }

    if (normalizedPrefix !== '' && record['consent_id'].toLowerCase().startsWith(normalizedPrefix) === false) {
      return false;
    }

    return true;
  });
}

/**
 * Consent Log - Prune Consent Records.
 *
 * Drops records older than retentionDays, then if count still exceeds
 * maxRecords trims superseded rows first while preserving each browser's
 * latest consent choice.
 *
 * @param {Lib_ConsentLog_PruneConsentRecords_Records} records - Records.
 * @param {Lib_ConsentLog_PruneConsentRecords_Options} options - Options.
 *
 * @returns {Lib_ConsentLog_PruneConsentRecords_Returns}
 *
 * @since 1.0.0
 */
export function pruneConsentRecords(
  records: Lib_ConsentLog_PruneConsentRecords_Records,
  options: Lib_ConsentLog_PruneConsentRecords_Options,
): Lib_ConsentLog_PruneConsentRecords_Returns {
  const now: Lib_ConsentLog_ResolveRecordedAt_Now = options['now'] ?? new Date();
  const cutoffMs: Lib_ConsentLog_PruneConsentRecords_CutoffMs = now.getTime() - (options['retentionDays'] * MS_PER_DAY);

  const sorted: Lib_ConsentLog_PruneConsentRecords_Sorted = records
    .filter((record) => {
      const ms: Lib_ConsentLog_PruneConsentRecords_CutoffMs = Date.parse(record['recorded_at']);

      return Number.isNaN(ms) === false && ms >= cutoffMs;
    })
    .sort((left, right) => Date.parse(right['recorded_at']) - Date.parse(left['recorded_at']));

  if (sorted.length <= options['maxRecords']) {
    return sorted;
  }

  const seenConsentIds: Lib_ConsentLog_PruneConsentRecords_SeenConsentIds = new Set();
  const latestRows: Lib_ConsentLog_PruneConsentRecords_Bucket = [];
  const supersededRows: Lib_ConsentLog_PruneConsentRecords_Bucket = [];

  for (const record of sorted) {
    if (seenConsentIds.has(record['consent_id']) === false) {
      seenConsentIds.add(record['consent_id']);

      latestRows.push(record);
    } else {
      supersededRows.push(record);
    }
  }

  if (latestRows.length >= options['maxRecords']) {
    return latestRows.slice(0, options['maxRecords']);
  }

  const remainingCapacity: Lib_ConsentLog_ComputeConsentSummary_Count = options['maxRecords'] - latestRows.length;
  const kept: Lib_ConsentLog_PruneConsentRecords_Bucket = [
    ...latestRows,
    ...supersededRows.slice(0, remainingCapacity),
  ];

  return kept.sort((left, right) => Date.parse(right['recorded_at']) - Date.parse(left['recorded_at']));
}

/**
 * Consent Log - Format How Label.
 *
 * Converts method and reason codes into human-readable Back Office labels.
 * Keeps CLI tables and interactive TUI views consistent across consent types.
 *
 * @param {Lib_ConsentLog_FormatHowLabel_Method} method - Method.
 * @param {Lib_ConsentLog_FormatHowLabel_Reason} reason - Reason.
 *
 * @returns {Lib_ConsentLog_FormatHowLabel_Returns}
 *
 * @since 1.0.0
 */
export function formatHowLabel(
  method: Lib_ConsentLog_FormatHowLabel_Method,
  reason: Lib_ConsentLog_FormatHowLabel_Reason,
): Lib_ConsentLog_FormatHowLabel_Returns {
  if (method === 'default') {
    if (reason === 'region') {
      return 'Default (region)';
    }

    if (reason === 'gpc') {
      return 'Default (GPC)';
    }

    return 'Default';
  }

  let base: Lib_ConsentLog_FormatHowLabel_Base = 'Own choices';

  if (method === 'accept-all') {
    base = 'Accept all';
  } else if (method === 'reject-all') {
    base = 'Reject all';
  }

  let suffix: Lib_ConsentLog_FormatHowLabel_Suffix = '';

  if (reason === 'new-choice-added') {
    suffix = ' (new choice)';
  } else if (reason === 'asked-again') {
    suffix = ' (asked again)';
  } else if (reason === 'not-all-accepted') {
    suffix = ' (not all accepted)';
  }

  return `${base}${suffix}`;
}

/**
 * Consent Log - Format Where Label.
 *
 * Formats coarse country and region codes into US-CA, DE, or Not recorded.
 * Missing or unknown geographic values render explicitly as Not recorded.
 *
 * @param {Lib_ConsentLog_FormatWhereLabel_Country} country - Country.
 * @param {Lib_ConsentLog_FormatWhereLabel_Region}  region  - Region.
 *
 * @returns {Lib_ConsentLog_FormatWhereLabel_Returns}
 *
 * @since 1.0.0
 */
export function formatWhereLabel(
  country: Lib_ConsentLog_FormatWhereLabel_Country,
  region: Lib_ConsentLog_FormatWhereLabel_Region,
): Lib_ConsentLog_FormatWhereLabel_Returns {
  const trimmedCountry: Lib_ConsentLog_FormatWhereLabel_Trimmed = country.trim().toUpperCase();

  if (trimmedCountry === '' || trimmedCountry === 'UNKNOWN') {
    return 'Not recorded';
  }

  const trimmedRegion: Lib_ConsentLog_FormatWhereLabel_Trimmed = region.trim().toUpperCase();

  if (trimmedRegion !== '') {
    return `${trimmedCountry}-${trimmedRegion}`;
  }

  return trimmedCountry;
}

/**
 * Consent Log - Escape Csv Cell.
 *
 * Neutralizes spreadsheet formula injection and applies RFC 4180 quoting.
 * Leading formula characters receive a single-quote prefix before quoting.
 *
 * @param {Lib_ConsentLog_ExportConsentRecordsCsv_Value} value - Value.
 *
 * @returns {Lib_ConsentLog_ExportConsentRecordsCsv_Value}
 *
 * @since 1.0.0
 */
function escapeCsvCell(value: Lib_ConsentLog_ExportConsentRecordsCsv_Value): Lib_ConsentLog_ExportConsentRecordsCsv_Value {
  const first: Lib_ConsentLog_String = value.charAt(0);
  const trimmedFirst: Lib_ConsentLog_String = value.trimStart().charAt(0);
  const isRawFormulaStart: Lib_ConsentLog_Boolean = first === '='
    || first === '+'
    || first === '-'
    || first === '@'
    || first === '\t'
    || first === '\r'
    || first === '\n';
  const isTrimmedFormulaStart: Lib_ConsentLog_Boolean = trimmedFirst === '='
    || trimmedFirst === '+'
    || trimmedFirst === '-'
    || trimmedFirst === '@';
  const isFormulaStart: Lib_ConsentLog_Boolean = isRawFormulaStart || isTrimmedFormulaStart;
  const safe: Lib_ConsentLog_ExportConsentRecordsCsv_Value = (isFormulaStart === true) ? `'${value}` : value;

  if (
    safe.includes(',') === true
    || safe.includes('"') === true
    || safe.includes('\n') === true
    || safe.includes('\r') === true
  ) {
    return `"${safe.replaceAll('"', '""')}"`;
  }

  return safe;
}

/**
 * Consent Log - Export Consent Records Csv.
 *
 * Serializes consent records to a formula-safe CSV table with tri-state
 * per-tag columns.
 *
 * @param {Lib_ConsentLog_ExportConsentRecordsCsv_Records} records - Records.
 * @param {Lib_ConsentLog_ExportConsentRecordsCsv_TagKeys} tagKeys - Tag keys.
 *
 * @returns {Lib_ConsentLog_ExportConsentRecordsCsv_Returns}
 *
 * @since 1.0.0
 */
export function exportConsentRecordsCsv(
  records: Lib_ConsentLog_ExportConsentRecordsCsv_Records,
  tagKeys: Lib_ConsentLog_ExportConsentRecordsCsv_TagKeys,
): Lib_ConsentLog_ExportConsentRecordsCsv_Returns {
  const header: Lib_ConsentLog_ExportConsentRecordsCsv_Header = [
    'recorded_at',
    'banner_id',
    'consent_id',
    'method',
    'reason',
    ...tagKeys,
    'policy_version',
    'country',
    'region',
  ];
  const lines: Lib_ConsentLog_ExportConsentRecordsCsv_Lines = [header.map(escapeCsvCell).join(',')];

  for (const record of records) {
    const row: Lib_ConsentLog_ExportConsentRecordsCsv_Row = [
      record['recorded_at'],
      record['banner_id'],
      record['consent_id'],
      record['method'],
      record['reason'],
      ...tagKeys.map((key) => {
        const value: Lib_ConsentLog_ExportConsentRecordsCsv_ChoiceValue = record['choices'][key];

        if (value === true) {
          return 'true';
        }

        if (value === false) {
          return 'false';
        }

        return '';
      }),
      record['policy_version'],
      record['country'],
      record['region'],
    ];

    lines.push(row.map(escapeCsvCell).join(','));
  }

  return `${lines.join('\n')}\n`;
}
